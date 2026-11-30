package cm.lightway.identity.sessions.domain.model;

import cm.lightway.identity.sessions.domain.exceptions.SessionAccessDenied;
import cm.lightway.identity.shared.domain.SecureCompare;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Aggregate root: one login on one device. The refresh token is single-use: every refresh
 * replaces it. The previous hash is kept to detect a replayed (stolen) token, which revokes the session.
 */
public final class Session {

    private final UUID id;
    private final UUID userId;
    private final Audience audience;
    private final String deviceName;
    private String refreshTokenHash;
    private String previousRefreshTokenHash;
    private final Instant openedAt;
    private Instant lastRotatedAt;
    private Instant expiresAt;
    private Instant revokedAt;
    private final Long version;

    private Session(UUID id, UUID userId, Audience audience, String deviceName, String refreshTokenHash,
                    String previousRefreshTokenHash, Instant openedAt, Instant lastRotatedAt, Instant expiresAt,
                    Instant revokedAt, Long version) {
        this.id = id;
        this.userId = userId;
        this.audience = audience;
        this.deviceName = deviceName;
        this.refreshTokenHash = refreshTokenHash;
        this.previousRefreshTokenHash = previousRefreshTokenHash;
        this.openedAt = openedAt;
        this.lastRotatedAt = lastRotatedAt;
        this.expiresAt = expiresAt;
        this.revokedAt = revokedAt;
        this.version = version;
    }

    public static Session open(UUID userId, Audience audience, String deviceName, String refreshTokenHash,
                               Instant now, Duration refreshTtl) {
        return new Session(null, userId, audience, deviceName, refreshTokenHash, null, now, null,
                now.plus(refreshTtl), null, null);
    }

    public static Session reconstitute(UUID id, UUID userId, Audience audience, String deviceName,
                                       String refreshTokenHash, String previousRefreshTokenHash, Instant openedAt,
                                       Instant lastRotatedAt, Instant expiresAt, Instant revokedAt, Long version) {
        return new Session(id, userId, audience, deviceName, refreshTokenHash, previousRefreshTokenHash, openedAt,
                lastRotatedAt, expiresAt, revokedAt, version);
    }

    /** Never throws: the caller saves the session (a revocation must survive) and then maps the outcome to an error. */
    public RotationOutcome rotate(String presentedHash, String newHash, Instant now, Duration refreshTtl) {
        if (revokedAt != null) {
            return RotationOutcome.REVOKED;
        }
        if (!now.isBefore(expiresAt)) {
            return RotationOutcome.EXPIRED;
        }
        if (SecureCompare.equal(refreshTokenHash, presentedHash)) {
            previousRefreshTokenHash = refreshTokenHash;
            refreshTokenHash = newHash;
            lastRotatedAt = now;
            expiresAt = now.plus(refreshTtl); // sliding expiration: 60 days renewed at each use
            return RotationOutcome.ROTATED;
        }
        if (previousRefreshTokenHash != null && SecureCompare.equal(previousRefreshTokenHash, presentedHash)) {
            revoke(now);
            return RotationOutcome.REUSE_DETECTED;
        }
        return RotationOutcome.INVALID;
    }

    /** Idempotent. */
    public void revoke(Instant now) {
        if (revokedAt == null) {
            revokedAt = now;
        }
    }

    public void assertOwnedBy(UUID candidateUserId) {
        if (!userId.equals(candidateUserId)) {
            throw new SessionAccessDenied();
        }
    }

    public UUID id() { return id; }
    public UUID userId() { return userId; }
    public Audience audience() { return audience; }
    public String deviceName() { return deviceName; }
    public String refreshTokenHash() { return refreshTokenHash; }
    public String previousRefreshTokenHash() { return previousRefreshTokenHash; }
    public Instant openedAt() { return openedAt; }
    public Instant lastRotatedAt() { return lastRotatedAt; }
    public Instant expiresAt() { return expiresAt; }
    public Instant revokedAt() { return revokedAt; }
    public Long version() { return version; }
}
