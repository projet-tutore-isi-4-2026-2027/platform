package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.BusinessRuleViolation;

public final class GoogleEmailNotVerified extends BusinessRuleViolation {
    public GoogleEmailNotVerified() {
        super("AUTH_GOOGLE_EMAIL_NOT_VERIFIED", "The Google account has no verified e-mail address.");
    }
}
