package cm.lightway.identity.shared.domain;

import java.time.Instant;

/** In-memory fact published inside the microservice (never sent on the broker as is). */
public interface DomainEvent {
    Instant occurredAt();
}
