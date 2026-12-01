import type { Channel } from '../common/channel.js';
import type { Locale } from '../common/locale.js';

export type DeliveryStatus = 'SENT' | 'FAILED' | 'EXPIRED';

/** One line of the history (table deliveries). Never the code, the link nor the text that was sent. */
export interface DeliveryRecord {
  readonly eventId: string;
  readonly eventType: string;
  readonly channel: Channel;
  readonly template: string;
  readonly locale: Locale;
  readonly recipientMasked: string;
  readonly status: DeliveryStatus;
  readonly attemptCount: number;
  readonly providerMessageId: string | null;
  readonly lastError: string | null;
  readonly sentAt: Date | null;
  readonly receivedAt: Date;
}
