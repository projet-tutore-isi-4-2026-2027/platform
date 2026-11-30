package cm.lightway.identity.sessions.infrastructure.persistence;

import cm.lightway.identity.sessions.domain.model.Session;
import cm.lightway.identity.sessions.domain.repositories.SessionRepository;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class SessionRepositoryAdapter implements SessionRepository {

    private final JpaSessionRepository jpa;

    SessionRepositoryAdapter(JpaSessionRepository jpa) {
        this.jpa = jpa;
    }

    @Override
    public Optional<Session> findById(UUID id) {
        return jpa.findById(id).map(SessionMapper::toDomain);
    }

    @Override
    public Session save(Session session) {
        return SessionMapper.toDomain(jpa.save(SessionMapper.toEntity(session)));
    }
}
