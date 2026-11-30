package cm.lightway.identity.credentials.infrastructure.security;

import cm.lightway.identity.credentials.application.ports.PasswordHasher;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;

/** BCrypt, cost 12. Passwords are never stored, logged or returned in clear. */
@Component
public class BcryptPasswordHasher implements PasswordHasher {

    private final BCryptPasswordEncoder encoder = new BCryptPasswordEncoder(12);
    private final String dummyHash = encoder.encode("dummy-password-for-timing");

    @Override
    public String hash(String rawPassword) {
        return encoder.encode(rawPassword);
    }

    @Override
    public boolean matches(String rawPassword, String hash) {
        return encoder.matches(rawPassword, hash);
    }

    @Override
    public void spendTimeLikeARealCheck(String rawPassword) {
        encoder.matches(rawPassword, dummyHash);
    }
}
