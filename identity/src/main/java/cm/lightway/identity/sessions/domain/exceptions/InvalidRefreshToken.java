package cm.lightway.identity.sessions.domain.exceptions;

import cm.lightway.identity.shared.domain.AuthenticationFailed;

public final class InvalidRefreshToken extends AuthenticationFailed {
    public InvalidRefreshToken() {
        super("AUTH_INVALID_REFRESH_TOKEN", "The refresh token is invalid.");
    }
}
