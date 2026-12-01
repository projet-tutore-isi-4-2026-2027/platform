import { Logger } from '@nestjs/common';
import type { SendReceipt } from '../../application/ports/send-receipt.js';
import {
  SmsSender,
  type SmsMessage,
} from '../../application/ports/sms-sender.port.js';

/**
 * SMS_PROVIDER=console, local development only (refused at start-up unless NODE_ENV=development).
 * Writes the SMS, code included, in the logs: the only exception to "never a code in the logs"
 * (architecture 19.7, auth spec 8).
 */
export class ConsoleSmsSender extends SmsSender {
  readonly name = 'console';
  private readonly logger = new Logger(ConsoleSmsSender.name);

  async send(message: SmsMessage): Promise<SendReceipt> {
    this.logger.log(`[DEV SMS] to ${message.to}: ${message.text}`);
    return { providerMessageId: `console-${message.reference}` };
  }
}
