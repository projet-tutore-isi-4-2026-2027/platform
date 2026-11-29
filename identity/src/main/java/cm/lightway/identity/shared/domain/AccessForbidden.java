package cm.lightway.identity.shared.domain;

/** Exception family translated to HTTP 403 by the presentation layer. */
public abstract class AccessForbidden extends DomainException {

    protected AccessForbidden(String code, String message) {
        super(code, message);
    }
}
