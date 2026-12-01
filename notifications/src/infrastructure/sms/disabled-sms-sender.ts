import { Logger } from '@nestjs/common';
import { PermanentDeliveryError } from '../../application/ports/delivery-errors.js';
import {
  SmsSender,
  type SendReceipt,
} from '../../application/ports/sms-sender.port.js';

/**
 * SMS_PROVIDER=disabled: no provider is plugged yet. Nothing leaves the service; the delivery is recorded
 * as FAILED (SMS_PROVIDER_DISABLED) so that the history shows it, and the message is not retried.
 */
export class DisabledSmsSender extends SmsSender {
  readonly name = 'disabled';
  private readonly logger = new Logger(DisabledSmsSender.name);

  async send(): Promise<SendReceipt> {
    this.logger.warn(
      'No SMS provider configured (SMS_PROVIDER=disabled): SMS not sent',
    );
    throw new PermanentDeliveryError(
      'SMS_PROVIDER_DISABLED',
      'No SMS provider configured',
    );
  }
}
