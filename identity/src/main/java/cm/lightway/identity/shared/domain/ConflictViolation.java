package cm.lightway.identity.shared.domain;

/** Exception family translated to HTTP 409 by the presentation layer. */
public abstract class ConflictViolation extends DomainException {

    protected ConflictViolation(String code, String message) {
        super(code, message);
    }
}
