package cm.lightway.identity.shared.presentation;

import cm.lightway.identity.shared.domain.AccessForbidden;
import cm.lightway.identity.shared.domain.AggregateNotFound;
import cm.lightway.identity.shared.domain.AuthenticationFailed;
import cm.lightway.identity.shared.domain.BusinessRuleViolation;
import cm.lightway.identity.shared.domain.ConflictViolation;
import cm.lightway.identity.shared.domain.DomainException;
import cm.lightway.identity.shared.domain.QuotaExceeded;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.lang.Nullable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Translates every exception into an application/problem+json body (11, 21.1). The domain never sees HTTP. */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(DomainException.class)
    ResponseEntity<ProblemDetail> handleDomain(DomainException ex, HttpServletRequest request) {
        HttpStatus status = switch (ex) {
            case BusinessRuleViolation e -> HttpStatus.UNPROCESSABLE_ENTITY;
            case AggregateNotFound e -> HttpStatus.NOT_FOUND;
            case ConflictViolation e -> HttpStatus.CONFLICT;
            case QuotaExceeded e -> HttpStatus.TOO_MANY_REQUESTS;
            case AuthenticationFailed e -> HttpStatus.UNAUTHORIZED;
            case AccessForbidden e -> HttpStatus.FORBIDDEN;
            default -> HttpStatus.INTERNAL_SERVER_ERROR;
        };
        return respond(status, ex.code(), ex.getMessage(), request);
    }

    @ExceptionHandler(OptimisticLockingFailureException.class)
    ResponseEntity<ProblemDetail> handleOptimisticLock(OptimisticLockingFailureException ex, HttpServletRequest request) {
        return respond(HttpStatus.CONFLICT, "CONCURRENT_MODIFICATION",
                "The resource was modified by another request. Retry.", request);
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ProblemDetail> handleDataIntegrity(DataIntegrityViolationException ex, HttpServletRequest request) {
        log.warn("Data integrity violation ({})", ex.getClass().getSimpleName());
        return respond(HttpStatus.CONFLICT, "DATA_CONFLICT", "The request conflicts with existing data.", request);
    }

    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<ProblemDetail> handleAccessDenied(AccessDeniedException ex, HttpServletRequest request) {
        return respond(HttpStatus.FORBIDDEN, "AUTH_ACCESS_DENIED", "You do not have the required role.", request);
    }

    /** Last resort: full stack trace in the logs, nothing technical in the response (21.1). */
    @ExceptionHandler(Exception.class)
    ResponseEntity<ProblemDetail> handleUnexpected(Exception ex, HttpServletRequest request) {
        log.error("Unhandled exception", ex);
        return respond(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "An unexpected error occurred.", request);
    }

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(MethodArgumentNotValidException ex, HttpHeaders headers,
                                                                  HttpStatusCode status, WebRequest request) {
        // All field errors at once (19.11).
        List<ProblemDetails.ErrorItem> errors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new ProblemDetails.ErrorItem(fe.getField(), constraintCode(fe.getCode()),
                        Objects.requireNonNullElse(fe.getDefaultMessage(), "invalid value")))
                .toList();
        ProblemDetail problem = ProblemDetails.of(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED",
                "Request validation failed.", path(request), errors);
        return handleExceptionInternal(ex, problem, headers, HttpStatus.BAD_REQUEST, request);
    }

    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(HttpMessageNotReadableException ex, HttpHeaders headers,
                                                                  HttpStatusCode status, WebRequest request) {
        ProblemDetail problem = ProblemDetails.of(HttpStatus.BAD_REQUEST, "MALFORMED_REQUEST",
                "Request body is missing or malformed.", path(request), List.of());
        return handleExceptionInternal(ex, problem, headers, HttpStatus.BAD_REQUEST, request);
    }

    /** Every Spring MVC error (404, 405, 415...) goes through here: add code, correlationId, timestamp, errors. */
    @Override
    protected ResponseEntity<Object> createResponseEntity(@Nullable Object body, HttpHeaders headers,
                                                          HttpStatusCode statusCode, WebRequest request) {
        if (body instanceof ProblemDetail problem) {
            ProblemDetails.enrich(problem, statusCode, path(request));
        }
        return super.createResponseEntity(body, headers, statusCode, request);
    }

    private static ResponseEntity<ProblemDetail> respond(HttpStatus status, String code, String detail,
                                                         HttpServletRequest request) {
        return ResponseEntity.status(status)
                .body(ProblemDetails.of(status, code, detail, request.getRequestURI(), List.of()));
    }

    private static String path(WebRequest request) {
        return request instanceof ServletWebRequest web ? web.getRequest().getRequestURI() : null;
    }

    /** Bean Validation annotation name -> stable field error code. */
    private static String constraintCode(@Nullable String constraint) {
        if (constraint == null) {
            return "INVALID";
        }
        return switch (constraint) {
            case "NotNull", "NotBlank", "NotEmpty" -> "REQUIRED";
            case "Pattern", "Email" -> "INVALID_FORMAT";
            case "Size", "Min", "Max", "Range" -> "OUT_OF_RANGE";
            default -> "INVALID";
        };
    }
}
