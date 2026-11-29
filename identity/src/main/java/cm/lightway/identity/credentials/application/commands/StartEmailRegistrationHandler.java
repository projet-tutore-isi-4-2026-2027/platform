package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.domain.model.EmailAddress;
import java.util.UUID;
import org.springframework.stereotype.Service;

/**
 * Not @Transactional on purpose: one transaction = one aggregate. Step 1 saves the Identity, step 2 the code.
 * If step 2 fails, the user simply asks for a new code (ResendEmailVerificationHandler).
 */
@Service
public class StartEmailRegistrationHandler {

    private final RegisterEmailIdentityHandler registerIdentity;
    private final IssueEmailVerificationHandler issueVerification;

    public StartEmailRegistrationHandler(RegisterEmailIdentityHandler registerIdentity,
                                         IssueEmailVerificationHandler issueVerification) {
        this.registerIdentity = registerIdentity;
        this.issueVerification = issueVerification;
    }

    public EmailCodeResult handle(StartEmailRegistrationCommand command) {
        UUID identityId = registerIdentity.handle(new RegisterEmailIdentityCommand(command.email(), command.password()));
        return issueVerification.handle(new IssueEmailVerificationCommand(
                identityId, EmailAddress.of(command.email()).value(), command.locale()));
    }
}
