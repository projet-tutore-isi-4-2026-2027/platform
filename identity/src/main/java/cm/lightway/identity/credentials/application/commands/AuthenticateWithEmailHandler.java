package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.api.VerifiedIdentity;
import cm.lightway.identity.credentials.application.LoginSettings;
import cm.lightway.identity.credentials.application.ports.PasswordHasher;
import cm.lightway.identity.credentials.domain.exceptions.AccountLocked;
import cm.lightway.identity.credentials.domain.exceptions.EmailNotVerified;
import cm.lightway.identity.credentials.domain.exceptions.InvalidCredentials;
import cm.lightway.identity.credentials.domain.model.Credential;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthenticateWithEmailHandler {

    private final IdentityRepository identities;
    private final PasswordHasher passwords;
    private final LoginSettings settings;
    private final Clock clock;

    public AuthenticateWithEmailHandler(IdentityRepository identities, PasswordHasher passwords,
                                        LoginSettings settings, Clock clock) {
        this.identities = identities;
        this.passwords = passwords;
        this.settings = settings;
        this.clock = clock;
    }

    /** noRollbackFor: the failure counter must be committed even though we throw. */
    @Transactional(noRollbackFor = {InvalidCredentials.class, AccountLocked.class})
    public VerifiedIdentity handle(AuthenticateWithEmailCommand command) {
        EmailAddress email = EmailAddress.of(command.email());
        Optional<Identity> found = identities.findByLogin(LoginMethod.EMAIL, email.value());
        if (found.isEmpty()) {
            passwords.spendTimeLikeARealCheck(command.password());
            throw new InvalidCredentials(); // same answer as a wrong password: no account enumeration
        }

        Identity identity = found.get();
        Instant now = clock.instant();
        Credential credential = identity.credential(LoginMethod.EMAIL).orElseThrow(InvalidCredentials::new);
        if (credential.isLocked(now)) {
            throw new AccountLocked();
        }

        boolean matches;
        if (credential.passwordHash() == null) { // e-mail known through Google only: no password to match
            passwords.spendTimeLikeARealCheck(command.password());
            matches = false;
        } else {
            matches = passwords.matches(command.password(), credential.passwordHash());
        }

        identity.recordPasswordAttempt(matches, now, settings.maxPasswordFailures(), settings.lockDuration());
        identities.save(identity);
        if (!matches) {
            throw new InvalidCredentials();
        }

        // Revealed only after a correct password, so the app can send the user to the confirmation screen.
        if (!identity.isEmailVerified()) {
            throw new EmailNotVerified();
        }
        identity.assertCanAuthenticate();
        return new VerifiedIdentity(identity.id(), identity.role().name(), false);
    }
}
