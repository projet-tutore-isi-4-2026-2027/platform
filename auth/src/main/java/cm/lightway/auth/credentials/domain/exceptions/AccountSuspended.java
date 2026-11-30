package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.AccessForbidden;

public final class AccountSuspended extends AccessForbidden {
    public AccountSuspended() {
        super("AUTH_ACCOUNT_SUSPENDED", "This account is suspended.");
    }
}
