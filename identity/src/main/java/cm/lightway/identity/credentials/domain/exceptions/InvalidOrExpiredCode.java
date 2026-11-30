package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.BusinessRuleViolation;

public final class InvalidOrExpiredCode extends BusinessRuleViolation {
    public InvalidOrExpiredCode() {
        super("AUTH_INVALID_OR_EXPIRED_CODE", "The verification code is invalid or has expired.");
    }
}
