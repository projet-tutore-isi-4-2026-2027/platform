package cm.lightway.identity.sessions.presentation.http;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record GoogleLoginRequest(
        @Schema(description = "Google ID token obtained by the Google Sign-In SDK in the app")
        @NotBlank @Size(max = 4096, message = "is too long") String idToken,
        @Size(max = 100, message = "must be at most 100 characters") String deviceName) {}
