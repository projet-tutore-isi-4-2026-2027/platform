package cm.lightway.auth.sessions.domain.repositories;

import cm.lightway.auth.sessions.domain.model.Session;
import java.util.Optional;
import java.util.UUID;

public interface SessionRepository {
    Optional<Session> findById(UUID id);
    /** Saves and returns the aggregate with its database-generated id (UUID v7). */
    Session save(Session session);
}
