package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.api.VerifiedIdentity;
import cm.lightway.identity.credentials.application.ports.GoogleProfile;
import cm.lightway.identity.credentials.application.ports.GoogleTokenVerifier;
import cm.lightway.identity.credentials.domain.events.IdentityRegistered;
import cm.lightway.identity.credentials.domain.exceptions.GoogleEmailNotVerified;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Google sign-in: log in, link to an existing e-mail account, or create a new driver. */
@Service
public class AuthenticateWithGoogleHandler {

    private final GoogleTokenVerifier google;
    private final IdentityRepository identities;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public AuthenticateWithGoogleHandler(GoogleTokenVerifier google, IdentityRepository identities, Clock clock,
                                         ApplicationEventPublisher events) {
        this.google = google;
        this.identities = identities;
        this.clock = clock;
        this.events = events;
    }

    @Transactional
    public VerifiedIdentity handle(AuthenticateWithGoogleCommand command) {
        GoogleProfile profile = google.verify(command.idToken());
        Instant now = clock.instant();

        // 1. Known Google account: plain login.
        Optional<Identity> byGoogle = identities.findByLogin(LoginMethod.GOOGLE, profile.subject());
        if (byGoogle.isPresent()) {
            Identity identity = byGoogle.get();
            identity.assertCanAuthenticate();
            return new VerifiedIdentity(identity.id(), identity.role().name(), false);
        }

        // 2. First time with Google: the e-mail must be vouched for by Google.
        if (!profile.emailVerified() || profile.email() == null) {
            throw new GoogleEmailNotVerified();
        }
        EmailAddress email = EmailAddress.of(profile.email());

        // 3. Same e-mail already registered here: same person, add Google to that identity.
        Optional<Identity> byEmail = identities.findByLogin(LoginMethod.EMAIL, email.value());
        if (byEmail.isPresent()) {
            Identity identity = byEmail.get();
            identity.assertCanAuthenticate();
            identity.linkGoogle(profile.subject(), now);
            Identity saved = identities.save(identity);
            return new VerifiedIdentity(saved.id(), saved.role().name(), false);
        }

        // 4. Brand new user.
        Identity saved = identities.save(Identity.registerWithGoogle(profile.subject(), email, now));
        events.publishEvent(new IdentityRegistered(saved.id(), saved.role(), LoginMethod.GOOGLE, now));
        return new VerifiedIdentity(saved.id(), saved.role().name(), true);
    }
}
