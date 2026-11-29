package com.tutore.identity.sessions.domain.ports;

import com.tutore.identity.sessions.domain.model.AuthSession;
import java.util.Optional;
import java.util.UUID;

public interface SessionRepository {

    AuthSession save(AuthSession session);

    Optional<AuthSession> findById(UUID sessionId);

    Optional<AuthSession> findByRefreshTokenHash(String refreshTokenHash);
}