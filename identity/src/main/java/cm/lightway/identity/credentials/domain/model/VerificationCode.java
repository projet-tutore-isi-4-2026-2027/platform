package cm.lightway.identity.credentials.domain.model;

import cm.lightway.identity.shared.domain.SecureCompare;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Aggregate root: a one-time code sent by SMS. Only a hash of the code is kept.
 * verify() never throws: it returns an outcome so that the attempt counter can be saved
 * even when the code is wrong.
 */
public final class VerificationCode {

    private final UUID id;
    private final PhoneNumber phoneNumber;
    private final String codeHash;
    private final Instant issuedAt;
    private final Instant expiresAt;
    private int attempts;
    private Instant consumedAt;
    private final Long version;

    private VerificationCode(UUID id, PhoneNumber phoneNumber, String codeHash, Instant issuedAt, Instant expiresAt,
                             int attempts, Instant consumedAt, Long version) {
        this.id = id;
        this.phoneNumber = phoneNumber;
        this.codeHash = codeHash;
        this.issuedAt = issuedAt;
        this.expiresAt = expiresAt;
        this.attempts = attempts;
        this.consumedAt = consumedAt;
        this.version = version;
    }

    public static VerificationCode issue(PhoneNumber phoneNumber, String codeHash, Instant now, Duration ttl) {
        return new VerificationCode(null, phoneNumber, codeHash, now, now.plus(ttl), 0, null, null);
    }

    public static VerificationCode reconstitute(UUID id, PhoneNumber phoneNumber, String codeHash, Instant issuedAt,
                                                Instant expiresAt, int attempts, Instant consumedAt, Long version) {
        return new VerificationCode(id, phoneNumber, codeHash, issuedAt, expiresAt, attempts, consumedAt, version);
    }

    public VerificationOutcome verify(String candidateHash, Instant now, int maxAttempts) {
        if (consumedAt != null || !now.isBefore(expiresAt)) {
            return VerificationOutcome.EXPIRED;
        }
        if (attempts >= maxAttempts) {
            return VerificationOutcome.ATTEMPTS_EXHAUSTED;
        }
        attempts++;
        if (SecureCompare.equal(codeHash, candidateHash)) {
            consumedAt = now;
            return VerificationOutcome.VERIFIED;
        }
        return attempts >= maxAttempts ? VerificationOutcome.ATTEMPTS_EXHAUSTED : VerificationOutcome.MISMATCH;
    }

    public UUID id() { return id; }
    public PhoneNumber phoneNumber() { return phoneNumber; }
    public String codeHash() { return codeHash; }
    public Instant issuedAt() { return issuedAt; }
    public Instant expiresAt() { return expiresAt; }
    public int attempts() { return attempts; }
    public Instant consumedAt() { return consumedAt; }
    public Long version() { return version; }
}
