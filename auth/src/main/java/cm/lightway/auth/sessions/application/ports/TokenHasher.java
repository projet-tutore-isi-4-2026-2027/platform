package cm.lightway.auth.sessions.application.ports;

public interface TokenHasher {
    String hash(String secret);
}
