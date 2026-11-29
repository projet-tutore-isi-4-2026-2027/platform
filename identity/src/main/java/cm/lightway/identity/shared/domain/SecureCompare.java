package cm.lightway.identity.shared.domain;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/** Constant-time comparison of hashes, to avoid timing attacks. */
public final class SecureCompare {

    private SecureCompare() {}

    public static boolean equal(String a, String b) {
        if (a == null || b == null) {
            return false;
        }
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }
}
