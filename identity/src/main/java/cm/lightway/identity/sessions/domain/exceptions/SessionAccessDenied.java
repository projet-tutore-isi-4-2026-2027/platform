package cm.lightway.identity.sessions.domain.exceptions;

import cm.lightway.identity.shared.domain.AccessForbidden;

public final class SessionAccessDenied extends AccessForbidden {
    public SessionAccessDenied() {
        super("AUTH_ACCESS_DENIED", "You are not allowed to act on this session.");
    }
}
