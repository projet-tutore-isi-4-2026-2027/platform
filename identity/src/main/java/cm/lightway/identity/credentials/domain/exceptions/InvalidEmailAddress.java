package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.BusinessRuleViolation;

public final class InvalidEmailAddress extends BusinessRuleViolation {
    public InvalidEmailAddress() {
        super("AUTH_INVALID_EMAIL", "E-mail address is not valid.");
    }
}
