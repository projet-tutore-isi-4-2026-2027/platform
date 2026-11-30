package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.QuotaExceeded;

public final class AccountLocked extends QuotaExceeded {
    public AccountLocked() {
        super("AUTH_ACCOUNT_LOCKED", "Too many failed password attempts. Try again later.");
    }
}
