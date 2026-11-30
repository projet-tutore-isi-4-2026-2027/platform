package cm.lightway.identity.credentials.domain.model;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * A way to log in (glossary: Credential = "moyen de connexion"). Part of the Identity aggregate:
 * only Identity changes it (mutators are package-private). The id is null until the first save.
 * identifier = E.164 phone, lower-case e-mail, or Google subject ("sub").
 */
public final class Credential {

    private final UUID id;
    private final LoginMethod method;
    private final String identifier;
    private String passwordHash;
    private Instant verifiedAt;
    private int failedAttempts;
    private Instant lockedUntil;

    private Credential(UUID id, LoginMethod method, String identifier, String passwordHash, Instant verifiedAt,
                       int failedAttempts, Instant lockedUntil) {
        this.id = id;
        this.method = method;
        this.identifier = identifier;
        this.passwordHash = passwordHash;
        this.verifiedAt = verifiedAt;
        this.failedAttempts = failedAttempts;
        this.lockedUntil = lockedUntil;
    }

    public static Credential verifiedPhone(PhoneNumber phone, Instant now) {
        return new Credential(null, LoginMethod.PHONE, phone.value(), null, now, 0, null);
    }

    /** E-mail + password, not usable until the address is confirmed. */
    public static Credential unverifiedEmail(EmailAddress email, String passwordHash) {
        return new Credential(null, LoginMethod.EMAIL, email.value(), passwordHash, null, 0, null);
    }

    /** E-mail confirmed by Google, no password. */
    public static Credential verifiedEmail(EmailAddress email, Instant now) {
        return new Credential(null, LoginMethod.EMAIL, email.value(), null, now, 0, null);
    }

    /** E-mail already trusted (created by the technical team) with an initial password: administrators. */
    public static Credential verifiedEmailWithPassword(EmailAddress email, String passwordHash, Instant now) {
        return new Credential(null, LoginMethod.EMAIL, email.value(), passwordHash, now, 0, null);
    }

    public static Credential google(String subject, Instant now) {
        return new Credential(null, LoginMethod.GOOGLE, subject, null, now, 0, null);
    }

    public static Credential reconstitute(UUID id, LoginMethod method, String identifier, String passwordHash,
                                          Instant verifiedAt, int failedAttempts, Instant lockedUntil) {
        return new Credential(id, method, identifier, passwordHash, verifiedAt, failedAttempts, lockedUntil);
    }

    public boolean isVerified() {
        return verifiedAt != null;
    }

    public boolean isLocked(Instant now) {
        return lockedUntil != null && now.isBefore(lockedUntil);
    }

    void markVerified(Instant now) {
        this.verifiedAt = now;
    }

    void replacePassword(String newHash) {
        this.passwordHash = newHash;
        this.failedAttempts = 0;
        this.lockedUntil = null;
    }

    void clearPassword() {
        replacePassword(null);
    }

    void resetFailures() {
        this.failedAttempts = 0;
        this.lockedUntil = null;
    }

    void recordFailure(Instant now, int maxFailures, Duration lockDuration) {
        failedAttempts++;
        if (failedAttempts >= maxFailures) {
            lockedUntil = now.plus(lockDuration);
            failedAttempts = 0;
        }
    }

    public UUID id() { return id; }
    public LoginMethod method() { return method; }
    public String identifier() { return identifier; }
    public String passwordHash() { return passwordHash; }
    public Instant verifiedAt() { return verifiedAt; }
    public int failedAttempts() { return failedAttempts; }
    public Instant lockedUntil() { return lockedUntil; }
}
