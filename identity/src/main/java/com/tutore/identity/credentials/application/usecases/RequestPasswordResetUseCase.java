package com.tutore.identity.credentials.application.usecases;

import com.tutore.identity.credentials.domain.model.CredentialType;
import com.tutore.identity.credentials.domain.model.EmailAddress;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.ports.ClockPort;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import com.tutore.identity.credentials.domain.ports.VerificationTokenStore;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;

public class RequestPasswordResetUseCase {

    private final IdentityRepository identityRepository;
    private final VerificationTokenStore tokenStore;
    private final ClockPort clockPort;
    private final long resetTokenTtlSeconds;

    public RequestPasswordResetUseCase(
            IdentityRepository identityRepository,
            VerificationTokenStore tokenStore,
            ClockPort clockPort,
            long resetTokenTtlSeconds
    ) {
        this.identityRepository = Objects.requireNonNull(identityRepository);
        this.tokenStore = Objects.requireNonNull(tokenStore);
        this.clockPort = Objects.requireNonNull(clockPort);
        this.resetTokenTtlSeconds = resetTokenTtlSeconds;
    }

    public Optional<String> execute(String rawEmail) {
        EmailAddress email = new EmailAddress(rawEmail);
        Optional<Identity> optionalIdentity = identityRepository.findByEmail(email);
        if (optionalIdentity.isEmpty()) {
            return Optional.empty();
        }

        Identity identity = optionalIdentity.get();
        identity.ensureActive();

        if (identity.findCredential(CredentialType.EMAIL).isEmpty()) {
            return Optional.empty();
        }

        Instant now = clockPort.now();
        String token = tokenStore.createToken(
                identity.getId(),
                VerificationTokenStore.TokenPurpose.PASSWORD_RESET,
                now.plusSeconds(resetTokenTtlSeconds)
        );
        return Optional.of(token);
    }
}