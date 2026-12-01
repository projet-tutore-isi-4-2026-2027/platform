import type { EmailMessage } from '../../src/application/ports/email-sender.port.js';
import { EmailSender } from '../../src/application/ports/email-sender.port.js';
import type { SendReceipt } from '../../src/application/ports/send-receipt.js';
import {
  SmsSender,
  type SmsMessage,
} from '../../src/application/ports/sms-sender.port.js';

export class FakeSmsSender extends SmsSender {
  readonly name = 'fake';
  readonly sent: SmsMessage[] = [];
  failWith?: Error;

  async send(message: SmsMessage): Promise<SendReceipt> {
    if (this.failWith) throw this.failWith;
    this.sent.push(message);
    return { providerMessageId: `sms-${this.sent.length}` };
  }
}

export class FakeEmailSender extends EmailSender {
  readonly name = 'fake';
  readonly sent: EmailMessage[] = [];
  failWith?: Error;

  async send(message: EmailMessage): Promise<SendReceipt> {
    if (this.failWith) throw this.failWith;
    this.sent.push(message);
    return { providerMessageId: `mail-${this.sent.length}` };
  }
}
