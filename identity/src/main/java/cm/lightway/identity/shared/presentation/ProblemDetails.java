package cm.lightway.identity.shared.presentation;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;

/** Builds every error body in the common format of 21.1 (RFC 9457 + code, correlationId, timestamp, errors). */
public final class ProblemDetails {

    private static final String TYPE_BASE = "https://lightway.cm/errors/";

    public record ErrorItem(String field, String code, String message) {}

    private ProblemDetails() {}

    public static ProblemDetail of(HttpStatus status, String code, String detail, String path, List<ErrorItem> errors) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, detail);
        problem.setProperty("code", code);
        problem.setProperty("errors", errors);
        enrich(problem, status, path);
        return problem;
    }

    /** Completes a ProblemDetail, including those created by Spring MVC itself. Idempotent. */
    public static void enrich(ProblemDetail problem, HttpStatusCode status, String path) {
        Map<String, Object> properties = problem.getProperties();
        String code = properties != null && properties.get("code") instanceof String c ? c : defaultCode(status);

        problem.setProperty("code", code);
        problem.setType(URI.create(TYPE_BASE + code.toLowerCase(Locale.ROOT).replace('_', '-')));
        problem.setTitle(humanize(code));
        if (problem.getInstance() == null && path != null) {
            problem.setInstance(URI.create(path));
        }
        if (properties == null || !properties.containsKey("correlationId")) {
            problem.setProperty("correlationId", correlationId());
        }
        if (properties == null || !properties.containsKey("timestamp")) {
            problem.setProperty("timestamp", Instant.now().truncatedTo(ChronoUnit.SECONDS).toString());
        }
        if (properties == null || !properties.containsKey("errors")) {
            problem.setProperty("errors", List.of());
        }
    }

    /** Used by the security filters, which run before Spring MVC. */
    public static void write(ObjectMapper mapper, HttpServletResponse response, ProblemDetail problem) throws IOException {
        response.setStatus(problem.getStatus());
        response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        mapper.writeValue(response.getOutputStream(), problem);
    }

    private static String correlationId() {
        String id = MDC.get("correlationId");
        return id != null ? id : UUID.randomUUID().toString();
    }

    private static String defaultCode(HttpStatusCode status) {
        return switch (status.value()) {
            case 400 -> "MALFORMED_REQUEST";
            case 401 -> "AUTH_UNAUTHENTICATED";
            case 403 -> "AUTH_ACCESS_DENIED";
            case 404 -> "NOT_FOUND";
            case 405 -> "METHOD_NOT_ALLOWED";
            case 406 -> "NOT_ACCEPTABLE";
            case 415 -> "UNSUPPORTED_MEDIA_TYPE";
            case 503 -> "SERVICE_UNAVAILABLE";
            default -> status.is5xxServerError() ? "INTERNAL_ERROR" : "REQUEST_REJECTED";
        };
    }

    private static String humanize(String code) {
        String text = code.toLowerCase(Locale.ROOT).replace('_', ' ');
        return Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }
}
