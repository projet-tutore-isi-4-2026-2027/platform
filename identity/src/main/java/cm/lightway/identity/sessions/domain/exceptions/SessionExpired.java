package cm.lightway.identity.sessions.domain.exceptions;

import cm.lightway.identity.shared.domain.AuthenticationFailed;

public final class SessionExpired extends AuthenticationFailed {
    public SessionExpired() {
        super("AUTH_SESSION_EXPIRED", "The session has expired. Please log in again.");
    }
}
