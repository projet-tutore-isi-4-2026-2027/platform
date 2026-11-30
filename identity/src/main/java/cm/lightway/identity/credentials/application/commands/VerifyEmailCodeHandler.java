package cm.lightway.identity.credentials.application.commands;

import cm.lightway.identity.credentials.application.VerificationSettings;
import cm.lightway.identity.credentials.application.ports.CodeHasher;
import cm.lightway.identity.credentials.domain.exceptions.InvalidOrExpiredCode;
import cm.lightway.identity.credentials.domain.exceptions.TooManyAttempts;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.EmailVerificationCode;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.model.VerificationOutcome;
import cm.lightway.identity.credentials.domain.repositories.EmailVerificationCodeRepository;
import cm.lightway.identity.credentials.domain.repositories.IdentityRepository;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Step 1 of the e-mail confirmation: consumes the code. Step 2 (ConfirmEmailHandler) marks the address verified. */
@Service
public class VerifyEmailCodeHandler {

    private final IdentityRepository identities;
    private final EmailVerificationCodeRepository codes;
    private final CodeHasher hasher;
    private final VerificationSettings settings;
    private final Clock clock;

    public VerifyEmailCodeHandler(IdentityRepository identities, EmailVerificationCodeRepository codes,
                                  CodeHasher hasher, VerificationSettings settings, Clock clock) {
        this.identities = identities;
        this.codes = codes;
        this.hasher = hasher;
        this.settings = settings;
        this.clock = clock;
    }

    /** noRollbackFor: the failed-attempt counter must be committed even though we throw. */
    @Transactional(noRollbackFor = {InvalidOrExpiredCode.class, TooManyAttempts.class})
    public void handle(VerifyEmailCodeCommand command) {
        EmailAddress email = EmailAddress.of(command.email());
        // Unknown address, already confirmed, or wrong code: one single answer.
        Identity identity = identities.findByLogin(LoginMethod.EMAIL, email.value())
                .filter(i -> !i.isEmailVerified())
                .orElseThrow(InvalidOrExpiredCode::new);
        EmailVerificationCode code = codes.findLatestByIdentityId(identity.id()).orElseThrow(InvalidOrExpiredCode::new);

        VerificationOutcome outcome = code.verify(
                hasher.hash(email.value(), command.code()), clock.instant(), settings.maxAttempts());
        codes.save(code);

        switch (outcome) {
            case VERIFIED -> { }
            case MISMATCH, EXPIRED -> throw new InvalidOrExpiredCode();
            case ATTEMPTS_EXHAUSTED -> throw new TooManyAttempts();
        }
    }
}
