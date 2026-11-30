package cm.lightway.auth.sessions.infrastructure.persistence;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface JpaSessionRepository extends JpaRepository<SessionEntity, UUID> {}
