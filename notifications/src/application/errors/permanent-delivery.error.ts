import { DeliveryError } from './delivery.error.js';

/**
 * Retrying will never work (recipient refused, invalid number, no provider configured).
 * The delivery is recorded as FAILED and the message is acknowledged.
 */
export class PermanentDeliveryError extends DeliveryError {
  constructor(reason: string, message = reason, options?: { cause?: unknown }) {
    super(reason, message, options);
  }
}
