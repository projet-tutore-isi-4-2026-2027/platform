package cm.lightway.auth.sessions.application.ports;

public interface RefreshTokenGenerator {
    /** A new unguessable secret (256 bits, URL-safe). */
    String newSecret();
}
