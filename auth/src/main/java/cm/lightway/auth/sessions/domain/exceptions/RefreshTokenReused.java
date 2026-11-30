package cm.lightway.auth.sessions.domain.exceptions;

import cm.lightway.auth.shared.domain.AuthenticationFailed;

public final class RefreshTokenReused extends AuthenticationFailed {
    public RefreshTokenReused() {
        super("AUTH_REFRESH_TOKEN_REUSED", "A refresh token was used twice. The session has been revoked.");
    }
}
