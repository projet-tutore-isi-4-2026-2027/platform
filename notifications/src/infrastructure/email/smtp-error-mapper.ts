import { DeliveryError } from '../../application/errors/delivery.error.js';
import { PermanentDeliveryError } from '../../application/errors/permanent-delivery.error.js';
import { TemporaryDeliveryError } from '../../application/errors/temporary-delivery.error.js';

/** Network errors raised by nodemailer before the server answered: always worth a retry. */
const NETWORK_ERRORS = new Set([
  'ECONNECTION',
  'ETIMEDOUT',
  'ESOCKET',
  'EDNS',
  'ECONNREFUSED',
  'ECONNRESET',
]);

/**
 * Translates an SMTP / nodemailer error into the error contract of the senders.
 * SMTP replies: 5xx = permanent (550 mailbox unavailable...), 4xx = temporary.
 * Exception: 535 (authentication failed) is a configuration problem; it is retried and lands in the
 * .dlq, where it is visible, instead of being silently recorded as FAILED.
 */
export function toDeliveryError(error: unknown): DeliveryError {
  if (error instanceof DeliveryError) return error;
  const { code, responseCode } = error as {
    code?: string;
    responseCode?: number;
  };

  if (responseCode === 535)
    return new TemporaryDeliveryError(
      'SMTP_AUTH_FAILED',
      'SMTP authentication failed',
      { cause: error },
    );
  if (responseCode !== undefined && responseCode >= 500) {
    return new PermanentDeliveryError(
      `SMTP_${responseCode}`,
      'Rejected by the SMTP server',
      { cause: error },
    );
  }
  if (responseCode !== undefined && responseCode >= 400) {
    return new TemporaryDeliveryError(
      `SMTP_${responseCode}`,
      'Temporary SMTP failure',
      { cause: error },
    );
  }
  if (code && NETWORK_ERRORS.has(code)) {
    return new TemporaryDeliveryError(
      `SMTP_${code}`,
      'SMTP server unreachable',
      { cause: error },
    );
  }
  return new TemporaryDeliveryError('SMTP_UNKNOWN', 'Unknown SMTP failure', {
    cause: error,
  });
}
