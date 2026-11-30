package cm.lightway.identity.credentials.presentation.http;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmailCodeRequest(
        @NotBlank @Email @Size(max = 254, message = "must be at most 254 characters") String email,
        @Pattern(regexp = "^(fr|en)$", message = "must be 'fr' or 'en'") String locale) {}
