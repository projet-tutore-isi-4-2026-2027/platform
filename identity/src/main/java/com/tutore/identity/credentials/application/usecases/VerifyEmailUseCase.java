package com.tutore.identity.credentials.application.usecases;

import com.tutore.identity.credentials.domain.exceptions.InvalidOrExpiredToken;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.ports.ClockPort;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import com.tutore.identity.credentials.domain.ports.VerificationTokenStore;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class VerifyEmailUseCase {

    private final IdentityRepository identityRepository;
    private final VerificationTokenStore tokenStore;
    private final ClockPort clockPort;

    public VerifyEmailUseCase(
            IdentityRepository identityRepository,
            VerificationTokenStore tokenStore,
            ClockPort clockPort
    ) {
        this.identityRepository = Objects.requireNonNull(identityRepository);
        this.tokenStore = Objects.requireNonNull(tokenStore);
        this.clockPort = Objects.requireNonNull(clockPort);
    }

    public void execute(String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new InvalidOrExpiredToken("Verification token is required.");
        }

        Instant now = clockPort.now();
        UUID identityId = tokenStore
                .consumeToken(rawToken.trim(), VerificationTokenStore.TokenPurpose.EMAIL_VERIFICATION, now)
                .orElseThrow(() -> new InvalidOrExpiredToken("Verification token is invalid or expired."));

        Identity identity = identityRepository.findById(identityId)
                .orElseThrow(() -> new InvalidOrExpiredToken("Identity associated with token was not found."));

        identity.verifyEmail(now);
        identityRepository.save(identity);
    }
}