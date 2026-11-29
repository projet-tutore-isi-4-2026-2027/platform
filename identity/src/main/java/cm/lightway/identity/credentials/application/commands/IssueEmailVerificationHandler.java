package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.application.VerificationSettings;
import cm.lightway.identity.credentials.application.ports.CodeGenerator;
import cm.lightway.identity.credentials.application.ports.CodeHasher;
import cm.lightway.identity.credentials.domain.events.EmailVerificationIssued;
import cm.lightway.identity.credentials.domain.model.EmailVerificationCode;
import cm.lightway.identity.credentials.domain.repositories.EmailVerificationCodeRepository;
import cm.lightway.identity.credentials.domain.services.CodeRequestPolicy;
import java.time.Clock;
import java.time.Instant;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Issues a confirmation code and asks Notifications (through the outbox) to e-mail it. */
@Service
public class IssueEmailVerificationHandler {

    private final EmailVerificationCodeRepository codes;
    private final CodeGenerator generator;
    private final CodeHasher hasher;
    private final VerificationSettings settings;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public IssueEmailVerificationHandler(EmailVerificationCodeRepository codes, CodeGenerator generator,
                                         CodeHasher hasher, VerificationSettings settings, Clock clock,
                                         ApplicationEventPublisher events) {
        this.codes = codes;
        this.generator = generator;
        this.hasher = hasher;
        this.settings = settings;
        this.clock = clock;
        this.events = events;
    }

    @Transactional
    public EmailCodeResult handle(IssueEmailVerificationCommand command) {
        Instant now = clock.instant();
        CodeRequestPolicy.assertAllowed(
                codes.countIssuedSince(command.identityId(), now.minus(settings.requestWindow())),
                settings.maxRequestsPerWindow());

        String code = generator.generate();
        EmailVerificationCode saved = codes.save(EmailVerificationCode.issue(
                command.identityId(), hasher.hash(command.email(), code), now, settings.ttl()));

        events.publishEvent(new EmailVerificationIssued(
                saved.id(), command.email(), code, saved.expiresAt(), command.locale(), now));
        return new EmailCodeResult(settings.ttl().toSeconds());
    }
}
