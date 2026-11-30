package cm.lightway.identity.credentials.domain.exceptions;

import cm.lightway.identity.shared.domain.AuthenticationFailed;

public final class InvalidCredentials extends AuthenticationFailed {
    public InvalidCredentials() {
        super("AUTH_INVALID_CREDENTIALS", "E-mail or password is incorrect.");
    }
}
