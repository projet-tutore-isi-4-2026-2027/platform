package cm.lightway.auth.sessions.domain.exceptions;

import cm.lightway.auth.shared.domain.AuthenticationFailed;

public final class SessionExpired extends AuthenticationFailed {
    public SessionExpired() {
        super("AUTH_SESSION_EXPIRED", "The session has expired. Please log in again.");
    }
}
