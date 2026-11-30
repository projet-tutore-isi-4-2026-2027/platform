package cm.lightway.identity.shared.domain;

/** Base class of every typed business exception. The domain knows a stable code, never an HTTP status. */
public abstract class DomainException extends RuntimeException {

    private final String code;

    protected DomainException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String code() {
        return code;
    }
}
