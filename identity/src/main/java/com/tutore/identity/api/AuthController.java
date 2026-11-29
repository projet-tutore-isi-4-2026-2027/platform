package com.tutore.identity.api;

import com.tutore.identity.api.dto.AuthDtos.ForgotPasswordRequest;
import com.tutore.identity.api.dto.AuthDtos.LoginEmailRequest;
import com.tutore.identity.api.dto.AuthDtos.LoginGoogleRequest;
import com.tutore.identity.api.dto.AuthDtos.LogoutRequest;
import com.tutore.identity.api.dto.AuthDtos.RefreshTokenRequest;
import com.tutore.identity.api.dto.AuthDtos.RegisterRequest;
import com.tutore.identity.api.dto.AuthDtos.RegisterResponse;
import com.tutore.identity.api.dto.AuthDtos.ResetPasswordRequest;
import com.tutore.identity.api.dto.AuthDtos.TokenResponse;
import com.tutore.identity.api.dto.AuthDtos.VerifyEmailRequest;
import com.tutore.identity.credentials.application.usecases.AuthenticateWithEmailUseCase;
import com.tutore.identity.credentials.application.usecases.AuthenticateWithGoogleUseCase;
import com.tutore.identity.credentials.application.usecases.RegisterWithEmailUseCase;
import com.tutore.identity.credentials.application.usecases.RequestPasswordResetUseCase;
import com.tutore.identity.credentials.application.usecases.ResetPasswordUseCase;
import com.tutore.identity.credentials.application.usecases.VerifyEmailUseCase;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.ports.ClockPort;
import com.tutore.identity.sessions.application.usecases.LogoutSessionUseCase;
import com.tutore.identity.sessions.application.usecases.OpenSessionUseCase;
import com.tutore.identity.sessions.application.usecases.RotateRefreshTokenUseCase;
import com.tutore.identity.sessions.domain.model.TokenPair;
import jakarta.validation.Valid;
import java.util.Map;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final RegisterWithEmailUseCase registerWithEmailUseCase;
    private final VerifyEmailUseCase verifyEmailUseCase;
    private final AuthenticateWithEmailUseCase authenticateWithEmailUseCase;
    private final AuthenticateWithGoogleUseCase authenticateWithGoogleUseCase;
    private final RequestPasswordResetUseCase requestPasswordResetUseCase;
    private final ResetPasswordUseCase resetPasswordUseCase;
    private final OpenSessionUseCase openSessionUseCase;
    private final RotateRefreshTokenUseCase rotateRefreshTokenUseCase;
    private final LogoutSessionUseCase logoutSessionUseCase;
    private final ClockPort clockPort;

    public AuthController(
            RegisterWithEmailUseCase registerWithEmailUseCase,
            VerifyEmailUseCase verifyEmailUseCase,
            AuthenticateWithEmailUseCase authenticateWithEmailUseCase,
            AuthenticateWithGoogleUseCase authenticateWithGoogleUseCase,
            RequestPasswordResetUseCase requestPasswordResetUseCase,
            ResetPasswordUseCase resetPasswordUseCase,
            OpenSessionUseCase openSessionUseCase,
            RotateRefreshTokenUseCase rotateRefreshTokenUseCase,
            LogoutSessionUseCase logoutSessionUseCase,
            ClockPort clockPort
    ) {
        this.registerWithEmailUseCase = Objects.requireNonNull(registerWithEmailUseCase);
        this.verifyEmailUseCase = Objects.requireNonNull(verifyEmailUseCase);
        this.authenticateWithEmailUseCase = Objects.requireNonNull(authenticateWithEmailUseCase);
        this.authenticateWithGoogleUseCase = Objects.requireNonNull(authenticateWithGoogleUseCase);
        this.requestPasswordResetUseCase = Objects.requireNonNull(requestPasswordResetUseCase);
        this.resetPasswordUseCase = Objects.requireNonNull(resetPasswordUseCase);
        this.openSessionUseCase = Objects.requireNonNull(openSessionUseCase);
        this.rotateRefreshTokenUseCase = Objects.requireNonNull(rotateRefreshTokenUseCase);
        this.logoutSessionUseCase = Objects.requireNonNull(logoutSessionUseCase);
        this.clockPort = Objects.requireNonNull(clockPort);
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterResponse> register(@Valid @RequestBody RegisterRequest request) {
        RegisterWithEmailUseCase.Result result = registerWithEmailUseCase.execute(
                request.email(),
                request.password()
        );
        return ResponseEntity.status(HttpStatus.CREATED).body(new RegisterResponse(
                result.identityId(),
                result.email(),
                result.emailVerified(),
                result.verificationToken()
        ));
    }

    @PostMapping("/verify-email")
    public ResponseEntity verifyEmail(@Valid @RequestBody VerifyEmailRequest request) {
        verifyEmailUseCase.execute(request.token());
        return ResponseEntity.ok(Map.of("status", "EMAIL_VERIFIED"));
    }

    @PostMapping("/login")
    public ResponseEntity<TokenResponse> loginWithEmail(@Valid @RequestBody LoginEmailRequest request) {
        Identity identity = authenticateWithEmailUseCase.execute(request.email(), request.password());
        TokenPair pair = openSessionUseCase.execute(identity, clockPort.now());
        return ResponseEntity.ok(toTokenResponse(pair));
    }

    @PostMapping("/google")
    public ResponseEntity<TokenResponse> loginWithGoogle(@Valid @RequestBody LoginGoogleRequest request) {
        Identity identity = authenticateWithGoogleUseCase.execute(request.idToken());
        TokenPair pair = openSessionUseCase.execute(identity, clockPort.now());
        return ResponseEntity.ok(toTokenResponse(pair));
    }

    @PostMapping("/refresh")
    public ResponseEntity<TokenResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        TokenPair rotated = rotateRefreshTokenUseCase.execute(request.refreshToken(), clockPort.now());
        return ResponseEntity.ok(toTokenResponse(rotated));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@Valid @RequestBody LogoutRequest request) {
        logoutSessionUseCase.execute(request.refreshToken(), clockPort.now());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/forgot-password")
    public ResponseEntity forgotPassword(@Valid @RequestBody ForgotPasswordRequest request) {
        String token = requestPasswordResetUseCase.execute(request.email()).orElse(null);
        return ResponseEntity.ok(Map.of(
                "status", "RESET_REQUESTED",
                "resetToken", token != null ? token : ""
        ));
    }

    @PostMapping("/reset-password")
    public ResponseEntity resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        resetPasswordUseCase.execute(request.token(), request.newPassword());
        return ResponseEntity.ok(Map.of("status", "PASSWORD_UPDATED"));
    }

    private TokenResponse toTokenResponse(TokenPair pair) {
        return new TokenResponse(
                pair.sessionId(),
                "Bearer",
                pair.accessToken(),
                pair.accessTokenExpiresAt(),
                pair.refreshToken(),
                pair.refreshTokenExpiresAt()
        );
    }
}