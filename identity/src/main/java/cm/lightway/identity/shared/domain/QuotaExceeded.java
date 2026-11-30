package cm.lightway.identity.shared.domain;

/** Exception family translated to HTTP 429 by the presentation layer. */
public abstract class QuotaExceeded extends DomainException {

    protected QuotaExceeded(String code, String message) {
        super(code, message);
    }
}
