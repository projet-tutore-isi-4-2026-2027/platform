package cm.lightway.auth.sessions.application.commands;

import cm.lightway.auth.credentials.api.CredentialsFacade;
import cm.lightway.auth.credentials.api.VerifiedIdentity;
import cm.lightway.auth.sessions.application.AuthTokens;
import cm.lightway.auth.sessions.application.TokenSettings;
import cm.lightway.auth.sessions.application.ports.RefreshTokenGenerator;
import cm.lightway.auth.sessions.application.ports.TokenHasher;
import cm.lightway.auth.sessions.application.services.SessionTokenService;
import cm.lightway.auth.sessions.domain.exceptions.InvalidRefreshToken;
import cm.lightway.auth.sessions.domain.exceptions.RefreshTokenReused;
import cm.lightway.auth.sessions.domain.exceptions.SessionExpired;
import cm.lightway.auth.sessions.domain.exceptions.SessionRevoked;
import cm.lightway.auth.sessions.domain.model.RefreshToken;
import cm.lightway.auth.sessions.domain.model.RotationOutcome;
import cm.lightway.auth.sessions.domain.model.Session;
import cm.lightway.auth.sessions.domain.repositories.SessionRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Refresh token rotation: each token works once; replaying an old one revokes the whole session. */
@Service
public class RefreshTokensHandler {

    private final SessionRepository sessions;
    private final CredentialsFacade credentials;
    private final RefreshTokenGenerator generator;
    private final TokenHasher hasher;
    private final SessionTokenService tokens;
    private final TokenSettings settings;
    private final Clock clock;

    public RefreshTokensHandler(SessionRepository sessions, CredentialsFacade credentials,
                                RefreshTokenGenerator generator, TokenHasher hasher, SessionTokenService tokens,
                                TokenSettings settings, Clock clock) {
        this.sessions = sessions;
        this.credentials = credentials;
        this.generator = generator;
        this.hasher = hasher;
        this.tokens = tokens;
        this.settings = settings;
        this.clock = clock;
    }

    /** noRollbackFor: a revocation must be committed even though we answer with an error. */
    @Transactional(noRollbackFor = {RefreshTokenReused.class, SessionRevoked.class})
    public AuthTokens handle(RefreshTokensCommand command) {
        RefreshToken token = RefreshToken.parse(command.refreshToken());
        Session session = sessions.findById(token.sessionId()).orElseThrow(InvalidRefreshToken::new);

        Instant now = clock.instant();
        String newSecret = generator.newSecret();
        RotationOutcome outcome = session.rotate(
                hasher.hash(token.secret()), hasher.hash(newSecret), now, settings.refreshTokenTtl());

        switch (outcome) {
            case REVOKED -> throw new SessionRevoked();
            case EXPIRED -> throw new SessionExpired();
            case INVALID -> throw new InvalidRefreshToken();
            case REUSE_DETECTED -> {
                sessions.save(session); // persists the revocation
                throw new RefreshTokenReused();
            }
            case ROTATED -> { }
        }

        // The role is read again at each refresh: a role change or a suspension applies within 15 minutes.
        Optional<VerifiedIdentity> identity = credentials.findAuthenticableIdentity(session.userId());
        if (identity.isEmpty()) {
            session.revoke(now);
            sessions.save(session);
            throw new SessionRevoked();
        }

        // The role is re-read: if it no longer fits the client of this session, the session ends.
        if (!session.audience().isAllowedFor(identity.get().role())) {
            session.revoke(now);
            sessions.save(session);
            throw new SessionRevoked();
        }

        Session saved = sessions.save(session);
        return tokens.issueTokens(saved, identity.get().role(), newSecret, false);
    }
}
