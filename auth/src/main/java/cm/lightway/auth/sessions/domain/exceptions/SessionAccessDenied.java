package cm.lightway.auth.sessions.domain.exceptions;

import cm.lightway.auth.shared.domain.AccessForbidden;

public final class SessionAccessDenied extends AccessForbidden {
    public SessionAccessDenied() {
        super("AUTH_ACCESS_DENIED", "You are not allowed to act on this session.");
    }
}
