package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.QuotaExceeded;

public final class TooManyCodeRequests extends QuotaExceeded {
    public TooManyCodeRequests() {
        super("AUTH_TOO_MANY_CODE_REQUESTS", "Too many verification codes requested. Try again later.");
    }
}
