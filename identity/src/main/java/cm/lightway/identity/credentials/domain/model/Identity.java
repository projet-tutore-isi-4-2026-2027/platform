package cm.lightway.identity.credentials.domain.model;

import cm.lightway.identity.credentials.domain.exceptions.AccountSuspended;
import cm.lightway.identity.credentials.domain.exceptions.EmailAlreadyUsed;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Aggregate root: who the user is, their role, status and login methods (several per user are allowed). */
public final class Identity {

    private final UUID id;
    private final Role role;
    private final IdentityStatus status;
    private final List<Credential> credentials;
    private final Long version;

    private Identity(UUID id, Role role, IdentityStatus status, List<Credential> credentials, Long version) {
        this.id = id;
        this.role = role;
        this.status = status;
        this.credentials = new ArrayList<>(credentials);
        this.version = version;
    }

    public static Identity registerDriver(PhoneNumber phone, Instant now) {
        return new Identity(null, Role.DRIVER, IdentityStatus.ACTIVE, List.of(Credential.verifiedPhone(phone, now)), null);
    }

    /** The identity exists but cannot log in until the e-mail is confirmed. */
    public static Identity registerWithEmail(EmailAddress email, String passwordHash) {
        return new Identity(null, Role.DRIVER, IdentityStatus.ACTIVE,
                List.of(Credential.unverifiedEmail(email, passwordHash)), null);
    }

    /** Google vouches for the e-mail, so both credentials are verified. The e-mail credential has no password. */
    public static Identity registerWithGoogle(String googleSubject, EmailAddress email, Instant now) {
        return new Identity(null, Role.DRIVER, IdentityStatus.ACTIVE,
                List.of(Credential.google(googleSubject, now), Credential.verifiedEmail(email, now)), null);
    }

    /** Only used by the create-admin command: no confirmation step, the technical team vouches for the address. */
    public static Identity registerAdmin(EmailAddress email, String passwordHash, Instant now) {
        return new Identity(null, Role.ADMIN, IdentityStatus.ACTIVE,
                List.of(Credential.verifiedEmailWithPassword(email, passwordHash, now)), null);
    }

    public static Identity reconstitute(UUID id, Role role, IdentityStatus status, List<Credential> credentials, Long version) {
        return new Identity(id, role, status, credentials, version);
    }

    public Optional<Credential> credential(LoginMethod method) {
        return credentials.stream().filter(c -> c.method() == method).findFirst();
    }

    public boolean isEmailVerified() {
        return credential(LoginMethod.EMAIL).map(Credential::isVerified).orElse(false);
    }

    /** Registering again with an address that was never confirmed replaces the password; a confirmed one is refused. */
    public void replaceUnverifiedEmailPassword(String newPasswordHash) {
        Credential email = credential(LoginMethod.EMAIL).orElseThrow(EmailAlreadyUsed::new);
        if (email.isVerified()) {
            throw new EmailAlreadyUsed();
        }
        email.replacePassword(newPasswordHash);
    }

    public void markEmailVerified(Instant now) {
        credential(LoginMethod.EMAIL).ifPresent(c -> c.markVerified(now));
    }

    /** Updates the failure counter of the e-mail credential. The caller saves before reporting a failure. */
    public void recordPasswordAttempt(boolean matched, Instant now, int maxFailures, Duration lockDuration) {
        Credential email = credential(LoginMethod.EMAIL).orElseThrow();
        if (matched) {
            email.resetFailures();
        } else {
            email.recordFailure(now, maxFailures, lockDuration);
        }
    }

    /**
     * Adds Google to an existing identity found through its e-mail. Anti pre-hijacking: if the e-mail was
     * registered but never confirmed, someone else may have chosen its password, so Google (which proved
     * ownership of the address) confirms it AND the password is removed.
     */
    public void linkGoogle(String googleSubject, Instant now) {
        credentials.add(Credential.google(googleSubject, now));
        credential(LoginMethod.EMAIL).ifPresent(email -> {
            if (!email.isVerified()) {
                email.markVerified(now);
                email.clearPassword();
            }
        });
    }

    public void assertCanAuthenticate() {
        if (status != IdentityStatus.ACTIVE) {
            throw new AccountSuspended();
        }
    }

    public UUID id() { return id; }
    public Role role() { return role; }
    public IdentityStatus status() { return status; }
    public List<Credential> credentials() { return Collections.unmodifiableList(credentials); }
    public Long version() { return version; }
}
