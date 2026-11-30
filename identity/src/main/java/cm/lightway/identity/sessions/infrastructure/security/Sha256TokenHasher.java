package cm.lightway.identity.sessions.infrastructure.security;

import cm.lightway.identity.sessions.application.ports.TokenHasher;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import org.springframework.stereotype.Component;

/** SHA-256 is enough here: the refresh secret has 256 bits of randomness (no brute force possible). */
@Component
public class Sha256TokenHasher implements TokenHasher {

    @Override
    public String hash(String secret) {
        try {
            return HexFormat.of().formatHex(
                    MessageDigest.getInstance("SHA-256").digest(secret.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
