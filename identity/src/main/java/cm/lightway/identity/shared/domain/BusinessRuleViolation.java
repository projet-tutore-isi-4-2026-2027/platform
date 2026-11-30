package cm.lightway.identity.shared.domain;

/** Exception family translated to HTTP 422 by the presentation layer. */
public abstract class BusinessRuleViolation extends DomainException {

    protected BusinessRuleViolation(String code, String message) {
        super(code, message);
    }
}
