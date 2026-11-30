package cm.lightway.identity.sessions.application.commands;

import cm.lightway.identity.credentials.api.CredentialsFacade;
import cm.lightway.identity.credentials.api.VerifiedIdentity;
import cm.lightway.identity.sessions.application.AuthTokens;
import cm.lightway.identity.sessions.application.services.SessionTokenService;
import cm.lightway.identity.sessions.domain.model.Audience;
import org.springframework.stereotype.Service;

/**
 * Not @Transactional on purpose: credentials and sessions are two sub-domains, so two transactions
 * (7.1). The only way to reach credentials is its public facade.
 */
@Service
public class LoginWithPhoneHandler {

    private final CredentialsFacade credentials;
    private final SessionTokenService tokens;

    public LoginWithPhoneHandler(CredentialsFacade credentials, SessionTokenService tokens) {
        this.credentials = credentials;
        this.tokens = tokens;
    }

    public AuthTokens handle(LoginWithPhoneCommand command) {
        VerifiedIdentity identity = credentials.verifyPhoneCode(command.phoneNumber(), command.code());
        // Phone login is the mobile app flow; the admin console will use e-mail + password (22.6).
        return tokens.openSession(identity.userId(), identity.role(), Audience.MOBILE, command.deviceName(),
                identity.newlyRegistered());
    }
}
