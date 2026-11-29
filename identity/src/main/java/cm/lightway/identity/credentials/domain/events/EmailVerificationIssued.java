package cm.lightway.identity.credentials.domain.events;

import cm.lightway.identity.shared.domain.DomainEvent;
import java.time.Instant;
import java.util.UUID;

/** Carries the clear code (needed by Notifications). toString() hides it so it can never leak into logs. */
public record EmailVerificationIssued(UUID codeId, String email, String code, Instant expiresAt, String locale,
                                      Instant occurredAt) implements DomainEvent {
    @Override
    public String toString() {
        return "EmailVerificationIssued[codeId=" + codeId + "]";
    }
}
