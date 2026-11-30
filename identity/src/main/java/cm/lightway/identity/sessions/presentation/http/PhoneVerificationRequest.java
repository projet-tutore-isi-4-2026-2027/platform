package cm.lightway.identity.sessions.presentation.http;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record PhoneVerificationRequest(
        @Schema(example = "+237612345678")
        @NotBlank @Pattern(regexp = "^\\+[1-9][\\d\\s-]{7,18}$", message = "must be a valid E.164 phone number")
        String phoneNumber,

        @Schema(example = "123456")
        @NotBlank @Pattern(regexp = "^\\d{4,8}$", message = "must be a numeric code")
        String code,

        @Schema(example = "Tecno Spark 10", description = "Optional label of the device, shown in a future session list.")
        @Size(max = 100, message = "must be at most 100 characters")
        String deviceName) {}
