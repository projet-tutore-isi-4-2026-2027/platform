package cm.lightway.identity.sessions.domain.model;

import cm.lightway.identity.sessions.domain.exceptions.InvalidRefreshToken;
import java.util.UUID;

/** Value object: the opaque token given to the client, "<sessionId>.<secret>". Only the secret's hash is stored. */
public record RefreshToken(UUID sessionId, String secret) {

    public static RefreshToken parse(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new InvalidRefreshToken();
        }
        int dot = raw.indexOf('.');
        if (dot <= 0 || dot == raw.length() - 1) {
            throw new InvalidRefreshToken();
        }
        try {
            return new RefreshToken(UUID.fromString(raw.substring(0, dot)), raw.substring(dot + 1));
        } catch (IllegalArgumentException e) {
            throw new InvalidRefreshToken();
        }
    }

    public String serialize() {
        return sessionId + "." + secret;
    }
}
