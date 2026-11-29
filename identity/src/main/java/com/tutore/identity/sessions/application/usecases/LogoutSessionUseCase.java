package com.tutore.identity.sessions.application.usecases;

import com.tutore.identity.sessions.domain.exceptions.InvalidRefreshToken;
import com.tutore.identity.sessions.domain.model.AuthSession;
import com.tutore.identity.sessions.domain.ports.SessionRepository;
import java.time.Instant;
import java.util.Objects;

public class LogoutSessionUseCase {

    private final SessionRepository sessionRepository;

    public LogoutSessionUseCase(SessionRepository sessionRepository) {
        this.sessionRepository = Objects.requireNonNull(sessionRepository);
    }

    public void execute(String rawRefreshToken, Instant now) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new InvalidRefreshToken("Refresh token is required.");
        }
        Objects.requireNonNull(now);

        sessionRepository.findByRefreshTokenHash(rawRefreshToken.trim())
                .ifPresent(session -> {
                    session.revoke(now);
                    sessionRepository.save(session);
                });
    }
}