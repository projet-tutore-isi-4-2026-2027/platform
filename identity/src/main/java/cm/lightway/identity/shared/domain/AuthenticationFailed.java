package cm.lightway.identity.shared.domain;

/** Exception family translated to HTTP 401 by the presentation layer. */
public abstract class AuthenticationFailed extends DomainException {

    protected AuthenticationFailed(String code, String message) {
        super(code, message);
    }
}
