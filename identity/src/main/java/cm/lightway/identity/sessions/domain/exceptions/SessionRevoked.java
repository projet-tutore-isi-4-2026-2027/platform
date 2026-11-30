package cm.lightway.identity.sessions.domain.exceptions;

import cm.lightway.identity.shared.domain.AuthenticationFailed;

public final class SessionRevoked extends AuthenticationFailed {
    public SessionRevoked() {
        super("AUTH_SESSION_REVOKED", "The session has been revoked. Please log in again.");
    }
}
