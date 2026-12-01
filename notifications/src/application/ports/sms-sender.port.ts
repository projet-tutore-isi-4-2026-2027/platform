import type { SendReceipt } from './send-receipt.js';

/** An SMS ready to be handed to a provider. */
export interface SmsMessage {
  /** Recipient in E.164 format (+2376XXXXXXXX). */
  readonly to: string;
  /** Final text, already rendered from its template. */
  readonly text: string;
  /**
   * Stable identifier of this send (the eventId). Providers that support it should use it as a client
   * reference / idempotency key, so that a retried message is not delivered twice.
   */
  readonly reference: string;
}

/**
 * Port to send an SMS. To plug a real provider (Twilio, Africa's Talking, Orange SMS API...):
 *   1. create an adapter in infrastructure/sms that extends this class;
 *   2. map its errors to TemporaryDeliveryError / PermanentDeliveryError (application/errors);
 *   3. add its name to SMS_PROVIDER (bootstrap/config/env.schema.ts) and select it in
 *      bootstrap/modules/senders.providers.ts.
 * Templates, idempotence, retries and history do not change.
 */
export abstract class SmsSender {
  /** Short provider name, for the logs (e.g. "console", "twilio"). */
  abstract readonly name: string;

  /** @throws TemporaryDeliveryError | PermanentDeliveryError */
  abstract send(message: SmsMessage): Promise<SendReceipt>;
}
