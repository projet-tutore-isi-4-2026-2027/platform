package cm.lightway.identity.sessions.application.commands;

import cm.lightway.identity.credentials.api.CredentialsFacade;
import cm.lightway.identity.credentials.api.VerifiedIdentity;
import cm.lightway.identity.sessions.application.AuthTokens;
import cm.lightway.identity.sessions.application.services.SessionTokenService;
import cm.lightway.identity.sessions.domain.model.Audience;
import org.springframework.stereotype.Service;

/**
 * Admin console login (22.6): e-mail + password, token with aud = lightway-admin.
 * Same password checks and lock-out as drivers; SessionTokenService refuses a non-ADMIN role for this audience.
 */
@Service
public class LoginAdminHandler {

    private final CredentialsFacade credentials;
    private final SessionTokenService tokens;

    public LoginAdminHandler(CredentialsFacade credentials, SessionTokenService tokens) {
        this.credentials = credentials;
        this.tokens = tokens;
    }

    public AuthTokens handle(LoginAdminCommand command) {
        VerifiedIdentity identity = credentials.verifyEmailPassword(command.email(), command.password());
        return tokens.openSession(identity.userId(), identity.role(), Audience.ADMIN, command.deviceName(), false);
    }
}
