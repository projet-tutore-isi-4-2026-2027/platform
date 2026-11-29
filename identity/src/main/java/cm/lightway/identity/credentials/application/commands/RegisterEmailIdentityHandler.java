package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.application.ports.PasswordHasher;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import cm.lightway.identity.credentials.domain.services.PasswordPolicy;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Creates the identity (unverified e-mail). It cannot log in until the address is confirmed. */
@Service
public class RegisterEmailIdentityHandler {

    private final IdentityRepository identities;
    private final PasswordHasher passwords;

    public RegisterEmailIdentityHandler(IdentityRepository identities, PasswordHasher passwords) {
        this.identities = identities;
        this.passwords = passwords;
    }

    @Transactional
    public UUID handle(RegisterEmailIdentityCommand command) {
        EmailAddress email = EmailAddress.of(command.email());
        PasswordPolicy.assertAcceptable(command.password());
        String hash = passwords.hash(command.password());

        Optional<Identity> existing = identities.findByLogin(LoginMethod.EMAIL, email.value());
        if (existing.isPresent()) {
            Identity identity = existing.get();
            identity.replaceUnverifiedEmailPassword(hash); // refuses with 409 if the address is already confirmed
            return identities.save(identity).id();
        }
        return identities.save(Identity.registerWithEmail(email, hash)).id();
    }
}
