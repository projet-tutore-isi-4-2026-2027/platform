package cm.lightway.identity.credentials.domain.model;

import cm.lightway.identity.credentials.domain.exceptions.InvalidEmailAddress;
import java.util.Locale;
import java.util.regex.Pattern;

/** Value object: an e-mail address, trimmed and lower-cased (19.4). Validates itself on creation. */
public record EmailAddress(String value) {

    private static final Pattern FORMAT = Pattern.compile("^[^@\\s]{1,64}@[^@\\s]+\\.[^@\\s]{2,}$");

    public EmailAddress {
        if (value == null) {
            throw new InvalidEmailAddress();
        }
        value = value.trim().toLowerCase(Locale.ROOT);
        if (value.length() > 254 || !FORMAT.matcher(value).matches()) {
            throw new InvalidEmailAddress();
        }
    }

    public static EmailAddress of(String raw) {
        return new EmailAddress(raw);
    }

    /** For logs: j***@gmail.com (19.8). */
    public String masked() {
        return value.charAt(0) + "***" + value.substring(value.indexOf('@'));
    }
}
