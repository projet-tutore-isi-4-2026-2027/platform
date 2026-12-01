import type { SendReceipt } from './send-receipt.js';

/** An e-mail ready to be handed to a provider, in text AND HTML. */
export interface EmailMessage {
  readonly to: string;
  readonly subject: string;
  readonly text: string;
  readonly html: string;
  /** Stable identifier of this send (the eventId). */
  readonly reference: string;
}

/** Port to send an e-mail (SMTP: Mailpit locally, Brevo in production). See SmsSender to plug another provider. */
export abstract class EmailSender {
  abstract readonly name: string;

  /** @throws TemporaryDeliveryError | PermanentDeliveryError */
  abstract send(message: EmailMessage): Promise<SendReceipt>;
}
