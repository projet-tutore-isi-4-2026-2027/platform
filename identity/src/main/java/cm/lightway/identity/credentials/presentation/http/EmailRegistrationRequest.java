package cm.lightway.identity.credentials.presentation.http;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmailRegistrationRequest(
        @Schema(example = "jean.dupont@gmail.com")
        @NotBlank @Email @Size(max = 254, message = "must be at most 254 characters")
        String email,

        @Schema(example = "MotDePasse2026", description = "8 to 72 bytes.")
        @NotBlank @Size(min = 8, max = 72, message = "must be between 8 and 72 characters")
        String password,

        @Schema(example = "fr", description = "Language of the e-mail. Defaults to fr.")
        @Pattern(regexp = "^(fr|en)$", message = "must be 'fr' or 'en'")
        String locale) {}
