package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.BusinessRuleViolation;

public final class InvalidPhoneNumber extends BusinessRuleViolation {
    public InvalidPhoneNumber() {
        super("AUTH_INVALID_PHONE_NUMBER", "Phone number must be in E.164 format (e.g. +237612345678).");
    }
}
