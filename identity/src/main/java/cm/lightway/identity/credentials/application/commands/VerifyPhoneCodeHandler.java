package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.application.VerificationSettings;
import cm.lightway.identity.credentials.application.ports.CodeHasher;
import cm.lightway.identity.credentials.domain.exceptions.InvalidOrExpiredCode;
import cm.lightway.identity.credentials.domain.exceptions.TooManyAttempts;
import cm.lightway.identity.credentials.domain.model.PhoneNumber;
import cm.lightway.identity.credentials.domain.model.VerificationCode;
import cm.lightway.identity.credentials.domain.model.VerificationOutcome;
import cm.lightway.identity.credentials.domain.repositories.VerificationCodeRepository;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VerifyPhoneCodeHandler {

    private final VerificationCodeRepository codes;
    private final CodeHasher hasher;
    private final VerificationSettings settings;
    private final Clock clock;

    public VerifyPhoneCodeHandler(VerificationCodeRepository codes, CodeHasher hasher, VerificationSettings settings,
                                  Clock clock) {
        this.codes = codes;
        this.hasher = hasher;
        this.settings = settings;
        this.clock = clock;
    }

    /** noRollbackFor: the failed-attempt counter must be committed even though we throw. */
    @Transactional(noRollbackFor = {InvalidOrExpiredCode.class, TooManyAttempts.class})
    public void handle(VerifyPhoneCodeCommand command) {
        PhoneNumber phone = PhoneNumber.of(command.phoneNumber());
        // Unknown number and wrong code give the same answer: no way to probe which numbers exist.
        VerificationCode code = codes.findLatestByPhone(phone).orElseThrow(InvalidOrExpiredCode::new);

        VerificationOutcome outcome = code.verify(
                hasher.hash(phone.value(), command.code()), clock.instant(), settings.maxAttempts());
        codes.save(code);

        switch (outcome) {
            case VERIFIED -> { }
            case MISMATCH, EXPIRED -> throw new InvalidOrExpiredCode();
            case ATTEMPTS_EXHAUSTED -> throw new TooManyAttempts();
        }
    }
}
