package cm.lightway.auth.sessions.application.commands;

import cm.lightway.auth.credentials.api.CredentialsFacade;
import cm.lightway.auth.credentials.api.VerifiedIdentity;
import cm.lightway.auth.sessions.application.AuthTokens;
import cm.lightway.auth.sessions.application.services.SessionTokenService;
import cm.lightway.auth.sessions.domain.model.Audience;
import org.springframework.stereotype.Service;

@Service
public class LoginWithGoogleHandler {

    private final CredentialsFacade credentials;
    private final SessionTokenService tokens;

    public LoginWithGoogleHandler(CredentialsFacade credentials, SessionTokenService tokens) {
        this.credentials = credentials;
        this.tokens = tokens;
    }

    public AuthTokens handle(LoginWithGoogleCommand command) {
        VerifiedIdentity identity = credentials.verifyGoogleToken(command.idToken());
        return tokens.openSession(identity.userId(), identity.role(), Audience.MOBILE, command.deviceName(),
                identity.newlyRegistered());
    }
}
