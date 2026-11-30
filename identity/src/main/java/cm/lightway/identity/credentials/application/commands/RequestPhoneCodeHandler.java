package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.application.VerificationSettings;
import cm.lightway.identity.credentials.application.ports.CodeGenerator;
import cm.lightway.identity.credentials.application.ports.CodeHasher;
import cm.lightway.identity.credentials.domain.events.VerificationCodeIssued;
import cm.lightway.identity.credentials.domain.model.PhoneNumber;
import cm.lightway.identity.credentials.domain.model.VerificationCode;
import cm.lightway.identity.credentials.domain.repositories.VerificationCodeRepository;
import cm.lightway.identity.credentials.domain.services.CodeRequestPolicy;
import java.time.Clock;
import java.time.Instant;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RequestPhoneCodeHandler {

    private final VerificationCodeRepository codes;
    private final CodeGenerator generator;
    private final CodeHasher hasher;
    private final VerificationSettings settings;
    private final Clock clock;
    private final ApplicationEventPublisher events;

    public RequestPhoneCodeHandler(VerificationCodeRepository codes, CodeGenerator generator, CodeHasher hasher,
                                   VerificationSettings settings, Clock clock, ApplicationEventPublisher events) {
        this.codes = codes;
        this.generator = generator;
        this.hasher = hasher;
        this.settings = settings;
        this.clock = clock;
        this.events = events;
    }

    @Transactional
    public RequestPhoneCodeResult handle(RequestPhoneCodeCommand command) {
        PhoneNumber phone = PhoneNumber.of(command.phoneNumber());
        Instant now = clock.instant();

        CodeRequestPolicy.assertAllowed(
                codes.countIssuedSince(phone, now.minus(settings.requestWindow())), settings.maxRequestsPerWindow());

        String code = generator.generate();
        VerificationCode saved = codes.save(
                VerificationCode.issue(phone, hasher.hash(phone.value(), code), now, settings.ttl()));

        // The aggregate has its id now (19.2): the event is created after the save.
        // A synchronous listener writes it in the outbox, in this same transaction.
        events.publishEvent(new VerificationCodeIssued(
                saved.id(), phone.value(), code, saved.expiresAt(), command.locale(), now));

        return new RequestPhoneCodeResult(settings.ttl().toSeconds());
    }
}
