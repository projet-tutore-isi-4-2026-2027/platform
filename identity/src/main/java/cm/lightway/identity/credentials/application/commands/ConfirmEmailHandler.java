package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.api.VerifiedIdentity;
import cm.lightway.identity.credentials.domain.events.IdentityRegistered;
import cm.lightway.identity.credentials.domain.exceptions.InvalidOrExpiredCode;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import java.time.Clock;
import java.time.Instant;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Step 2: the address is now confirmed. The registration is complete, so UserRegistered is published only now. */
@Service
public class ConfirmEmailHandler {

    private final IdentityRepository identities;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public ConfirmEmailHandler(IdentityRepository identities, Clock clock, ApplicationEventPublisher events) {
        this.identities = identities;
        this.clock = clock;
        this.events = events;
    }

    @Transactional
    public VerifiedIdentity handle(ConfirmEmailCommand command) {
        EmailAddress email = EmailAddress.of(command.email());
        Identity identity = identities.findByLogin(LoginMethod.EMAIL, email.value()).orElseThrow(InvalidOrExpiredCode::new);
        identity.assertCanAuthenticate();

        boolean firstConfirmation = !identity.isEmailVerified();
        Instant now = clock.instant();
        identity.markEmailVerified(now);
        Identity saved = identities.save(identity);

        if (firstConfirmation) {
            events.publishEvent(new IdentityRegistered(saved.id(), saved.role(), LoginMethod.EMAIL, now));
        }
        return new VerifiedIdentity(saved.id(), saved.role().name(), firstConfirmation);
    }
}
