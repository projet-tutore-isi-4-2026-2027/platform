package com.tutore.identity.api.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.UUID;

public final class AuthDtos {

    private AuthDtos() {
    }

    public record RegisterRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record RegisterResponse(
            UUID identityId,
            String email,
            boolean emailVerified,
            String verificationToken
    ) {
    }

    public record VerifyEmailRequest(
            @NotBlank String token
    ) {
    }

    public record LoginEmailRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {
    }

    public record LoginGoogleRequest(
            @NotBlank String idToken
    ) {
    }

    public record RefreshTokenRequest(
            @NotBlank String refreshToken
    ) {
    }

    public record LogoutRequest(
            @NotBlank String refreshToken
    ) {
    }

    public record ForgotPasswordRequest(
            @NotBlank @Email String email
    ) {
    }

    public record ResetPasswordRequest(
            @NotBlank String token,
            @NotBlank String newPassword
    ) {
    }

    public record TokenResponse(
            UUID sessionId,
            String tokenType,
            String accessToken,
            Instant accessTokenExpiresAt,
            String refreshToken,
            Instant refreshTokenExpiresAt
    ) {
    }
}