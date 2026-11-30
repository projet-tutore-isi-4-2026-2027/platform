# Backend — projet tutoré ISI

Architecture microservices : `api-gateway` (Spring Cloud Gateway, réactif) qui valide les JWT et route vers `identity-micro-service` et `account-micro-service` (Spring MVC).

## Prérequis

- Java 21
- Docker + Docker Compose (le plugin `docker compose`, pas l'ancien `docker-compose`)

## Lancer le projet

Les images Docker ne compilent **pas** le code : elles copient un `.jar` déjà construit. Il faut donc construire les jars avant de lancer `docker compose`.

```bash
cd account && ./mvnw clean package -DskipTests && cd ..
cd identity && ./mvnw clean package -DskipTests && cd ..
cd api-gateway && ./mvnw clean package -DskipTests && cd ..
docker compose up -d --build
```

- `api-gateway` → http://localhost:8080
- `account-micro-service` → http://localhost:8081 (accessible directement, hors gateway)
- `identity-micro-service` → http://localhost:8082 (accessible directement, hors gateway)

Tester le routage complet :

```bash
curl http://localhost:8080/api/v1/accounts/ping
# -> 401 : sans access token, la gateway refuse
curl -H "Authorization: Bearer <accessToken>" http://localhost:8080/api/v1/accounts/ping
# -> account is up
```

Arrêter :

```bash
docker compose down
```

## À chaque changement de code

Même procédure : rebuilder le jar du service modifié, puis `docker compose up -d --build`. Comme les dépendances Maven restent en cache (`~/.m2` sur l'hôte), seul le code modifié est recompilé — c'est rapide.

```bash
cd api-gateway && ./mvnw clean package -DskipTests && cd ..
docker compose up -d --build
```

### ⚠️ Piège : le cache de build Docker peut servir un vieux jar

Spring Boot fixe le mtime du jar final à une date fixe (reproductibilité des builds). Le cache de contexte de Docker/BuildKit se base sur `mtime + taille` pour détecter un changement — si la taille ne change pas franchement, il peut croire que rien n'a changé et réutiliser un **ancien** jar, même avec un code différent.

Si après un rebuild le comportement ne change pas (ou que tu vois `transferring context: quelques octets` dans les logs de build au lieu de la taille réelle du jar), force un nouveau mtime avant `docker compose up --build` :

```bash
touch api-gateway/target/*.jar
touch account/target/*.jar
docker compose up -d --build
```

## Convention des routes

Le client ne parle qu'à la gateway, toujours sous `/api/v1`. Chaque service expose ses routes **sans** ce préfixe, regroupées sous le nom de sa ressource.

| Route publique (client → gateway) | Service cible (interne) | Route reçue par le service | Rôle de la gateway |
|---|---|---|---|
| `POST /api/v1/auth/email/login` | `identity-micro-service:8080` | `POST /auth/email/login` | Retire `/api/v1` (route publique, pas de token) |
| `GET /api/v1/accounts/ping` | `account-micro-service:8080` | `GET /accounts/ping` | Valide le JWT + retire `/api/v1` |
| `GET /api/v1/orders/99/invoice` *(exemple)* | `billing-service` | `GET /invoices?orderId=99` | Sous-ressource routée vers un autre service (`RewritePath`) |
| `GET /api/v1/dashboard` *(exemple)* | agrégation dans la gateway (BFF) | appels parallèles | Combine plusieurs réponses |

Règles :

- **Préfixe** : la gateway retire `/api/v1` avec `StripPrefix` (`parts: 2`). Un service ne déclare jamais `/api/v1` dans ses `@RequestMapping`.
- **JWT** : la gateway valide l'access token émis par `identity` (signature via `http://identity-micro-service:8080/.well-known/jwks.json`, issuer `lightway-identity`, audience, expiration) avant de router. Seules les routes `/api/v1/auth/**` sont publiques (sauf `/api/v1/auth/logout`). L'en-tête `Authorization` est transmis tel quel au service.
- **Sous-ressource vers un autre service** : déclarer la route spécifique **avant** la route générique de la ressource, avec un `RewritePath`, par exemple :

  ```yaml
  - id: order-invoice
    uri: http://billing-service:8080
    predicates:
      - Path=/api/v1/orders/{orderId}/invoice
    filters:
      - RewritePath=/api/v1/orders/(?<orderId>[^/]+)/invoice, /invoices?orderId=${orderId}
  ```

- **Agrégation (BFF)** : un endpoint comme `/api/v1/dashboard` se code dans la gateway (contrôleur WebFlux qui appelle les services en parallèle avec `WebClient` et `Mono.zip`), quand les services concernés existeront.

## Configuration des routes de la gateway

Dans [api-gateway/src/main/resources/application.yaml](api-gateway/src/main/resources/application.yaml) :

```yaml
spring:
  cloud:
    gateway:
      server:
        webflux:
          routes:
            - id: accounts
              uri: ${ACCOUNT_SERVICE_URI:http://account-micro-service:8080}   # nom du service Docker Compose
              predicates:
                - Path=/api/v1/accounts/**
              filters:
                - name: StripPrefix
                  args:
                    parts: 2   # /api/v1/accounts/ping -> /accounts/ping côté account
```

⚠️ Utilise la syntaxe `name`/`args` pour `StripPrefix` et non le raccourci `StripPrefix=2` — ce dernier ne compte pas correctement les segments dans cette version de Spring Cloud Gateway.

Le nom d'hôte dans `uri` doit correspondre exactement au nom du service dans `docker-compose.yaml` (ici `account-micro-service`), pas à un nom arbitraire — Docker résout les noms de service comme des hôtes DNS sur le réseau partagé.
