package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.ConflictViolation;

public final class EmailAlreadyUsed extends ConflictViolation {
    public EmailAlreadyUsed() {
        super("AUTH_EMAIL_ALREADY_USED", "This e-mail address is already used by a verified account.");
    }
}
