import nodemailer, { type Transporter } from 'nodemailer';
import {
  PermanentDeliveryError,
  TemporaryDeliveryError,
} from '../../application/ports/delivery-errors.js';
import {
  EmailSender,
  type EmailMessage,
} from '../../application/ports/email-sender.port.js';
import type { SendReceipt } from '../../application/ports/sms-sender.port.js';

export interface SmtpSettings {
  readonly host: string;
  readonly port: number;
  readonly secure: boolean;
  readonly user: string | undefined;
  readonly password: string | undefined;
  readonly from: string;
}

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
 * E-mails over SMTP: Mailpit locally (localhost:1025), Brevo in production (smtp-relay.brevo.com:587,
 * login + SMTP key from the Brevo account). Text and HTML parts are both sent.
 */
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
      throw SmtpEmailSender.classify(error);
    }
  }

  /**
   * SMTP replies: 5xx = permanent (550 mailbox unavailable...), 4xx = temporary.
   * Exception: 535 (authentication failed) is a configuration problem; it is retried and then lands
   * in the .dlq, where it is visible, rather than being silently recorded as FAILED.
   */
  static classify(error: unknown): Error {
    if (
      error instanceof PermanentDeliveryError ||
      error instanceof TemporaryDeliveryError
    )
      return error;
    const err = error as { code?: string; responseCode?: number };
    if (err.responseCode === 535)
      return new TemporaryDeliveryError(
        'SMTP_AUTH_FAILED',
        'SMTP authentication failed',
        { cause: error },
      );
    if (err.responseCode && err.responseCode >= 500) {
      return new PermanentDeliveryError(
        `SMTP_${err.responseCode}`,
        'Rejected by the SMTP server',
        { cause: error },
      );
    }
    if (err.responseCode && err.responseCode >= 400) {
      return new TemporaryDeliveryError(
        `SMTP_${err.responseCode}`,
        'Temporary SMTP failure',
        { cause: error },
      );
    }
    if (err.code && NETWORK_ERRORS.has(err.code)) {
      return new TemporaryDeliveryError(
        `SMTP_${err.code}`,
        'SMTP server unreachable',
        { cause: error },
      );
    }
    return new TemporaryDeliveryError('SMTP_UNKNOWN', 'Unknown SMTP failure', {
      cause: error,
    });
  }
}
