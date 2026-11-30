package cm.lightway.identity.sessions.presentation.http;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record EmailVerificationRequest(
        @NotBlank @Email @Size(max = 254, message = "must be at most 254 characters") String email,
        @Schema(example = "123456") @NotBlank @Pattern(regexp = "^\\d{4,8}$", message = "must be a numeric code") String code,
        @Size(max = 100, message = "must be at most 100 characters") String deviceName) {}
