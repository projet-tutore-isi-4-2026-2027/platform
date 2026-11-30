package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.api.VerifiedIdentity;
import cm.lightway.identity.credentials.domain.events.IdentityRegistered;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.model.PhoneNumber;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import java.time.Clock;
import java.util.Optional;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Login or registration with one flow: a known number logs in, an unknown one creates a DRIVER identity. */
@Service
public class FindOrRegisterDriverHandler {

    private final IdentityRepository identities;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public FindOrRegisterDriverHandler(IdentityRepository identities, Clock clock, ApplicationEventPublisher events) {
        this.identities = identities;
        this.clock = clock;
        this.events = events;
    }

    @Transactional
    public VerifiedIdentity handle(FindOrRegisterDriverCommand command) {
        PhoneNumber phone = PhoneNumber.of(command.phoneNumber());

        Optional<Identity> existing = identities.findByLogin(LoginMethod.PHONE, phone.value());
        if (existing.isPresent()) {
            Identity identity = existing.get();
            identity.assertCanAuthenticate();
            return new VerifiedIdentity(identity.id(), identity.role().name(), false);
        }

        Identity saved = identities.save(Identity.registerDriver(phone, clock.instant()));
        events.publishEvent(new IdentityRegistered(saved.id(), saved.role(), LoginMethod.PHONE, clock.instant()));
        return new VerifiedIdentity(saved.id(), saved.role().name(), true);
    }
}
