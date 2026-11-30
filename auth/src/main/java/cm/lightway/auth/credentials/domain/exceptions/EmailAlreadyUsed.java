package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.ConflictViolation;

public final class EmailAlreadyUsed extends ConflictViolation {
    public EmailAlreadyUsed() {
        super("AUTH_EMAIL_ALREADY_USED", "This e-mail address is already used by a verified account.");
    }
}
