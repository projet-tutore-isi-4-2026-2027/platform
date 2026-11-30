package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.application.VerificationSettings;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ResendEmailVerificationHandler {

    private final IdentityRepository identities;
    private final IssueEmailVerificationHandler issueVerification;
    private final VerificationSettings settings;

    public ResendEmailVerificationHandler(IdentityRepository identities, IssueEmailVerificationHandler issueVerification,
                                          VerificationSettings settings) {
        this.identities = identities;
        this.issueVerification = issueVerification;
        this.settings = settings;
    }

    /** Same answer whether the address is unknown, already confirmed, or pending: nobody can probe which e-mails exist. */
    @Transactional
    public EmailCodeResult handle(ResendEmailVerificationCommand command) {
        EmailAddress email = EmailAddress.of(command.email());
        Optional<Identity> identity = identities.findByLogin(LoginMethod.EMAIL, email.value());
        if (identity.isEmpty() || identity.get().isEmailVerified()) {
            return new EmailCodeResult(settings.ttl().toSeconds());
        }
        return issueVerification.handle(
                new IssueEmailVerificationCommand(identity.get().id(), email.value(), command.locale()));
    }
}
