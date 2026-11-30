package cm.lightway.identity.sessions.application.commands;

import cm.lightway.identity.credentials.api.CredentialsFacade;
import cm.lightway.identity.credentials.api.VerifiedIdentity;
import cm.lightway.identity.sessions.application.AuthTokens;
import cm.lightway.identity.sessions.application.services.SessionTokenService;
import cm.lightway.identity.sessions.domain.model.Audience;
import org.springframework.stereotype.Service;

/** Confirms the e-mail and logs the user in at once (the account is created and the driver is connected). */
@Service
public class LoginWithEmailCodeHandler {

    private final CredentialsFacade credentials;
    private final SessionTokenService tokens;

    public LoginWithEmailCodeHandler(CredentialsFacade credentials, SessionTokenService tokens) {
        this.credentials = credentials;
        this.tokens = tokens;
    }

    public AuthTokens handle(LoginWithEmailCodeCommand command) {
        VerifiedIdentity identity = credentials.verifyEmailCode(command.email(), command.code());
        return tokens.openSession(identity.userId(), identity.role(), Audience.MOBILE, command.deviceName(),
                identity.newlyRegistered());
    }
}
