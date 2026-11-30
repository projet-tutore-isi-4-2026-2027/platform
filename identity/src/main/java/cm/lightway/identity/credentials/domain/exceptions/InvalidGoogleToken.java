package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.AuthenticationFailed;

public final class InvalidGoogleToken extends AuthenticationFailed {
    public InvalidGoogleToken() {
        super("AUTH_INVALID_GOOGLE_TOKEN", "The Google token is invalid.");
    }
}
