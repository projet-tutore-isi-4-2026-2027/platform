package cm.lightway.identity.credentials;

import static org.assertj.core.api.Assertions.assertThat;

import cm.lightway.identity.credentials.domain.model.EmailVerificationCode;
import cm.lightway.identity.credentials.domain.model.VerificationOutcome;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EmailVerificationCodeTest {

    private static final Instant NOW = Instant.parse("2026-11-29T10:00:00Z");

    private EmailVerificationCode newCode() {
        return EmailVerificationCode.issue(UUID.randomUUID(), "hash", NOW, Duration.ofMinutes(5));
    }

    @Test
    void should_be_usable_once() {
        EmailVerificationCode code = newCode();
        assertThat(code.verify("hash", NOW, 5)).isEqualTo(VerificationOutcome.VERIFIED);
        assertThat(code.verify("hash", NOW, 5)).isEqualTo(VerificationOutcome.EXPIRED);
    }

    @Test
    void should_lock_after_max_failed_attempts() {
        EmailVerificationCode code = newCode();
        assertThat(code.verify("bad", NOW, 2)).isEqualTo(VerificationOutcome.MISMATCH);
        assertThat(code.verify("bad", NOW, 2)).isEqualTo(VerificationOutcome.ATTEMPTS_EXHAUSTED);
        assertThat(code.verify("hash", NOW, 2)).isEqualTo(VerificationOutcome.ATTEMPTS_EXHAUSTED);
    }

    @Test
    void should_expire() {
        assertThat(newCode().verify("hash", NOW.plusSeconds(300), 5)).isEqualTo(VerificationOutcome.EXPIRED);
    }
}
