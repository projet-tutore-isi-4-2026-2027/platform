package com.tutore.identity.sessions.domain.ports;

import com.tutore.identity.credentials.domain.model.EmailAddress;
import com.tutore.identity.credentials.domain.model.Role;
import java.time.Instant;
import java.util.UUID;

public interface TokenIssuer {

    record IssuedRefreshToken(String rawToken, String tokenHash, Instant expiresAt) {
    }

    record IssuedAccessToken(String token, Instant expiresAt) {
    }

    IssuedAccessToken issueAccessToken(UUID identityId, UUID sessionId, EmailAddress email, Role role, Instant now);

    IssuedRefreshToken issueRefreshToken(Instant now);

    String hashRefreshToken(String rawRefreshToken);
}