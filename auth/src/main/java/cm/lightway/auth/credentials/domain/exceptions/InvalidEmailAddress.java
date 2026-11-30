package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.BusinessRuleViolation;

public final class InvalidEmailAddress extends BusinessRuleViolation {
    public InvalidEmailAddress() {
        super("AUTH_INVALID_EMAIL", "E-mail address is not valid.");
    }
}
