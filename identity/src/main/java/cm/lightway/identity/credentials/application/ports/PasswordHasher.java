package cm.lightway.identity.credentials.application.ports;

public interface PasswordHasher {
    String hash(String rawPassword);

    boolean matches(String rawPassword, String hash);

    /** Does the work of a real check, so that "unknown e-mail" and "wrong password" take the same time. */
    void spendTimeLikeARealCheck(String rawPassword);
}
