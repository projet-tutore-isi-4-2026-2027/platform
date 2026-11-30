package cm.lightway.auth.sessions.domain.exceptions;

import cm.lightway.auth.shared.domain.AuthenticationFailed;

public final class InvalidRefreshToken extends AuthenticationFailed {
    public InvalidRefreshToken() {
        super("AUTH_INVALID_REFRESH_TOKEN", "The refresh token is invalid.");
    }
}
