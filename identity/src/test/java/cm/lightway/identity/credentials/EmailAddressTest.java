package cm.lightway.identity.credentials;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cm.lightway.identity.credentials.domain.exceptions.InvalidEmailAddress;
import cm.lightway.identity.credentials.domain.exceptions.WeakPassword;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.services.PasswordPolicy;
import org.junit.jupiter.api.Test;

class EmailAddressTest {

    @Test
    void should_trim_and_lowercase() {
        assertThat(EmailAddress.of("  Jean.Dupont@Gmail.COM ").value()).isEqualTo("jean.dupont@gmail.com");
    }

    @Test
    void should_reject_malformed_address() {
        assertThatThrownBy(() -> EmailAddress.of("not-an-email")).isInstanceOf(InvalidEmailAddress.class);
    }

    @Test
    void should_mask_address_for_logs() {
        assertThat(EmailAddress.of("jean@gmail.com").masked()).isEqualTo("j***@gmail.com");
    }

    @Test
    void should_reject_short_or_too_long_password() {
        assertThatThrownBy(() -> PasswordPolicy.assertAcceptable("short")).isInstanceOf(WeakPassword.class);
        assertThatThrownBy(() -> PasswordPolicy.assertAcceptable("a".repeat(73))).isInstanceOf(WeakPassword.class);
        PasswordPolicy.assertAcceptable("longenough1");
    }
}
