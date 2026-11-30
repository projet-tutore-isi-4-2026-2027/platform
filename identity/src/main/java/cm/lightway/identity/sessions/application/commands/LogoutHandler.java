package cm.lightway.identity.sessions.application.commands;

import cm.lightway.identity.sessions.domain.repositories.SessionRepository;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LogoutHandler {

    private final SessionRepository sessions;
    private final Clock clock;

    public LogoutHandler(SessionRepository sessions, Clock clock) {
        this.sessions = sessions;
        this.clock = clock;
    }

    /** Idempotent: logging out twice, or an unknown session, is not an error. */
    @Transactional
    public void handle(LogoutCommand command) {
        sessions.findById(command.sessionId()).ifPresent(session -> {
            session.assertOwnedBy(command.userId());
            session.revoke(clock.instant());
            sessions.save(session);
        });
    }
}
