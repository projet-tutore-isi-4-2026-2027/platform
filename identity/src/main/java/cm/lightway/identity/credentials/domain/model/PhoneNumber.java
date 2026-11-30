package cm.lightway.identity.credentials.domain.model;

import cm.lightway.identity.credentials.domain.exceptions.InvalidPhoneNumber;
import java.util.regex.Pattern;

/** Value object: a phone number in E.164 format (+2376XXXXXXXX). Validates itself on creation. */
public record PhoneNumber(String value) {

    private static final Pattern E164 = Pattern.compile("^\\+[1-9]\\d{7,14}$");

    public PhoneNumber {
        if (value == null) {
            throw new InvalidPhoneNumber();
        }
        value = value.replaceAll("[\\s-]", "");
        if (!E164.matcher(value).matches()) {
            throw new InvalidPhoneNumber();
        }
    }

    public static PhoneNumber of(String raw) {
        return new PhoneNumber(raw);
    }

    /** Masked form for logs: +237*******78 (19.8: phones are always masked in logs). */
    public String masked() {
        return value.substring(0, 4) + "*".repeat(value.length() - 6) + value.substring(value.length() - 2);
    }
}
