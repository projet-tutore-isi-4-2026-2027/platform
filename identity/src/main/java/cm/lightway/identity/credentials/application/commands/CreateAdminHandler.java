package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.application.ports.PasswordHasher;
import cm.lightway.identity.credentials.domain.exceptions.EmailAlreadyUsed;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import cm.lightway.identity.credentials.domain.services.PasswordPolicy;
import java.time.Clock;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Administration command (18.3): reachable only from the command line on the server, never from an HTTP route.
 * No UserRegistered event is published: administrators have no driver profile in Accounts.
 */
@Service
public class CreateAdminHandler {

    private static final Logger log = LoggerFactory.getLogger(CreateAdminHandler.class);

    private final IdentityRepository identities;
    private final PasswordHasher passwords;
    private final Clock clock;

    public CreateAdminHandler(IdentityRepository identities, PasswordHasher passwords, Clock clock) {
        this.identities = identities;
        this.passwords = passwords;
        this.clock = clock;
    }

    @Transactional
    public UUID handle(CreateAdminCommand command) {
        EmailAddress email = EmailAddress.of(command.email());
        PasswordPolicy.assertAcceptableForAdmin(command.initialPassword());
        if (identities.findByLogin(LoginMethod.EMAIL, email.value()).isPresent()) {
            throw new EmailAlreadyUsed();
        }
        Identity saved = identities.save(
                Identity.registerAdmin(email, passwords.hash(command.initialPassword()), clock.instant()));
        log.info("Administrator created: {}", email.masked());
        return saved.id();
    }
}
