package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.BusinessRuleViolation;

public final class InvalidPhoneNumber extends BusinessRuleViolation {
    public InvalidPhoneNumber() {
        super("AUTH_INVALID_PHONE_NUMBER", "Phone number must be in E.164 format (e.g. +237612345678).");
    }
}
