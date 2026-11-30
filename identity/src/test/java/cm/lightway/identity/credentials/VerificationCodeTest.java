package cm.lightway.identity.credentials;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cm.lightway.identity.credentials.domain.exceptions.TooManyCodeRequests;
import cm.lightway.identity.credentials.domain.model.PhoneNumber;
import cm.lightway.identity.credentials.domain.model.VerificationCode;
import cm.lightway.identity.credentials.domain.model.VerificationOutcome;
import cm.lightway.identity.credentials.domain.services.CodeRequestPolicy;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class VerificationCodeTest {

    private static final Instant NOW = Instant.parse("2026-11-29T10:00:00Z");

    private VerificationCode newCode() {
        return VerificationCode.issue(PhoneNumber.of("+237612345678"), "hash", NOW, Duration.ofMinutes(5));
    }

    @Test
    void should_verify_code_once() {
        VerificationCode code = newCode();
        assertThat(code.verify("hash", NOW, 5)).isEqualTo(VerificationOutcome.VERIFIED);
        assertThat(code.verify("hash", NOW, 5)).isEqualTo(VerificationOutcome.EXPIRED);
    }

    @Test
    void should_reject_expired_code() {
        assertThat(newCode().verify("hash", NOW.plusSeconds(300), 5)).isEqualTo(VerificationOutcome.EXPIRED);
    }

    @Test
    void should_lock_code_after_max_failed_attempts_even_if_next_one_is_right() {
        VerificationCode code = newCode();
        assertThat(code.verify("bad", NOW, 2)).isEqualTo(VerificationOutcome.MISMATCH);
        assertThat(code.verify("bad", NOW, 2)).isEqualTo(VerificationOutcome.ATTEMPTS_EXHAUSTED);
        assertThat(code.verify("hash", NOW, 2)).isEqualTo(VerificationOutcome.ATTEMPTS_EXHAUSTED);
    }

    @Test
    void should_reject_new_code_request_when_window_quota_reached() {
        assertThatThrownBy(() -> CodeRequestPolicy.assertAllowed(3, 3)).isInstanceOf(TooManyCodeRequests.class);
        CodeRequestPolicy.assertAllowed(2, 3);
    }
}
