package cm.lightway.identity.credentials;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cm.lightway.identity.credentials.domain.exceptions.WeakPassword;
import cm.lightway.identity.credentials.domain.model.EmailAddress;
import cm.lightway.identity.credentials.domain.model.Identity;
import cm.lightway.identity.credentials.domain.model.LoginMethod;
import cm.lightway.identity.credentials.domain.model.Role;
import cm.lightway.identity.credentials.domain.services.PasswordPolicy;
import java.time.Instant;
import org.junit.jupiter.api.Test;

class AdminIdentityTest {

    @Test
    void should_create_admin_with_confirmed_email_and_initial_password() {
        Identity admin = Identity.registerAdmin(
                EmailAddress.of("admin@lightway.cm"), "hash", Instant.parse("2026-11-30T08:00:00Z"));

        assertThat(admin.role()).isEqualTo(Role.ADMIN);
        assertThat(admin.isEmailVerified()).isTrue();
        assertThat(admin.credential(LoginMethod.EMAIL).orElseThrow().passwordHash()).isEqualTo("hash");
    }

    @Test
    void should_require_12_characters_for_an_admin_password() {
        assertThatThrownBy(() -> PasswordPolicy.assertAcceptableForAdmin("elevenchars")).isInstanceOf(WeakPassword.class);
        PasswordPolicy.assertAcceptableForAdmin("twelve-chars");
    }
}
