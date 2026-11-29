package com.tutore.identity.credentials.domain.model;

import com.tutore.identity.credentials.domain.exceptions.AccountSuspended;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;

public class Identity {

    private final UUID id;
    private final EmailAddress email;
    private final Role role;
    private IdentityStatus status;
    private final List<Credential> credentials;
    private final Instant createdAt;
    private Instant updatedAt;

    private Identity(
            UUID id,
            EmailAddress email,
            Role role,
            IdentityStatus status,
            List<Credential> credentials,
            Instant createdAt,
            Instant updatedAt
    ) {
        this.id = Objects.requireNonNull(id);
        this.email = Objects.requireNonNull(email);
        this.role = Objects.requireNonNull(role);
        this.status = Objects.requireNonNull(status);
        this.credentials = new ArrayList<>(Objects.requireNonNull(credentials));
        this.createdAt = Objects.requireNonNull(createdAt);
        this.updatedAt = Objects.requireNonNull(updatedAt);
    }

    public static Identity registerWithEmail(EmailAddress email, PasswordHash passwordHash, Instant now) {
        Objects.requireNonNull(now);
        UUID id = UUID.randomUUID();
        Credential emailCred = Credential.emailCredential(email, passwordHash, now);
        return new Identity(
                id,
                email,
                Role.USER,
                IdentityStatus.ACTIVE,
                List.of(emailCred),
                now,
                now
        );
    }

    public static Identity registerWithGoogle(EmailAddress email, String googleSubject, Instant now) {
        Objects.requireNonNull(now);
        UUID id = UUID.randomUUID();
        Credential googleCred = Credential.googleCredential(googleSubject, now);
        return new Identity(
                id,
                email,
                Role.USER,
                IdentityStatus.ACTIVE,
                List.of(googleCred),
                now,
                now
        );
    }

    public static Identity restore(
            UUID id,
            EmailAddress email,
            Role role,
            IdentityStatus status,
            List<Credential> credentials,
            Instant createdAt,
            Instant updatedAt
    ) {
        return new Identity(id, email, role, status, credentials, createdAt, updatedAt);
    }

    public void ensureActive() {
        if (this.status == IdentityStatus.SUSPENDED) {
            throw new AccountSuspended("This account is suspended.");
        }
    }

    public void linkGoogleCredential(String googleSubject, Instant now) {
        ensureActive();
        if (findCredential(CredentialType.GOOGLE).isEmpty()) {
            credentials.add(Credential.googleCredential(googleSubject, now));
            this.updatedAt = Objects.requireNonNull(now);
        }
    }

    public void verifyEmail(Instant now) {
        ensureActive();
        findCredential(CredentialType.EMAIL).ifPresent(cred -> cred.markEmailVerified(now));
        this.updatedAt = Objects.requireNonNull(now);
    }

    public void changePassword(PasswordHash newPasswordHash, Instant now) {
        ensureActive();
        findCredential(CredentialType.EMAIL).ifPresent(cred -> cred.updatePasswordHash(newPasswordHash, now));
        this.updatedAt = Objects.requireNonNull(now);
    }

    public boolean isEmailVerified() {
        return findCredential(CredentialType.EMAIL)
                .map(Credential::isEmailVerified)
                .orElseGet(() -> findCredential(CredentialType.GOOGLE).map(Credential::isEmailVerified).orElse(false));
    }

    public Optional<Credential> findCredential(CredentialType type) {
        return credentials.stream()
                .filter(c -> c.getType() == type)
                .findFirst();
    }

    public UUID getId() {
        return id;
    }

    public EmailAddress getEmail() {
        return email;
    }

    public Role getRole() {
        return role;
    }

    public IdentityStatus getStatus() {
        return status;
    }

    public List<Credential> getCredentials() {
        return Collections.unmodifiableList(credentials);
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}