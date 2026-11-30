package cm.lightway.auth.sessions.application.commands;

import cm.lightway.auth.credentials.api.CredentialsFacade;
import cm.lightway.auth.credentials.api.VerifiedIdentity;
import cm.lightway.auth.sessions.application.AuthTokens;
import cm.lightway.auth.sessions.application.services.SessionTokenService;
import cm.lightway.auth.sessions.domain.model.Audience;
import org.springframework.stereotype.Service;

@Service
public class LoginWithEmailPasswordHandler {

    private final CredentialsFacade credentials;
    private final SessionTokenService tokens;

    public LoginWithEmailPasswordHandler(CredentialsFacade credentials, SessionTokenService tokens) {
        this.credentials = credentials;
        this.tokens = tokens;
    }

    public AuthTokens handle(LoginWithEmailPasswordCommand command) {
        VerifiedIdentity identity = credentials.verifyEmailPassword(command.email(), command.password());
        return tokens.openSession(identity.userId(), identity.role(), Audience.MOBILE, command.deviceName(), false);
    }
}
