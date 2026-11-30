package cm.lightway.identity.credentials.infrastructure.security;

import cm.lightway.identity.credentials.application.ports.CodeHasher;
import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * HMAC-SHA256 with a server secret (pepper). A plain hash of a 6-digit code could be reversed
 * in milliseconds; without the pepper, a leaked database does not reveal the codes.
 */
@Component
public class HmacCodeHasher implements CodeHasher {

    private final SecretKeySpec key;

    public HmacCodeHasher(@Value("${lightway.verification.pepper:}") String pepper) {
        if (pepper.isBlank()) {
            throw new IllegalStateException("VERIFICATION_CODE_PEPPER must be set");
        }
        this.key = new SecretKeySpec(pepper.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
    }

    @Override
    public String hash(String phoneNumber, String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(key);
            return HexFormat.of().formatHex(mac.doFinal((phoneNumber + ":" + code).getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException("HMAC unavailable", e);
        }
    }
}
