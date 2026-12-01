import nodemailer, { type Transporter } from 'nodemailer';
import { PermanentDeliveryError } from '../../application/errors/permanent-delivery.error.js';
import {
  EmailSender,
  type EmailMessage,
} from '../../application/ports/email-sender.port.js';
import type { SendReceipt } from '../../application/ports/send-receipt.js';
import { toDeliveryError } from './smtp-error-mapper.js';
import type { SmtpSettings } from './smtp-settings.js';

/** Sends the e-mails over SMTP, with their text AND HTML parts. */
export class SmtpEmailSender extends EmailSender {
  readonly name = 'smtp';
  private readonly transporter: Transporter;

  constructor(private readonly settings: SmtpSettings) {
    super();
    this.transporter = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      secure: settings.secure,
      auth: settings.user
        ? { user: settings.user, pass: settings.password ?? '' }
        : undefined,
      connectionTimeout: 10_000,
      greetingTimeout: 10_000,
      socketTimeout: 20_000,
    });
  }

  async send(message: EmailMessage): Promise<SendReceipt> {
    try {
      const info = await this.transporter.sendMail({
        from: this.settings.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        headers: { 'X-LightWay-Reference': message.reference },
      });
      if (info.rejected?.length) {
        throw new PermanentDeliveryError(
          'RECIPIENT_REJECTED',
          'Recipient rejected by the SMTP server',
        );
      }
      return { providerMessageId: info.messageId ?? null };
    } catch (error) {
      throw toDeliveryError(error);
    }
  }
}
