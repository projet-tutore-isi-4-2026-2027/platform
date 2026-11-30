package cm.lightway.identity.credentials.infrastructure.messaging;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.core.Message;
import org.springframework.amqp.core.MessageBuilder;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.MessageProperties;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Periodic relay: reads unsent outbox rows, publishes them on RabbitMQ, marks them as sent.
 * Delivery is at-least-once (a crash between publish and update means a duplicate): consumers
 * must be idempotent on eventId. Payloads are never logged (they can contain SMS codes).
 */
@Component
public class OutboxRelay {

    private static final Logger log = LoggerFactory.getLogger(OutboxRelay.class);

    private record OutboxRow(UUID id, String eventType, int eventVersion, String producer, String correlationId,
                             String causationId, String payload, OffsetDateTime occurredAt) {}

    private final JdbcClient jdbc;
    private final RabbitTemplate rabbit;
    private final ObjectMapper mapper;
    private final TransactionTemplate tx;
    private final int batchSize;

    public OutboxRelay(JdbcClient jdbc, RabbitTemplate rabbit, ObjectMapper mapper, TransactionTemplate tx,
                       @Value("${lightway.outbox.batch-size:50}") int batchSize) {
        this.jdbc = jdbc;
        this.rabbit = rabbit;
        this.mapper = mapper;
        this.tx = tx;
        this.batchSize = batchSize;
    }

    @Scheduled(fixedDelayString = "${lightway.outbox.poll-interval:PT1S}")
    public void relay() {
        tx.executeWithoutResult(status -> publishBatch());
    }

    /** Published rows are kept 7 days for diagnosis, then purged (19.9). */
    @Scheduled(cron = "0 30 3 * * *")
    public void purge() {
        int deleted = jdbc.sql("delete from identity_credentials.outbox where published_at < now() - interval '7 days'")
                .update();
        log.info("Outbox purge: {} rows deleted", deleted);
    }

    private void publishBatch() {
        List<OutboxRow> rows = jdbc.sql("""
                select id, event_type, event_version, producer, correlation_id, causation_id,
                       payload::text as payload, occurred_at
                from identity_credentials.outbox
                where published_at is null
                order by created_at, id
                limit :limit
                for update skip locked
                """)
                .param("limit", batchSize)
                .query((rs, n) -> new OutboxRow(
                        rs.getObject("id", UUID.class), rs.getString("event_type"), rs.getInt("event_version"),
                        rs.getString("producer"), rs.getString("correlation_id"), rs.getString("causation_id"),
                        rs.getString("payload"), rs.getObject("occurred_at", OffsetDateTime.class)))
                .list();

        for (OutboxRow row : rows) {
            try {
                rabbit.send(IdentityEvents.EXCHANGE, row.eventType(), toMessage(row));
                jdbc.sql("update identity_credentials.outbox set published_at = now() where id = :id")
                        .param("id", row.id()).update();
            } catch (AmqpException | JsonProcessingException e) {
                // Stop the batch: order is preserved, the rest is retried at the next tick.
                log.warn("Outbox event {} not published yet ({})", row.id(), e.getClass().getSimpleName());
                break;
            }
        }
    }

    /** Common envelope of 21.2. */
    private Message toMessage(OutboxRow row) throws JsonProcessingException {
        Map<String, Object> envelope = new LinkedHashMap<>();
        envelope.put("eventId", row.id().toString());
        envelope.put("eventType", row.eventType());
        envelope.put("eventVersion", row.eventVersion());
        envelope.put("occurredAt", row.occurredAt().withOffsetSameInstant(ZoneOffset.UTC)
                .truncatedTo(ChronoUnit.SECONDS).toInstant().toString());
        envelope.put("producer", row.producer());
        envelope.put("correlationId", row.correlationId());
        envelope.put("causationId", row.causationId());
        envelope.put("payload", mapper.readTree(row.payload()));

        return MessageBuilder.withBody(mapper.writeValueAsString(envelope).getBytes(StandardCharsets.UTF_8))
                .setContentType(MessageProperties.CONTENT_TYPE_JSON)
                .setContentEncoding(StandardCharsets.UTF_8.name())
                .setMessageId(row.id().toString())
                .setType(row.eventType())
                .setCorrelationId(row.correlationId())
                .setDeliveryMode(MessageDeliveryMode.PERSISTENT)
                .build();
    }
}
