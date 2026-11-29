package com.tutore.identity.sessions.domain.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class AuthSession {

    private final UUID id;
    private final UUID identityId;
    private String currentRefreshTokenHash;
    private SessionStatus status;
    private final Instant createdAt;
    private Instant expiresAt;
    private Instant updatedAt;

    private AuthSession(
            UUID id,
            UUID identityId,
            String currentRefreshTokenHash,
            SessionStatus status,
            Instant createdAt,
            Instant expiresAt,
            Instant updatedAt
    ) {
        this.id = Objects.requireNonNull(id);
        this.identityId = Objects.requireNonNull(identityId);
        this.currentRefreshTokenHash = Objects.requireNonNull(currentRefreshTokenHash);
        this.status = Objects.requireNonNull(status);
        this.createdAt = Objects.requireNonNull(createdAt);
        this.expiresAt = Objects.requireNonNull(expiresAt);
        this.updatedAt = Objects.requireNonNull(updatedAt);
    }

    public static AuthSession open(
            UUID identityId,
            String refreshTokenHash,
            Instant now,
            Instant expiresAt
    ) {
        Objects.requireNonNull(refreshTokenHash);
        Objects.requireNonNull(now);
        Objects.requireNonNull(expiresAt);
        return new AuthSession(
                UUID.randomUUID(),
                identityId,
                refreshTokenHash,
                SessionStatus.ACTIVE,
                now,
                expiresAt,
                now
        );
    }

    public static AuthSession restore(
            UUID id,
            UUID identityId,
            String currentRefreshTokenHash,
            SessionStatus status,
            Instant createdAt,
            Instant expiresAt,
            Instant updatedAt
    ) {
        return new AuthSession(id, identityId, currentRefreshTokenHash, status, createdAt, expiresAt, updatedAt);
    }

    public void rotateRefreshToken(String newRefreshTokenHash, Instant now, Instant newExpiresAt) {
        this.currentRefreshTokenHash = Objects.requireNonNull(newRefreshTokenHash);
        this.updatedAt = Objects.requireNonNull(now);
        this.expiresAt = Objects.requireNonNull(newExpiresAt);
    }

    public void revoke(Instant now) {
        this.status = SessionStatus.REVOKED;
        this.updatedAt = Objects.requireNonNull(now);
    }

    public boolean isActive(Instant now) {
        return status == SessionStatus.ACTIVE && now.isBefore(expiresAt);
    }

    public UUID getId() {
        return id;
    }

    public UUID getIdentityId() {
        return identityId;
    }

    public String getCurrentRefreshTokenHash() {
        return currentRefreshTokenHash;
    }

    public SessionStatus getStatus() {
        return status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}