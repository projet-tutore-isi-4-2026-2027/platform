package cm.lightway.identity.sessions.presentation.http;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record EmailLoginRequest(
        @NotBlank @Email @Size(max = 254, message = "must be at most 254 characters") String email,
        @NotBlank @Size(max = 72, message = "is too long") String password,
        @Size(max = 100, message = "must be at most 100 characters") String deviceName) {}
