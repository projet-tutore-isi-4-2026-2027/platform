import { Injectable, Logger } from '@nestjs/common';
import { maskRecipient } from './recipient-mask.js';
import type { Channel, Locale } from './notification.js';
import { Clock } from './ports/clock.port.js';
import { PermanentDeliveryError } from './ports/delivery-errors.js';
import {
  DeliveryStore,
  type DeliveryRecord,
} from './ports/delivery-store.port.js';
import { EmailSender } from './ports/email-sender.port.js';
import { SmsSender, type SendReceipt } from './ports/sms-sender.port.js';
import {
  TemplateRenderer,
  type RenderedMessage,
} from './ports/template-renderer.port.js';

/** What a consumer asks: send this template to this recipient, once per eventId. */
export interface SendNotificationCommand {
  readonly eventId: string;
  readonly eventType: string;
  readonly correlationId: string | null;
  readonly channel: Channel;
  readonly recipient: string;
  readonly template: string;
  readonly locale: Locale;
  /** After this instant the message is useless (expired code): it is not sent. */
  readonly expiresAt: Date | null;
  readonly variables: Readonly<Record<string, string>>;
  /** 1 for the first delivery of the message, then 2, 3... after each retry. */
  readonly attempt: number;
}

export type SendOutcome = 'SENT' | 'FAILED' | 'EXPIRED' | 'DUPLICATE';

/**
 * Sends one notification (auth spec, section 8):
 *  - same eventId twice: ignored (inbox);
 *  - expiresAt already passed: not sent, status EXPIRED;
 *  - permanent provider failure: status FAILED, no retry;
 *  - temporary provider failure: the error is rethrown, the consumer retries the message later.
 * The delivery line never contains the code, the link nor the text.
 */
@Injectable()
export class SendNotificationUseCase {
  private readonly logger = new Logger(SendNotificationUseCase.name);

  constructor(
    private readonly store: DeliveryStore,
    private readonly renderer: TemplateRenderer,
    private readonly sms: SmsSender,
    private readonly email: EmailSender,
    private readonly clock: Clock,
  ) {}

  execute(command: SendNotificationCommand): Promise<SendOutcome> {
    return this.store.runExclusively(command.eventId, () =>
      this.process(command),
    );
  }

  private async process(
    command: SendNotificationCommand,
  ): Promise<SendOutcome> {
    const context = `event=${command.eventId} correlationId=${command.correlationId ?? '-'}`;

    if (await this.store.isProcessed(command.eventId)) {
      this.logger.log(`${context} already processed: ignored`);
      return 'DUPLICATE';
    }

    const receivedAt = this.clock.now();
    if (
      command.expiresAt &&
      command.expiresAt.getTime() <= receivedAt.getTime()
    ) {
      await this.save(
        command,
        command.locale,
        'EXPIRED',
        null,
        null,
        null,
        receivedAt,
      );
      this.logger.warn(
        `${context} ${command.template} expired before sending: not sent`,
      );
      return 'EXPIRED';
    }

    const variables = {
      ...command.variables,
      ...this.expiryVariables(command.expiresAt, receivedAt),
    };
    // TemplateNotFoundError propagates: programming error, the consumer sends the message to the .dlq
    const rendered = await this.renderer.render(
      command.template,
      command.channel,
      command.locale,
      variables,
    );

    try {
      const receipt = await this.deliver(command, rendered);
      await this.save(
        command,
        rendered.locale,
        'SENT',
        receipt.providerMessageId,
        null,
        this.clock.now(),
        receivedAt,
      );
      this.logger.log(
        `${context} ${command.template} sent by ${command.channel} to ${maskRecipient(command.channel, command.recipient)}`,
      );
      return 'SENT';
    } catch (error) {
      if (!(error instanceof PermanentDeliveryError)) throw error; // temporary: retried by the consumer
      await this.save(
        command,
        rendered.locale,
        'FAILED',
        null,
        error.reason,
        null,
        receivedAt,
      );
      this.logger.warn(
        `${context} ${command.template} permanently failed (${error.reason})`,
      );
      return 'FAILED';
    }
  }

  private deliver(
    command: SendNotificationCommand,
    rendered: RenderedMessage,
  ): Promise<SendReceipt> {
    if (rendered.channel === 'SMS') {
      return this.sms.send({
        to: command.recipient,
        text: rendered.text,
        reference: command.eventId,
      });
    }
    return this.email.send({
      to: command.recipient,
      subject: rendered.subject,
      text: rendered.text,
      html: rendered.html,
      reference: command.eventId,
    });
  }

  /** {expiresInMinutes}: remaining validity, rounded up (a 5-minute code received 10 s later still says 5). */
  private expiryVariables(
    expiresAt: Date | null,
    now: Date,
  ): Record<string, string> {
    if (!expiresAt) return {};
    const minutes = Math.max(
      1,
      Math.ceil((expiresAt.getTime() - now.getTime()) / 60_000),
    );
    return { expiresInMinutes: String(minutes) };
  }

  private async save(
    command: SendNotificationCommand,
    locale: Locale,
    status: DeliveryRecord['status'],
    providerMessageId: string | null,
    lastError: string | null,
    sentAt: Date | null,
    receivedAt: Date,
  ): Promise<void> {
    await this.store.record({
      eventId: command.eventId,
      eventType: command.eventType,
      channel: command.channel,
      template: command.template,
      locale,
      recipientMasked: maskRecipient(command.channel, command.recipient),
      status,
      attemptCount: command.attempt,
      providerMessageId,
      lastError,
      sentAt,
      receivedAt,
    });
  }
}
