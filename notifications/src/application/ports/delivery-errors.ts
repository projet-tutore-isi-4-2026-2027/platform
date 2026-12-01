/**
 * Contract shared by every sender (SMS or e-mail provider).
 *
 * - TemporaryDeliveryError: the provider may accept the message later (timeout, network error,
 *   rate limit, 5xx from an HTTP API, 4xx from SMTP). The message is retried (5 s, 30 s, 2 min), then sent to the .dlq.
 * - PermanentDeliveryError: retrying will never work (recipient refused, invalid number, no provider
 *   configured). The delivery is recorded as FAILED and the message is acknowledged.
 *
 * `reason` is a short, stable code (e.g. RECIPIENT_REJECTED). It is stored in deliveries.last_error,
 * so it must never contain the message text, the code or the full recipient.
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

export class TemporaryDeliveryError extends DeliveryError {
  constructor(reason: string, message = reason, options?: { cause?: unknown }) {
    super(reason, message, options);
  }
}

export class PermanentDeliveryError extends DeliveryError {
  constructor(reason: string, message = reason, options?: { cause?: unknown }) {
    super(reason, message, options);
  }
}
