package cm.lightway.identity.credentials.presentation.http;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

public record PhoneCodeRequest(
        @Schema(example = "+237612345678")
        @NotBlank @Pattern(regexp = "^\\+[1-9][\\d\\s-]{7,18}$", message = "must be a valid E.164 phone number")
        String phoneNumber,

        @Schema(example = "fr", description = "Language of the SMS. Defaults to fr.")
        @Pattern(regexp = "^(fr|en)$", message = "must be 'fr' or 'en'")
        String locale) {}
