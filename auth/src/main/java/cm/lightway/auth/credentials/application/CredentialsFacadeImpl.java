package cm.lightway.auth.credentials.application;

import cm.lightway.auth.credentials.api.CredentialsFacade;
import cm.lightway.auth.credentials.api.VerifiedIdentity;
import cm.lightway.auth.credentials.application.commands.AuthenticateWithEmailCommand;
import cm.lightway.auth.credentials.application.commands.AuthenticateWithEmailHandler;
import cm.lightway.auth.credentials.application.commands.AuthenticateWithGoogleCommand;
import cm.lightway.auth.credentials.application.commands.AuthenticateWithGoogleHandler;
import cm.lightway.auth.credentials.application.commands.ConfirmEmailCommand;
import cm.lightway.auth.credentials.application.commands.ConfirmEmailHandler;
import cm.lightway.auth.credentials.application.commands.FindOrRegisterDriverCommand;
import cm.lightway.auth.credentials.application.commands.FindOrRegisterDriverHandler;
import cm.lightway.auth.credentials.application.commands.VerifyEmailCodeCommand;
import cm.lightway.auth.credentials.application.commands.VerifyEmailCodeHandler;
import cm.lightway.auth.credentials.application.commands.VerifyPhoneCodeCommand;
import cm.lightway.auth.credentials.application.commands.VerifyPhoneCodeHandler;
import cm.lightway.auth.credentials.application.queries.GetAuthenticableIdentityHandler;
import cm.lightway.auth.credentials.application.queries.GetAuthenticableIdentityQuery;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Deliberately NOT transactional: "one transaction = one aggregate". Multi-step flows (consume the code,
 * then update the identity) are chained here, each step in its own transaction.
 */
@Service
public class CredentialsFacadeImpl implements CredentialsFacade {

    private final VerifyPhoneCodeHandler verifyPhoneCode;
    private final FindOrRegisterDriverHandler findOrRegisterDriver;
    private final VerifyEmailCodeHandler verifyEmailCode;
    private final ConfirmEmailHandler confirmEmail;
    private final AuthenticateWithEmailHandler authenticateWithEmail;
    private final AuthenticateWithGoogleHandler authenticateWithGoogle;
    private final GetAuthenticableIdentityHandler getAuthenticableIdentity;

    public CredentialsFacadeImpl(VerifyPhoneCodeHandler verifyPhoneCode, FindOrRegisterDriverHandler findOrRegisterDriver,
                                 VerifyEmailCodeHandler verifyEmailCode, ConfirmEmailHandler confirmEmail,
                                 AuthenticateWithEmailHandler authenticateWithEmail,
                                 AuthenticateWithGoogleHandler authenticateWithGoogle,
                                 GetAuthenticableIdentityHandler getAuthenticableIdentity) {
        this.verifyPhoneCode = verifyPhoneCode;
        this.findOrRegisterDriver = findOrRegisterDriver;
        this.verifyEmailCode = verifyEmailCode;
        this.confirmEmail = confirmEmail;
        this.authenticateWithEmail = authenticateWithEmail;
        this.authenticateWithGoogle = authenticateWithGoogle;
        this.getAuthenticableIdentity = getAuthenticableIdentity;
    }

    @Override
    public VerifiedIdentity verifyPhoneCode(String phoneNumber, String code) {
        verifyPhoneCode.handle(new VerifyPhoneCodeCommand(phoneNumber, code));
        return findOrRegisterDriver.handle(new FindOrRegisterDriverCommand(phoneNumber));
    }

    @Override
    public VerifiedIdentity verifyEmailCode(String email, String code) {
        verifyEmailCode.handle(new VerifyEmailCodeCommand(email, code));
        return confirmEmail.handle(new ConfirmEmailCommand(email));
    }

    @Override
    public VerifiedIdentity verifyEmailPassword(String email, String password) {
        return authenticateWithEmail.handle(new AuthenticateWithEmailCommand(email, password));
    }

    @Override
    public VerifiedIdentity verifyGoogleToken(String idToken) {
        return authenticateWithGoogle.handle(new AuthenticateWithGoogleCommand(idToken));
    }

    @Override
    public Optional<VerifiedIdentity> findAuthenticableIdentity(UUID userId) {
        return getAuthenticableIdentity.handle(new GetAuthenticableIdentityQuery(userId));
    }
}
