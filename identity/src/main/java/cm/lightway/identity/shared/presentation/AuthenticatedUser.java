package cm.lightway.identity.shared.presentation;

import java.util.UUID;
import org.springframework.security.oauth2.jwt.Jwt;

/** Extracted from the verified token by the controller and passed explicitly to commands (19.5). */
public record AuthenticatedUser(UUID userId, String role, UUID sessionId) {

    public static AuthenticatedUser from(Jwt jwt) {
        return new AuthenticatedUser(
                UUID.fromString(jwt.getSubject()), jwt.getClaimAsString("role"), UUID.fromString(jwt.getClaimAsString("sid")));
    }
}
