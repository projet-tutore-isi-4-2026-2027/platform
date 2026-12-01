# notifications

Service technique (modèle allégé, NestJS) qui envoie les **SMS** et les **e-mails** demandés par Identité et accès.
Il consomme RabbitMQ et n'expose que `GET /health/live` et `GET /health/ready`, sur le réseau interne.

Références : document d'architecture §16, 18.5, 19, 21 ; spécification de l'authentification §8 et §9.

## Fonctionnement

```
identity ──(outbox)──► exchange identity.events (topic)
                         │ identity.verification-code.requested   → SMS   (gabarit verification-code.PHONE_SIGN_IN)
                         │ identity.email-verification.requested  → e-mail (gabarit verification-code.EMAIL_VERIFICATION)
                         ▼
             file notifications.identity-events ──► SendNotificationUseCase ──► SmsSender / EmailSender
                 │  échec temporaire : .retry.5s → .retry.30s → .retry.2m → .dlq
                 └  message invalide ou gabarit absent : .dlq directement
```

Règles appliquées :

- **Une seule fois par `eventId`** : table `inbox` ; un événement déjà traité est ignoré.
- **Code expiré** (`expiresAt` passé à la réception) : rien n'est envoyé, statut `EXPIRED`.
- **Échec définitif** du fournisseur (destinataire refusé, aucun fournisseur) : statut `FAILED`, sans nouvel essai.
- **Historique** dans `deliveries` : jamais le code, le lien ni le texte ; le destinataire est masqué (`+237 6** *** 456`, `m***@example.com`).
- Le contrat consommé est **celui que publie identity aujourd'hui** (voir `src/presentation/messaging/identity-events.ts`).

## Arborescence (modèle allégé, un fichier = une responsabilité)

```
src/
 ├── application/                         règles d'envoi, sans technique
 │    ├── commands/                       un dossier par cas d'utilisation (@nestjs/cqrs)
 │    │    ├── send-sms-verification-code/     *.command.ts + *.handler.ts (+ spec)
 │    │    └── send-email-verification-code/   *.command.ts + *.handler.ts (+ spec)
 │    ├── delivery/                       briques partagées par les cas d'utilisation
 │    │    ├── process-once.service.ts         une seule fois par eventId (verrou + inbox)
 │    │    ├── delivery-journal.service.ts     enregistre l'issue d'un envoi + log
 │    │    ├── delivery.ts / delivery-record.ts  ligne d'historique (SENT, FAILED, EXPIRED)
 │    │    ├── code-validity.ts                code expiré ? minutes restantes
 │    │    └── recipient-mask.ts               +237 6** *** 456, m***@example.com
 │    ├── ports/                          sms-sender, email-sender, template-renderer,
 │    │                                   delivery-repository, event-lock, clock
 │    ├── errors/                         temporary / permanent delivery, template not found
 │    └── common/                         channel, locale, template-name, send-outcome
 ├── infrastructure/                      adaptateurs des ports
 │    ├── sms/                            disabled (défaut), console (dev)
 │    ├── email/                          smtp-email-sender, smtp-error-mapper, smtp-settings
 │    ├── templates/                      file-template-renderer, template-file-loader, placeholder-interpolator
 │    ├── persistence/                    entities/, delivery.mapper, typeorm-delivery.repository,
 │    │                                   postgres-event-lock, migrations/
 │    └── clock/
 ├── presentation/                        points d'entrée
 │    ├── messaging/
 │    │    ├── contracts/                 enveloppe et payload de chaque événement d'identity (zod)
 │    │    ├── identity-event.mapper.ts   événement -> commande
 │    │    ├── identity-events.dispatcher.ts   octets reçus -> CommandBus
 │    │    ├── identity-events.consumer.ts     abonnement à la file, ack, remise en file
 │    │    └── rabbitmq/                  connexion, topologie (files), politique d'échec
 │    └── http/health.controller.ts
 ├── bootstrap/                           config/ (schéma des variables), database.config,
 │                                        modules/ (assemblage ports -> adaptateurs), app.module
 └── main.ts
test/  architecture.spec.ts (dependency-cruiser), fakes/ (doublures des ports)
templates/<gabarit>/<locale>.sms.txt | .subject.txt + .txt + .html   (fr et en, repli sur fr)
```

Règles vérifiées par `test/architecture.spec.ts` : `application` ne dépend ni de l'infrastructure, ni de la
présentation, ni d'une librairie technique ; un cas d'utilisation n'appelle jamais un autre ; la présentation
ne parle qu'à l'application ; pas de dépendance circulaire.

Ajouter un type de notification = un événement dans `presentation/messaging/contracts/`, sa ligne dans
`identity-event.mapper.ts`, un dossier dans `application/commands/` et ses gabarits dans `templates/`.

## SMS : brancher un fournisseur

`SMS_PROVIDER=disabled` (défaut) : aucun SMS ne part, l'envoi est enregistré `FAILED` (`SMS_PROVIDER_DISABLED`).
`SMS_PROVIDER=console` : le SMS est écrit dans les logs, **uniquement avec `NODE_ENV=development`**.

Pour un vrai fournisseur (Twilio, Africa's Talking, Orange SMS API…) :

1. créer `src/infrastructure/sms/<fournisseur>-sms-sender.ts` qui étend `SmsSender` ;
2. traduire ses erreurs en `TemporaryDeliveryError` (délai, réseau, 5xx, limite de débit) ou `PermanentDeliveryError` (numéro invalide, refus) ;
3. utiliser `message.reference` (l'eventId) comme référence client / clé d'idempotence si le fournisseur le permet ;
4. ajouter son nom à `SMS_PROVIDER` dans `src/bootstrap/config/env.schema.ts` et le sélectionner dans `src/bootstrap/modules/senders.providers.ts`.

## E-mails

SMTP, en texte **et** HTML. En local : Mailpit (`docker compose --profile local up -d mailpit`, interface sur http://localhost:8025).
En production : **Brevo**, avec dans le `.env` du serveur :

```
SMTP_HOST=smtp-relay.brevo.com
SMTP_PORT=587
SMTP_USER=<identifiant SMTP Brevo>
SMTP_PASSWORD=<clé SMTP Brevo>
SMTP_FROM="LightWay <adresse validée dans Brevo>"
```

## Lancer en local

```bash
cp .env.example .env
docker compose up -d rabbitmq postgres-notifications
docker compose --profile local up -d mailpit
npm ci
npm run start:dev
node dev/publish-event.mjs sms +237690123456       # SMS écrit dans les logs (SMS_PROVIDER=console)
node dev/publish-event.mjs email marie@example.com  # e-mail visible sur http://localhost:8025
```

## Tests

```bash
npm test        # unitaires + architecture
npm run lint
```

## Docker

Comme les services Java, le code est construit avant l'image : `npm ci && npm run build`, puis `docker compose up -d --build notifications-micro-service`.
