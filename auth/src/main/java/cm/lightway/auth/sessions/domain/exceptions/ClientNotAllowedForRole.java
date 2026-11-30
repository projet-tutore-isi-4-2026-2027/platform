package cm.lightway.auth.sessions.domain.exceptions;

import cm.lightway.auth.shared.domain.AccessForbidden;

/** An administrator on the mobile app, or a driver on the admin console. */
public final class ClientNotAllowedForRole extends AccessForbidden {
    public ClientNotAllowedForRole() {
        super("AUTH_CLIENT_NOT_ALLOWED", "This account type cannot be used with this application.");
    }
}
