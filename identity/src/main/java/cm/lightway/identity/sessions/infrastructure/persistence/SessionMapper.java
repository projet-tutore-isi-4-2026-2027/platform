package cm.lightway.identity.sessions.infrastructure.persistence;

import cm.lightway.identity.sessions.domain.model.Session;

final class SessionMapper {

    private SessionMapper() {}

    static Session toDomain(SessionEntity e) {
        return Session.reconstitute(e.id, e.userId, e.audience, e.deviceName, e.refreshTokenHash,
                e.previousRefreshTokenHash, e.openedAt, e.lastRotatedAt, e.expiresAt, e.revokedAt, e.version);
    }

    static SessionEntity toEntity(Session s) {
        SessionEntity e = new SessionEntity();
        e.id = s.id();
        e.userId = s.userId();
        e.audience = s.audience();
        e.deviceName = s.deviceName();
        e.refreshTokenHash = s.refreshTokenHash();
        e.previousRefreshTokenHash = s.previousRefreshTokenHash();
        e.openedAt = s.openedAt();
        e.lastRotatedAt = s.lastRotatedAt();
        e.expiresAt = s.expiresAt();
        e.revokedAt = s.revokedAt();
        e.version = s.version();
        return e;
    }
}
