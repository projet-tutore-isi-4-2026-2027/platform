package cm.lightway.identity.bootstrap;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * LOCAL ONLY (profile "local", no bean elsewhere). Notifications is built by someone else, so nothing sends
 * the SMS / e-mail while you develop: read the code here instead. Never expose this in a shared environment.
 */
@RestController
@Profile("local")
class LocalDevController {

    private final JdbcClient jdbc;
    private final ObjectMapper mapper;

    LocalDevController(JdbcClient jdbc, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.mapper = mapper;
    }

    @GetMapping("/dev/outbox")
    List<Map<String, Object>> outbox(@RequestParam(defaultValue = "10") int limit) {
        return jdbc.sql("""
                select event_type, payload::text as payload, created_at, published_at is not null as published
                from identity_credentials.outbox order by created_at desc limit :limit
                """)
                .param("limit", Math.min(Math.max(limit, 1), 50))
                .query((rs, n) -> Map.<String, Object>of(
                        "eventType", rs.getString("event_type"),
                        "payload", parse(rs.getString("payload")),
                        "createdAt", rs.getString("created_at"),
                        "published", rs.getBoolean("published")))
                .list();
    }

    private JsonNode parse(String json) {
        try {
            return mapper.readTree(json);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
