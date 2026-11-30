package cm.lightway.identity.shared.application;

/** Port: writes the event in the outbox, inside the caller's transaction (9.1). */
public interface IntegrationEventOutbox {
    void append(IntegrationEvent event);
}
