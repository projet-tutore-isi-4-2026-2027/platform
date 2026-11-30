package cm.lightway.identity.sessions.infrastructure.persistence;

import cm.lightway.identity.sessions.domain.model.Audience;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "sessions", schema = "identity_sessions")
class SessionEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    UUID id;

    /** Plain id, no relation: the identity lives in another schema (7.1). */
    @Column(name = "user_id")
    UUID userId;

    @Enumerated(EnumType.STRING)
    Audience audience;

    @Column(name = "device_name")
    String deviceName;

    @Column(name = "refresh_token_hash")
    String refreshTokenHash;

    @Column(name = "previous_refresh_token_hash")
    String previousRefreshTokenHash;

    @Column(name = "opened_at")
    Instant openedAt;

    @Column(name = "last_rotated_at")
    Instant lastRotatedAt;

    @Column(name = "expires_at")
    Instant expiresAt;

    @Column(name = "revoked_at")
    Instant revokedAt;

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    Instant updatedAt;

    @Version
    Long version;
}
