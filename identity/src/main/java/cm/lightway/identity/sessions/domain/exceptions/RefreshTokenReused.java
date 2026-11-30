package cm.lightway.identity.sessions.domain.exceptions;

import cm.lightway.identity.shared.domain.AuthenticationFailed;

public final class RefreshTokenReused extends AuthenticationFailed {
    public RefreshTokenReused() {
        super("AUTH_REFRESH_TOKEN_REUSED", "A refresh token was used twice. The session has been revoked.");
    }
}
