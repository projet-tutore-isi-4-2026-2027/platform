package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.AccessForbidden;

public final class AccountSuspended extends AccessForbidden {
    public AccountSuspended() {
        super("AUTH_ACCOUNT_SUSPENDED", "This account is suspended.");
    }
}
