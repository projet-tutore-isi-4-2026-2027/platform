package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.BusinessRuleViolation;

public final class WeakPassword extends BusinessRuleViolation {
    public WeakPassword() {
        super("AUTH_WEAK_PASSWORD", "Password is too short (8 characters, 12 for administrators) or longer than 72 bytes.");
    }
}
