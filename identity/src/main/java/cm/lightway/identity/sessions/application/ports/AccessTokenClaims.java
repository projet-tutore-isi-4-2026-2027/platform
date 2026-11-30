package cm.lightway.identity.sessions.application.ports;

import cm.lightway.identity.sessions.domain.model.Audience;
import java.time.Instant;
import java.util.UUID;

/** Claims of the access token (19.5): no personal data. */
public record AccessTokenClaims(UUID userId, String role, UUID sessionId, Audience audience, Instant issuedAt,
                                Instant expiresAt) {}
