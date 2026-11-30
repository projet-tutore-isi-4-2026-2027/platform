package cm.lightway.auth.shared.domain;

/** Exception family translated to HTTP 404 by the presentation layer. */
public abstract class AggregateNotFound extends DomainException {

    protected AggregateNotFound(String code, String message) {
        super(code, message);
    }
}
