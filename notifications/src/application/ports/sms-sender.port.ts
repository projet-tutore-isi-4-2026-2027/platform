/** An SMS ready to be handed to a provider. */
export interface SmsMessage {
  /** Recipient in E.164 format (+2376XXXXXXXX). */
  readonly to: string;
  /** Final text, already rendered from its template. GSM-7 when possible (160 characters per segment). */
  readonly text: string;
  /**
   * Stable identifier of this send (the eventId). Providers that support it should use it as an
   * idempotency key / client reference, so that a retried message is not delivered twice.
   */
  readonly reference: string;
}

/** What the provider returns when it accepted the message. */
export interface SendReceipt {
  /** Identifier given by the provider (for support and delivery reports), or null if it gives none. */
  readonly providerMessageId: string | null;
}

/**
 * Port to send an SMS. To plug a real provider (Twilio, Africa's Talking, Orange SMS API...):
 *   1. create an adapter in infrastructure/sms that extends this class;
 *   2. map its errors to TemporaryDeliveryError / PermanentDeliveryError (see delivery-errors.ts);
 *   3. add its name to SMS_PROVIDER in bootstrap/config.ts and select it in bootstrap/app.module.ts.
 * Nothing else changes: templates, idempotence, retries and the deliveries history stay as they are.
 */
export abstract class SmsSender {
  /** Short provider name, stored nowhere but useful in the logs (e.g. "console", "twilio"). */
  abstract readonly name: string;

  /**
   * Sends the SMS. Resolves once the provider has ACCEPTED it (not necessarily delivered it).
   * @throws TemporaryDeliveryError | PermanentDeliveryError
   */
  abstract send(message: SmsMessage): Promise<SendReceipt>;
}
