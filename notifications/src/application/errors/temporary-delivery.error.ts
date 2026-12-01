import { DeliveryError } from './delivery.error.js';

/**
 * The provider may accept the message later (timeout, network error, rate limit, 5xx from an HTTP API,
 * 4xx from SMTP). The message is retried (5 s, 30 s, 2 min), then sent to the .dlq.
 */
export class TemporaryDeliveryError extends DeliveryError {
  constructor(reason: string, message = reason, options?: { cause?: unknown }) {
    super(reason, message, options);
  }
}
