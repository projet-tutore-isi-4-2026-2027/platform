package com.tutore.identity.shared.infrastructure;

import com.tutore.identity.credentials.application.usecases.AuthenticateWithEmailUseCase;
import com.tutore.identity.credentials.application.usecases.AuthenticateWithGoogleUseCase;
import com.tutore.identity.credentials.application.usecases.RegisterWithEmailUseCase;
import com.tutore.identity.credentials.application.usecases.RequestPasswordResetUseCase;
import com.tutore.identity.credentials.application.usecases.ResetPasswordUseCase;
import com.tutore.identity.credentials.application.usecases.VerifyEmailUseCase;
import com.tutore.identity.credentials.domain.ports.ClockPort;
import com.tutore.identity.credentials.domain.ports.GoogleTokenVerifier;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import com.tutore.identity.credentials.domain.ports.PasswordHasher;
import com.tutore.identity.credentials.domain.ports.VerificationTokenStore;
import com.tutore.identity.sessions.application.usecases.LogoutSessionUseCase;
import com.tutore.identity.sessions.application.usecases.OpenSessionUseCase;
import com.tutore.identity.sessions.application.usecases.RotateRefreshTokenUseCase;
import com.tutore.identity.sessions.domain.ports.SessionRepository;
import com.tutore.identity.sessions.domain.ports.TokenIssuer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class UseCaseConfig {

    @Bean
    public RegisterWithEmailUseCase registerWithEmailUseCase(
            IdentityRepository identityRepository,
            PasswordHasher passwordHasher,
            VerificationTokenStore tokenStore,
            ClockPort clockPort,
            @Value("${app.security.email-verification.token-ttl-seconds:86400}") long ttlSeconds
    ) {
        return new RegisterWithEmailUseCase(identityRepository, passwordHasher, tokenStore, clockPort, ttlSeconds);
    }

    @Bean
    public VerifyEmailUseCase verifyEmailUseCase(
            IdentityRepository identityRepository,
            VerificationTokenStore tokenStore,
            ClockPort clockPort
    ) {
        return new VerifyEmailUseCase(identityRepository, tokenStore, clockPort);
    }

    @Bean
    public AuthenticateWithEmailUseCase authenticateWithEmailUseCase(
            IdentityRepository identityRepository,
            PasswordHasher passwordHasher,
            @Value("${app.security.email-verification.require-verified-on-login:true}") boolean requireVerified
    ) {
        return new AuthenticateWithEmailUseCase(identityRepository, passwordHasher, requireVerified);
    }

    @Bean
    public AuthenticateWithGoogleUseCase authenticateWithGoogleUseCase(
            GoogleTokenVerifier googleTokenVerifier,
            IdentityRepository identityRepository,
            ClockPort clockPort
    ) {
        return new AuthenticateWithGoogleUseCase(googleTokenVerifier, identityRepository, clockPort);
    }

    @Bean
    public RequestPasswordResetUseCase requestPasswordResetUseCase(
            IdentityRepository identityRepository,
            VerificationTokenStore tokenStore,
            ClockPort clockPort,
            @Value("${app.security.password-reset.token-ttl-seconds:1800}") long ttlSeconds
    ) {
        return new RequestPasswordResetUseCase(identityRepository, tokenStore, clockPort, ttlSeconds);
    }

    @Bean
    public ResetPasswordUseCase resetPasswordUseCase(
            IdentityRepository identityRepository,
            VerificationTokenStore tokenStore,
            PasswordHasher passwordHasher,
            ClockPort clockPort
    ) {
        return new ResetPasswordUseCase(identityRepository, tokenStore, passwordHasher, clockPort);
    }

    @Bean
    public OpenSessionUseCase openSessionUseCase(
            SessionRepository sessionRepository,
            TokenIssuer tokenIssuer
    ) {
        return new OpenSessionUseCase(sessionRepository, tokenIssuer);
    }

    @Bean
    public RotateRefreshTokenUseCase rotateRefreshTokenUseCase(
            SessionRepository sessionRepository,
            IdentityRepository identityRepository,
            TokenIssuer tokenIssuer
    ) {
        return new RotateRefreshTokenUseCase(sessionRepository, identityRepository, tokenIssuer);
    }

    @Bean
    public LogoutSessionUseCase logoutSessionUseCase(
            SessionRepository sessionRepository
    ) {
        return new LogoutSessionUseCase(sessionRepository);
    }
}