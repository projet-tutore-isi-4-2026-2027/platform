/**
 * Error raised by a sender (SMS or e-mail provider).
 * `reason` is a short, stable code (e.g. RECIPIENT_REJECTED) stored in deliveries.last_error:
 * it must never contain the message text, the code or the full recipient.
 */
export abstract class DeliveryError extends Error {
  protected constructor(
    readonly reason: string,
    message: string,
    options?: { cause?: unknown },
  ) {
    super(message, options);
    this.name = new.target.name;
  }
}
