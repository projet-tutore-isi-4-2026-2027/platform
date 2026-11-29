package com.tutore.identity.sessions.application.usecases;

import com.tutore.identity.credentials.domain.exceptions.InvalidCredentials;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import com.tutore.identity.sessions.domain.exceptions.InvalidRefreshToken;
import com.tutore.identity.sessions.domain.exceptions.SessionRevoked;
import com.tutore.identity.sessions.domain.model.AuthSession;
import com.tutore.identity.sessions.domain.model.TokenPair;
import com.tutore.identity.sessions.domain.ports.SessionRepository;
import com.tutore.identity.sessions.domain.ports.TokenIssuer;
import java.time.Instant;
import java.util.Objects;

public class RotateRefreshTokenUseCase {

    private final SessionRepository sessionRepository;
    private final IdentityRepository identityRepository;
    private final TokenIssuer tokenIssuer;

    public RotateRefreshTokenUseCase(
            SessionRepository sessionRepository,
            IdentityRepository identityRepository,
            TokenIssuer tokenIssuer
    ) {
        this.sessionRepository = Objects.requireNonNull(sessionRepository);
        this.identityRepository = Objects.requireNonNull(identityRepository);
        this.tokenIssuer = Objects.requireNonNull(tokenIssuer);
    }

    public TokenPair execute(String rawRefreshToken, Instant now) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new InvalidRefreshToken("Refresh token is required.");
        }
        Objects.requireNonNull(now);

        String presentedHash = tokenIssuer.hashRefreshToken(rawRefreshToken.trim());
        AuthSession session = sessionRepository.findByRefreshTokenHash(presentedHash)
                .orElseThrow(() -> new InvalidRefreshToken("Refresh token is invalid."));

        if (!session.isActive(now)) {
            throw new SessionRevoked("Session is revoked or expired.");
        }

        Identity identity = identityRepository.findById(session.getIdentityId())
                .orElseThrow(() -> new InvalidCredentials("Identity not found."));
        identity.ensureActive();

        TokenIssuer.IssuedRefreshToken nextRefresh = tokenIssuer.issueRefreshToken(now);
        session.rotateRefreshToken(nextRefresh.tokenHash(), now, nextRefresh.expiresAt());
        sessionRepository.save(session);

        TokenIssuer.IssuedAccessToken nextAccess = tokenIssuer.issueAccessToken(
                identity.getId(),
                session.getId(),
                identity.getEmail(),
                identity.getRole(),
                now
        );

        return new TokenPair(
                session.getId(),
                nextAccess.token(),
                nextAccess.expiresAt(),
                nextRefresh.rawToken(),
                nextRefresh.expiresAt()
        );
    }
}