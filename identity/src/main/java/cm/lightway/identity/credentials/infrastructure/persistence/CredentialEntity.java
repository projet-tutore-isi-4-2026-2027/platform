package cm.lightway.identity.credentials.infrastructure.persistence;

import cm.lightway.identity.credentials.domain.model.LoginMethod;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "credentials", schema = "identity_credentials")
class CredentialEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "identity_id")
    IdentityEntity identity;

    @Enumerated(EnumType.STRING)
    LoginMethod method;

    String identifier;

    @Column(name = "password_hash")
    String passwordHash;

    @Column(name = "verified_at")
    Instant verifiedAt;

    @Column(name = "failed_attempts")
    int failedAttempts;

    @Column(name = "locked_until")
    Instant lockedUntil;
}
