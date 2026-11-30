package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.QuotaExceeded;

public final class TooManyAttempts extends QuotaExceeded {
    public TooManyAttempts() {
        super("AUTH_TOO_MANY_ATTEMPTS", "Too many failed attempts for this code. Request a new code.");
    }
}
