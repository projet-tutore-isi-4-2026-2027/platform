package cm.lightway.identity.sessions.presentation.http;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RefreshRequest(@NotBlank @Size(max = 200, message = "is too long") String refreshToken) {}
