package com.tutore.identity.credentials.domain.ports;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface VerificationTokenStore {

    enum TokenPurpose {
        EMAIL_VERIFICATION,
        PASSWORD_RESET
    }

    String createToken(UUID identityId, TokenPurpose purpose, Instant expiresAt);

    Optional<UUID> consumeToken(String rawToken, TokenPurpose purpose, Instant now);
}