package com.tutore.identity.sessions.application.usecases;

import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.sessions.domain.model.AuthSession;
import com.tutore.identity.sessions.domain.model.TokenPair;
import com.tutore.identity.sessions.domain.ports.SessionRepository;
import com.tutore.identity.sessions.domain.ports.TokenIssuer;
import java.time.Instant;
import java.util.Objects;

public class OpenSessionUseCase {

    private final SessionRepository sessionRepository;
    private final TokenIssuer tokenIssuer;

    public OpenSessionUseCase(SessionRepository sessionRepository, TokenIssuer tokenIssuer) {
        this.sessionRepository = Objects.requireNonNull(sessionRepository);
        this.tokenIssuer = Objects.requireNonNull(tokenIssuer);
    }

    public TokenPair execute(Identity identity, Instant now) {
        Objects.requireNonNull(identity);
        Objects.requireNonNull(now);
        identity.ensureActive();

        TokenIssuer.IssuedRefreshToken refresh = tokenIssuer.issueRefreshToken(now);
        AuthSession session = AuthSession.open(
                identity.getId(),
                refresh.tokenHash(),
                now,
                refresh.expiresAt()
        );
        AuthSession saved = sessionRepository.save(session);

        TokenIssuer.IssuedAccessToken access = tokenIssuer.issueAccessToken(
                identity.getId(),
                saved.getId(),
                identity.getEmail(),
                identity.getRole(),
                now
        );

        return new TokenPair(
                saved.getId(),
                access.token(),
                access.expiresAt(),
                refresh.rawToken(),
                refresh.expiresAt()
        );
    }
}