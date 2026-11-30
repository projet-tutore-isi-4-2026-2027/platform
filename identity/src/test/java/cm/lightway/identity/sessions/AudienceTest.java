package cm.lightway.identity.sessions;

import static org.assertj.core.api.Assertions.assertThat;

import cm.lightway.identity.sessions.domain.model.Audience;
import org.junit.jupiter.api.Test;

class AudienceTest {

    @Test
    void mobile_app_is_for_drivers_only() {
        assertThat(Audience.MOBILE.isAllowedFor("DRIVER")).isTrue();
        assertThat(Audience.MOBILE.isAllowedFor("ADMIN")).isFalse();
    }

    @Test
    void admin_console_is_for_admins_only() {
        assertThat(Audience.ADMIN.isAllowedFor("ADMIN")).isTrue();
        assertThat(Audience.ADMIN.isAllowedFor("DRIVER")).isFalse();
    }
}
