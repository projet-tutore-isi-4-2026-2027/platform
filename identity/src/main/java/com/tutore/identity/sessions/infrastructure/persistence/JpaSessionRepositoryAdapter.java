package com.tutore.identity.sessions.infrastructure.persistence;

import com.tutore.identity.sessions.domain.model.AuthSession;
import com.tutore.identity.sessions.domain.ports.SessionRepository;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class JpaSessionRepositoryAdapter implements SessionRepository {

    private final AuthSessionSpringDataRepository repository;

    public JpaSessionRepositoryAdapter(AuthSessionSpringDataRepository repository) {
        this.repository = Objects.requireNonNull(repository);
    }

    @Override
    public AuthSession save(AuthSession session) {
        AuthSessionJpaEntity entity = new AuthSessionJpaEntity();
        entity.setId(session.getId());
        entity.setIdentityId(session.getIdentityId());
        entity.setRefreshTokenHash(session.getCurrentRefreshTokenHash());
        entity.setStatus(session.getStatus());
        entity.setCreatedAt(session.getCreatedAt());
        entity.setExpiresAt(session.getExpiresAt());
        entity.setUpdatedAt(session.getUpdatedAt());

        AuthSessionJpaEntity saved = repository.save(entity);
        return AuthSession.restore(
                saved.getId(),
                saved.getIdentityId(),
                saved.getRefreshTokenHash(),
                saved.getStatus(),
                saved.getCreatedAt(),
                saved.getExpiresAt(),
                saved.getUpdatedAt()
        );
    }

    @Override
    public Optional<AuthSession> findById(UUID sessionId) {
        return repository.findById(sessionId).map(this::toDomain);
    }

    @Override
    public Optional<AuthSession> findByRefreshTokenHash(String refreshTokenHash) {
        return repository.findByRefreshTokenHash(refreshTokenHash).map(this::toDomain);
    }

    private AuthSession toDomain(AuthSessionJpaEntity saved) {
        return AuthSession.restore(
                saved.getId(),
                saved.getIdentityId(),
                saved.getRefreshTokenHash(),
                saved.getStatus(),
                saved.getCreatedAt(),
                saved.getExpiresAt(),
                saved.getUpdatedAt()
        );
    }
}