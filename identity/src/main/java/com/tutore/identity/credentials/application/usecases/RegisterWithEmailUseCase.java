package com.tutore.identity.credentials.application.usecases;

import com.tutore.identity.credentials.domain.exceptions.EmailAlreadyUsed;
import com.tutore.identity.credentials.domain.model.EmailAddress;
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

public class RegisterWithEmailUseCase {

    private final IdentityRepository identityRepository;
    private final PasswordHasher passwordHasher;
    private final VerificationTokenStore tokenStore;
    private final ClockPort clockPort;
    private final long verificationTokenTtlSeconds;

    public RegisterWithEmailUseCase(
            IdentityRepository identityRepository,
            PasswordHasher passwordHasher,
            VerificationTokenStore tokenStore,
            ClockPort clockPort,
            long verificationTokenTtlSeconds
    ) {
        this.identityRepository = Objects.requireNonNull(identityRepository);
        this.passwordHasher = Objects.requireNonNull(passwordHasher);
        this.tokenStore = Objects.requireNonNull(tokenStore);
        this.clockPort = Objects.requireNonNull(clockPort);
        this.verificationTokenTtlSeconds = verificationTokenTtlSeconds;
    }

    public record Result(UUID identityId, String email, boolean emailVerified, String verificationToken) {
    }

    public Result execute(String rawEmail, String rawPassword) {
        EmailAddress email = new EmailAddress(rawEmail);
        String validatedPassword = PasswordRules.validateRawPassword(rawPassword);

        if (identityRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsed("An account with this email already exists.");
        }

        Instant now = clockPort.now();
        PasswordHash passwordHash = passwordHasher.hash(validatedPassword);
        Identity identity = Identity.registerWithEmail(email, passwordHash, now);
        Identity saved = identityRepository.save(identity);

        String token = tokenStore.createToken(
                saved.getId(),
                VerificationTokenStore.TokenPurpose.EMAIL_VERIFICATION,
                now.plusSeconds(verificationTokenTtlSeconds)
        );

        return new Result(saved.getId(), saved.getEmail().value(), saved.isEmailVerified(), token);
    }
}