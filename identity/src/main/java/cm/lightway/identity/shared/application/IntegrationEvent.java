package cm.lightway.identity.shared.application;

import java.time.Instant;
import java.util.Map;

/**
 * Integration event to publish on RabbitMQ (21.2). The envelope (eventId, producer, correlationId...)
 * is completed by the outbox adapter; the payload must stay minimal and stable.
 */
public record IntegrationEvent(String eventType, int eventVersion, Map<String, Object> payload, Instant occurredAt) {}
