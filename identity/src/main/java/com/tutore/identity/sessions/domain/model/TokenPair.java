package com.tutore.identity.sessions.domain.model;

import java.time.Instant;
import java.util.UUID;

public record TokenPair(
        UUID sessionId,
        String accessToken,
        Instant accessTokenExpiresAt,
        String refreshToken,
        Instant refreshTokenExpiresAt
) {
}