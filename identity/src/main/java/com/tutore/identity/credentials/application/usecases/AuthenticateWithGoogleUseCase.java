package com.tutore.identity.credentials.application.usecases;

import com.tutore.identity.credentials.domain.exceptions.InvalidCredentials;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.ports.ClockPort;
import com.tutore.identity.credentials.domain.ports.GoogleTokenVerifier;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import java.time.Instant;
import java.util.Objects;

public class AuthenticateWithGoogleUseCase {

    private final GoogleTokenVerifier googleTokenVerifier;
    private final IdentityRepository identityRepository;
    private final ClockPort clockPort;

    public AuthenticateWithGoogleUseCase(
            GoogleTokenVerifier googleTokenVerifier,
            IdentityRepository identityRepository,
            ClockPort clockPort
    ) {
        this.googleTokenVerifier = Objects.requireNonNull(googleTokenVerifier);
        this.identityRepository = Objects.requireNonNull(identityRepository);
        this.clockPort = Objects.requireNonNull(clockPort);
    }

    public Identity execute(String googleIdToken) {
        if (googleIdToken == null || googleIdToken.isBlank()) {
            throw new InvalidCredentials("Google token is required.");
        }

        GoogleTokenVerifier.GoogleUserInfo info = googleTokenVerifier.verify(googleIdToken.trim());
        if (!info.emailVerified()) {
            throw new InvalidCredentials("Google account email is not verified.");
        }

        Instant now = clockPort.now();

        return identityRepository.findByEmail(info.email())
                .map(existing -> {
                    existing.ensureActive();
                    existing.linkGoogleCredential(info.subject(), now);
                    return identityRepository.save(existing);
                })
                .orElseGet(() -> {
                    Identity created = Identity.registerWithGoogle(info.email(), info.subject(), now);
                    return identityRepository.save(created);
                });
    }
}