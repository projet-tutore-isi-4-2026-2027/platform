package cm.lightway.identity.credentials;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import cm.lightway.identity.credentials.domain.exceptions.InvalidPhoneNumber;
import cm.lightway.identity.credentials.domain.model.PhoneNumber;
import org.junit.jupiter.api.Test;

class PhoneNumberTest {

    @Test
    void should_normalise_spaces_and_dashes() {
        assertThat(PhoneNumber.of("+237 612-345-678").value()).isEqualTo("+237612345678");
    }

    @Test
    void should_reject_number_without_country_code() {
        assertThatThrownBy(() -> PhoneNumber.of("612345678")).isInstanceOf(InvalidPhoneNumber.class);
    }

    @Test
    void should_mask_number_for_logs() {
        assertThat(PhoneNumber.of("+237612345678").masked()).isEqualTo("+237*******78");
    }
}
