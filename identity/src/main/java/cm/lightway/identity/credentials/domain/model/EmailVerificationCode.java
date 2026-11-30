package cm.lightway.identity.credentials.domain.model;

import cm.lightway.identity.shared.domain.SecureCompare;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** Aggregate root: one-time code sent by e-mail to confirm an address. Same rules as the SMS code; only a hash is kept. */
public final class EmailVerificationCode {

    private final UUID id;
    private final UUID identityId;
    private final String codeHash;
    private final Instant issuedAt;
    private final Instant expiresAt;
    private int attempts;
    private Instant consumedAt;
    private final Long version;

    private EmailVerificationCode(UUID id, UUID identityId, String codeHash, Instant issuedAt, Instant expiresAt,
                                  int attempts, Instant consumedAt, Long version) {
        this.id = id;
        this.identityId = identityId;
        this.codeHash = codeHash;
        this.issuedAt = issuedAt;
        this.expiresAt = expiresAt;
        this.attempts = attempts;
        this.consumedAt = consumedAt;
        this.version = version;
    }

    public static EmailVerificationCode issue(UUID identityId, String codeHash, Instant now, Duration ttl) {
        return new EmailVerificationCode(null, identityId, codeHash, now, now.plus(ttl), 0, null, null);
    }

    public static EmailVerificationCode reconstitute(UUID id, UUID identityId, String codeHash, Instant issuedAt,
                                                     Instant expiresAt, int attempts, Instant consumedAt, Long version) {
        return new EmailVerificationCode(id, identityId, codeHash, issuedAt, expiresAt, attempts, consumedAt, version);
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
    public UUID identityId() { return identityId; }
    public String codeHash() { return codeHash; }
    public Instant issuedAt() { return issuedAt; }
    public Instant expiresAt() { return expiresAt; }
    public int attempts() { return attempts; }
    public Instant consumedAt() { return consumedAt; }
    public Long version() { return version; }
}
