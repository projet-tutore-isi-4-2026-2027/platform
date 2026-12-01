import type { Channel } from '../common/channel.js';
import type { Locale } from '../common/locale.js';
import type { SendReceipt } from '../ports/send-receipt.js';
import type { DeliveryRecord, DeliveryStatus } from './delivery-record.js';
import { maskRecipient } from './recipient-mask.js';

export interface DeliveryRequest {
  readonly eventId: string;
  readonly eventType: string;
  readonly channel: Channel;
  readonly template: string;
  readonly locale: Locale;
  readonly recipient: string;
  /** 1 for the first delivery of the message, then 2, 3... after each retry. */
  readonly attempt: number;
  readonly receivedAt: Date;
}

/** One send in progress. Each ending builds the line of history to store (recipient masked, no content). */
export class Delivery {
  private constructor(private readonly request: DeliveryRequest) {}

  static start(request: DeliveryRequest): Delivery {
    return new Delivery(request);
  }

  get recipientMasked(): string {
    return maskRecipient(this.request.channel, this.request.recipient);
  }

  sent(
    receipt: SendReceipt,
    sentAt: Date,
    renderedLocale: Locale,
  ): DeliveryRecord {
    return this.record('SENT', {
      providerMessageId: receipt.providerMessageId,
      sentAt,
      locale: renderedLocale,
    });
  }

  failed(reason: string): DeliveryRecord {
    return this.record('FAILED', { lastError: reason });
  }

  expired(): DeliveryRecord {
    return this.record('EXPIRED', {});
  }

  private record(
    status: DeliveryStatus,
    details: {
      providerMessageId?: string | null;
      sentAt?: Date;
      lastError?: string;
      locale?: Locale;
    },
  ): DeliveryRecord {
    const r = this.request;
    return {
      eventId: r.eventId,
      eventType: r.eventType,
      channel: r.channel,
      template: r.template,
      locale: details.locale ?? r.locale,
      recipientMasked: this.recipientMasked,
      status,
      attemptCount: r.attempt,
      providerMessageId: details.providerMessageId ?? null,
      lastError: details.lastError ?? null,
      sentAt: details.sentAt ?? null,
      receivedAt: r.receivedAt,
    };
  }
}
