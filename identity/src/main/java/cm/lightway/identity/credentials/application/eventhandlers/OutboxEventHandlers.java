package cm.lightway.identity.credentials.application.eventhandlers;

import cm.lightway.identity.credentials.domain.events.EmailVerificationIssued;
import cm.lightway.identity.credentials.domain.events.IdentityRegistered;
import cm.lightway.identity.credentials.domain.events.VerificationCodeIssued;
import cm.lightway.identity.shared.application.IntegrationEvent;
import cm.lightway.identity.shared.application.IntegrationEventOutbox;
import java.util.Map;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Translates domain events into integration events. @EventListener is synchronous, so the outbox
 * row is written in the transaction of the command handler (outbox pattern, 9.1).
 */
@Component
public class OutboxEventHandlers {

    private final IntegrationEventOutbox outbox;

    public OutboxEventHandlers(IntegrationEventOutbox outbox) {
        this.outbox = outbox;
    }

    /** For Accounts (creates the profile). Published once the registration is complete. */
    @EventListener
    public void on(IdentityRegistered event) {
        outbox.append(new IntegrationEvent("identity.user.registered", 1, Map.of(
                "userId", event.userId().toString(),
                "role", event.role().name(),
                "loginMethod", event.loginMethod().name()), event.occurredAt()));
    }

    /** For Notifications (SMS). Sensitive payload (clear code). */
    @EventListener
    public void on(VerificationCodeIssued event) {
        outbox.append(new IntegrationEvent("identity.verification-code.requested", 1, Map.of(
                "phoneNumber", event.phoneNumber(),
                "code", event.code(),
                "expiresAt", event.expiresAt().toString(),
                "locale", event.locale()), event.occurredAt()));
    }

    /** For Notifications (e-mail). Sensitive payload (clear code). */
    @EventListener
    public void on(EmailVerificationIssued event) {
        outbox.append(new IntegrationEvent("identity.email-verification.requested", 1, Map.of(
                "email", event.email(),
                "code", event.code(),
                "expiresAt", event.expiresAt().toString(),
                "locale", event.locale()), event.occurredAt()));
    }
}
