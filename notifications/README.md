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

## Arborescence (modèle allégé)

```
src/
 ├── application/      cas d'utilisation (send-notification.use-case.ts) et ports (sms-sender, email-sender,
 │                     template-renderer, delivery-store, clock)
 ├── infrastructure/   adaptateurs : sms/ (disabled, console), email/ (SMTP), templates/, persistence/ (TypeORM, migrations)
 ├── presentation/     messaging/ (consommateur RabbitMQ, contrat identity), http/ (santé)
 ├── bootstrap/        configuration (zod), base, assemblage des ports et des adaptateurs
 └── main.ts
templates/<gabarit>/<locale>.sms.txt | .subject.txt + .txt + .html   (fr et en, repli sur fr)
```

Les règles de dépendance sont vérifiées par `test/architecture.spec.ts` (dependency-cruiser).

## SMS : brancher un fournisseur

`SMS_PROVIDER=disabled` (défaut) : aucun SMS ne part, l'envoi est enregistré `FAILED` (`SMS_PROVIDER_DISABLED`).
`SMS_PROVIDER=console` : le SMS est écrit dans les logs, **uniquement avec `NODE_ENV=development`**.

Pour un vrai fournisseur (Twilio, Africa's Talking, Orange SMS API…) :

1. créer `src/infrastructure/sms/<fournisseur>-sms-sender.ts` qui étend `SmsSender` ;
2. traduire ses erreurs en `TemporaryDeliveryError` (délai, réseau, 5xx, limite de débit) ou `PermanentDeliveryError` (numéro invalide, refus) ;
3. utiliser `message.reference` (l'eventId) comme référence client / clé d'idempotence si le fournisseur le permet ;
4. ajouter son nom à `SMS_PROVIDER` dans `src/bootstrap/config.ts` et le sélectionner dans `src/bootstrap/app.module.ts`.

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
