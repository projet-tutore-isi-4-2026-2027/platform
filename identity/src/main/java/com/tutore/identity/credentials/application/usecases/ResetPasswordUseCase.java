package com.tutore.identity.credentials.application.usecases;

import com.tutore.identity.credentials.domain.exceptions.InvalidOrExpiredToken;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.model.PasswordHash;
import com.tutore.identity.credentials.domain.model.PasswordRules;
import com.tutore.identity.credentials.domain.ports.ClockPort;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import com.tutore.identity.credentials.domain.ports.PasswordHasher;
import com.tutore.identity.credentials.domain.ports.VerificationTokenStore;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class ResetPasswordUseCase {

    private final IdentityRepository identityRepository;
    private final VerificationTokenStore tokenStore;
    private final PasswordHasher passwordHasher;
    private final ClockPort clockPort;

    public ResetPasswordUseCase(
            IdentityRepository identityRepository,
            VerificationTokenStore tokenStore,
            PasswordHasher passwordHasher,
            ClockPort clockPort
    ) {
        this.identityRepository = Objects.requireNonNull(identityRepository);
        this.tokenStore = Objects.requireNonNull(tokenStore);
        this.passwordHasher = Objects.requireNonNull(passwordHasher);
        this.clockPort = Objects.requireNonNull(clockPort);
    }

    public void execute(String rawToken, String newRawPassword) {
        if (rawToken == null || rawToken.isBlank()) {
            throw new InvalidOrExpiredToken("Reset token is required.");
        }
        String validatedPassword = PasswordRules.validateRawPassword(newRawPassword);

        Instant now = clockPort.now();
        UUID identityId = tokenStore
                .consumeToken(rawToken.trim(), VerificationTokenStore.TokenPurpose.PASSWORD_RESET, now)
                .orElseThrow(() -> new InvalidOrExpiredToken("Reset token is invalid or expired."));

        Identity identity = identityRepository.findById(identityId)
                .orElseThrow(() -> new InvalidOrExpiredToken("Identity associated with token was not found."));

        PasswordHash newHash = passwordHasher.hash(validatedPassword);
        identity.changePassword(newHash, now);
        identityRepository.save(identity);
    }
}