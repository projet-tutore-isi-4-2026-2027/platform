package cm.lightway.identity.sessions.application.ports;

public interface TokenHasher {
    String hash(String secret);
}
