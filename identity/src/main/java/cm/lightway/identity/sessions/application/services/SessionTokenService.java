package cm.lightway.identity.sessions.application.services;

import cm.lightway.identity.sessions.application.AuthTokens;
import cm.lightway.identity.sessions.application.TokenSettings;
import cm.lightway.identity.sessions.application.ports.AccessTokenClaims;
import cm.lightway.identity.sessions.application.ports.RefreshTokenGenerator;
import cm.lightway.identity.sessions.application.ports.TokenHasher;
import cm.lightway.identity.sessions.application.ports.TokenSigner;
import cm.lightway.identity.sessions.domain.exceptions.ClientNotAllowedForRole;
import cm.lightway.identity.sessions.domain.model.Audience;
import cm.lightway.identity.sessions.domain.model.RefreshToken;
import cm.lightway.identity.sessions.domain.model.Session;
import cm.lightway.identity.sessions.domain.repositories.SessionRepository;
import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.springframework.stereotype.Service;

/** Shared by every way of logging in (phone now, e-mail and Google later) and by the refresh. */
@Service
public class SessionTokenService {

    private final SessionRepository sessions;
    private final RefreshTokenGenerator generator;
    private final TokenHasher hasher;
    private final TokenSigner signer;
    private final TokenSettings settings;
    private final Clock clock;

    public SessionTokenService(SessionRepository sessions, RefreshTokenGenerator generator, TokenHasher hasher,
                               TokenSigner signer, TokenSettings settings, Clock clock) {
        this.sessions = sessions;
        this.generator = generator;
        this.hasher = hasher;
        this.signer = signer;
        this.settings = settings;
        this.clock = clock;
    }

    /** Opens a new session and returns its first pair of tokens. */
    public AuthTokens openSession(UUID userId, String role, Audience audience, String deviceName, boolean newUser) {
        if (!audience.isAllowedFor(role)) {
            throw new ClientNotAllowedForRole();
        }
        Instant now = clock.instant();
        String secret = generator.newSecret();
        Session saved = sessions.save(
                Session.open(userId, audience, deviceName, hasher.hash(secret), now, settings.refreshTokenTtl()));
        return issueTokens(saved, role, secret, newUser);
    }

    /** Builds the response for an already saved session. refreshSecret is the clear secret of its current token. */
    public AuthTokens issueTokens(Session session, String role, String refreshSecret, boolean newUser) {
        Instant now = clock.instant();
        Instant accessExpiry = now.plus(settings.accessTokenTtl());
        String accessToken = signer.sign(new AccessTokenClaims(
                session.userId(), role, session.id(), session.audience(), now, accessExpiry));
        String refreshToken = new RefreshToken(session.id(), refreshSecret).serialize();
        return new AuthTokens(accessToken, settings.accessTokenTtl().toSeconds(), refreshToken,
                settings.refreshTokenTtl().toSeconds(), session.userId(), role, newUser);
    }
}
