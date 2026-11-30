package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.AuthenticationFailed;

public final class InvalidGoogleToken extends AuthenticationFailed {
    public InvalidGoogleToken() {
        super("AUTH_INVALID_GOOGLE_TOKEN", "The Google token is invalid.");
    }
}
