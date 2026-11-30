package cm.lightway.identity.credentials;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cm.lightway.identity.credentials.domain.exceptions.EmailAlreadyUsed;
import cm.lightway.identity.credentials.domain.model.Credential;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import java.time.Duration;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class IdentityTest {

    private static final Instant NOW = Instant.parse("2026-11-29T10:00:00Z");
    private static final Duration LOCK = Duration.ofMinutes(15);
    private static final EmailAddress EMAIL = EmailAddress.of("jean@gmail.com");

    @Test
    void should_start_with_unverified_email() {
        assertThat(Identity.registerWithEmail(EMAIL, "hash").isEmailVerified()).isFalse();
    }

    @Test
    void should_refuse_to_register_again_a_confirmed_address() {
        Identity identity = Identity.registerWithEmail(EMAIL, "hash");
        identity.markEmailVerified(NOW);
        assertThatThrownBy(() -> identity.replaceUnverifiedEmailPassword("other")).isInstanceOf(EmailAlreadyUsed.class);
    }

    @Test
    void should_replace_password_of_an_unconfirmed_registration() {
        Identity identity = Identity.registerWithEmail(EMAIL, "first");
        identity.replaceUnverifiedEmailPassword("second");
        assertThat(identity.credential(LoginMethod.EMAIL).orElseThrow().passwordHash()).isEqualTo("second");
    }

    @Test
    void should_lock_after_max_failures_and_unlock_after_duration() {
        Identity identity = Identity.registerWithEmail(EMAIL, "hash");
        identity.markEmailVerified(NOW);
        Credential email = identity.credential(LoginMethod.EMAIL).orElseThrow();

        identity.recordPasswordAttempt(false, NOW, 3, LOCK);
        identity.recordPasswordAttempt(false, NOW, 3, LOCK);
        assertThat(email.isLocked(NOW)).isFalse();
        identity.recordPasswordAttempt(false, NOW, 3, LOCK);
        assertThat(email.isLocked(NOW)).isTrue();
        assertThat(email.isLocked(NOW.plus(LOCK))).isFalse();
    }

    @Test
    void should_reset_failures_after_a_successful_login() {
        Identity identity = Identity.registerWithEmail(EMAIL, "hash");
        identity.recordPasswordAttempt(false, NOW, 3, LOCK);
        identity.recordPasswordAttempt(true, NOW, 3, LOCK);
        assertThat(identity.credential(LoginMethod.EMAIL).orElseThrow().failedAttempts()).isZero();
    }

    @Test
    void should_remove_attackers_password_when_google_confirms_an_unconfirmed_address() {
        Identity identity = Identity.registerWithEmail(EMAIL, "ATTACKER_HASH");
        identity.linkGoogle("google-sub", NOW);

        Credential email = identity.credential(LoginMethod.EMAIL).orElseThrow();
        assertThat(email.isVerified()).isTrue();
        assertThat(email.passwordHash()).isNull();
        assertThat(identity.credential(LoginMethod.GOOGLE)).isPresent();
    }

    @Test
    void should_keep_the_password_when_linking_google_to_a_confirmed_address() {
        Identity identity = Identity.registerWithEmail(EMAIL, "OWNER_HASH");
        identity.markEmailVerified(NOW);
        identity.linkGoogle("google-sub", NOW);
        assertThat(identity.credential(LoginMethod.EMAIL).orElseThrow().passwordHash()).isEqualTo("OWNER_HASH");
    }

    @Test
    void should_create_two_verified_credentials_for_a_google_signup() {
        Identity identity = Identity.registerWithGoogle("google-sub", EMAIL, NOW);
        assertThat(identity.credentials()).hasSize(2);
        assertThat(identity.isEmailVerified()).isTrue();
    }
}
