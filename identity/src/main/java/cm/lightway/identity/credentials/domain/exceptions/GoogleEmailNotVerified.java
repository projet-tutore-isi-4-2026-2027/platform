package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.BusinessRuleViolation;

public final class GoogleEmailNotVerified extends BusinessRuleViolation {
    public GoogleEmailNotVerified() {
        super("AUTH_GOOGLE_EMAIL_NOT_VERIFIED", "The Google account has no verified e-mail address.");
    }
}
