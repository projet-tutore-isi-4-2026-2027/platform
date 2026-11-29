package com.tutore.identity.credentials.domain.model;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

public class Credential {

    private final UUID id;
    private final CredentialType type;
    private final String providerSubject;
    private PasswordHash passwordHash;
    private boolean emailVerified;
    private final Instant createdAt;
    private Instant updatedAt;

    private Credential(
            UUID id,
            CredentialType type,
            String providerSubject,
            PasswordHash passwordHash,
            boolean emailVerified,
            Instant createdAt,
            Instant updatedAt
    ) {
        this.id = Objects.requireNonNull(id);
        this.type = Objects.requireNonNull(type);
        this.providerSubject = providerSubject;
        this.passwordHash = passwordHash;
        this.emailVerified = emailVerified;
        this.createdAt = Objects.requireNonNull(createdAt);
        this.updatedAt = Objects.requireNonNull(updatedAt);
    }

    public static Credential emailCredential(EmailAddress email, PasswordHash passwordHash, Instant now) {
        Objects.requireNonNull(email);
        Objects.requireNonNull(passwordHash);
        Objects.requireNonNull(now);
        return new Credential(
                UUID.randomUUID(),
                CredentialType.EMAIL,
                email.value(),
                passwordHash,
                false,
                now,
                now
        );
    }

    public static Credential googleCredential(String googleSubject, Instant now) {
        if (googleSubject == null || googleSubject.isBlank()) {
            throw new IllegalArgumentException("Google subject must not be blank.");
        }
        Objects.requireNonNull(now);
        return new Credential(
                UUID.randomUUID(),
                CredentialType.GOOGLE,
                googleSubject.trim(),
                null,
                true,
                now,
                now
        );
    }

    public static Credential restore(
            UUID id,
            CredentialType type,
            String providerSubject,
            PasswordHash passwordHash,
            boolean emailVerified,
            Instant createdAt,
            Instant updatedAt
    ) {
        return new Credential(id, type, providerSubject, passwordHash, emailVerified, createdAt, updatedAt);
    }

    public void markEmailVerified(Instant now) {
        this.emailVerified = true;
        this.updatedAt = Objects.requireNonNull(now);
    }

    public void updatePasswordHash(PasswordHash newHash, Instant now) {
        this.passwordHash = Objects.requireNonNull(newHash);
        this.updatedAt = Objects.requireNonNull(now);
    }

    public UUID getId() {
        return id;
    }

    public CredentialType getType() {
        return type;
    }

    public String getProviderSubject() {
        return providerSubject;
    }

    public PasswordHash getPasswordHash() {
        return passwordHash;
    }

    public boolean isEmailVerified() {
        return emailVerified;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}