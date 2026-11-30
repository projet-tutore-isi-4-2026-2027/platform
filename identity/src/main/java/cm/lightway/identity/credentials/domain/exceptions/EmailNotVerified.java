package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.AccessForbidden;

public final class EmailNotVerified extends AccessForbidden {
    public EmailNotVerified() {
        super("AUTH_EMAIL_NOT_VERIFIED", "The e-mail address has not been verified yet.");
    }
}
