package com.tutore.identity.credentials.infrastructure.persistence;

import com.tutore.identity.credentials.domain.model.Credential;
import com.tutore.identity.credentials.domain.model.EmailAddress;
import com.tutore.identity.credentials.domain.model.Identity;
import com.tutore.identity.credentials.domain.model.PasswordHash;
import com.tutore.identity.credentials.domain.ports.IdentityRepository;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class JpaIdentityRepositoryAdapter implements IdentityRepository {

    private final IdentitySpringDataRepository springDataRepository;

    public JpaIdentityRepositoryAdapter(IdentitySpringDataRepository springDataRepository) {
        this.springDataRepository = Objects.requireNonNull(springDataRepository);
    }

    @Override
    public Identity save(Identity identity) {
        IdentityJpaEntity entity = toEntity(identity);
        IdentityJpaEntity saved = springDataRepository.save(entity);
        return toDomain(saved);
    }

    @Override
    public Optional<Identity> findById(UUID id) {
        return springDataRepository.findById(id).map(this::toDomain);
    }

    @Override
    public Optional<Identity> findByEmail(EmailAddress email) {
        return springDataRepository.findByEmail(email.value()).map(this::toDomain);
    }

    @Override
    public boolean existsByEmail(EmailAddress email) {
        return springDataRepository.existsByEmail(email.value());
    }

    private IdentityJpaEntity toEntity(Identity identity) {
        IdentityJpaEntity entity = new IdentityJpaEntity();
        entity.setId(identity.getId());
        entity.setEmail(identity.getEmail().value());
        entity.setRole(identity.getRole());
        entity.setStatus(identity.getStatus());
        entity.setCreatedAt(identity.getCreatedAt());
        entity.setUpdatedAt(identity.getUpdatedAt());

        List<CredentialJpaEntity> credEntities = identity.getCredentials().stream()
                .map(cred -> toCredentialEntity(cred, entity))
                .toList();
        entity.setCredentials(new java.util.ArrayList<>(credEntities));
        return entity;
    }

    private CredentialJpaEntity toCredentialEntity(Credential cred, IdentityJpaEntity parent) {
        CredentialJpaEntity c = new CredentialJpaEntity();
        c.setId(cred.getId());
        c.setIdentity(parent);
        c.setType(cred.getType());
        c.setProviderSubject(cred.getProviderSubject());
        c.setPasswordHash(cred.getPasswordHash() != null ? cred.getPasswordHash().value() : null);
        c.setEmailVerified(cred.isEmailVerified());
        c.setCreatedAt(cred.getCreatedAt());
        c.setUpdatedAt(cred.getUpdatedAt());
        return c;
    }

    private Identity toDomain(IdentityJpaEntity entity) {
        List<Credential> creds = entity.getCredentials().stream()
                .map(c -> Credential.restore(
                        c.getId(),
                        c.getType(),
                        c.getProviderSubject(),
                        c.getPasswordHash() != null ? new PasswordHash(c.getPasswordHash()) : null,
                        c.isEmailVerified(),
                        c.getCreatedAt(),
                        c.getUpdatedAt()
                ))
                .toList();

        return Identity.restore(
                entity.getId(),
                new EmailAddress(entity.getEmail()),
                entity.getRole(),
                entity.getStatus(),
                creds,
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}