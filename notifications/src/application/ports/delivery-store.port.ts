import type { Channel, DeliveryStatus, Locale } from '../notification.js';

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

/**
 * Inbox + history. `record` writes the delivery AND marks the event as processed in the inbox,
 * in one transaction: an event that has a delivery line is never sent again.
 */
export abstract class DeliveryStore {
  /**
   * Runs `work` while holding an exclusive lock on this eventId, shared by every instance of the service.
   * Two copies of the same message received at the same time are processed one after the other,
   * so the second one sees the first as processed and sends nothing.
   */
  abstract runExclusively<T>(
    eventId: string,
    work: () => Promise<T>,
  ): Promise<T>;

  abstract isProcessed(eventId: string): Promise<boolean>;

  /** @returns false if the event had already been recorded (concurrent duplicate): nothing is written. */
  abstract record(delivery: DeliveryRecord): Promise<boolean>;
}
