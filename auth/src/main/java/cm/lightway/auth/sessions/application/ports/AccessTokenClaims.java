package cm.lightway.auth.sessions.application.ports;

import cm.lightway.auth.sessions.domain.model.Audience;
import java.time.Instant;
import java.util.UUID;

/** Claims of the access token (19.5): no personal data. */
public record AccessTokenClaims(UUID userId, String role, UUID sessionId, Audience audience, Instant issuedAt,
                                Instant expiresAt) {}
