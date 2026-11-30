package cm.lightway.identity.credentials.domain.services;

import cm.lightway.identity.credentials.domain.exceptions.WeakPassword;
import java.nio.charset.StandardCharsets;

/** Domain service: the rules a new password must respect. Minimum 8 characters; BCrypt ignores bytes after 72. */
public final class PasswordPolicy {

    private PasswordPolicy() {}

    public static void assertAcceptable(String rawPassword) {
        assertLongEnough(rawPassword, 8);
    }

    /** Administrators have wide powers: 12 characters minimum. */
    public static void assertAcceptableForAdmin(String rawPassword) {
        assertLongEnough(rawPassword, 12);
    }

    private static void assertLongEnough(String rawPassword, int minLength) {
        if (rawPassword == null || rawPassword.length() < minLength
                || rawPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new WeakPassword();
        }
    }
}
