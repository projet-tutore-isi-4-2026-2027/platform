package cm.lightway.auth.credentials.domain.exceptions;

import cm.lightway.auth.shared.domain.AuthenticationFailed;

public final class InvalidCredentials extends AuthenticationFailed {
    public InvalidCredentials() {
        super("AUTH_INVALID_CREDENTIALS", "E-mail or password is incorrect.");
    }
}
