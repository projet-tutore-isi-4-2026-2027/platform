import type { DeliveryRecord } from '../delivery/delivery-record.js';

/** Inbox + history (tables inbox and deliveries). */
export abstract class DeliveryRepository {
  /** True once a delivery line exists for this event. */
  abstract isProcessed(eventId: string): Promise<boolean>;

  /** Writes the delivery AND marks the event as processed in the inbox, in one transaction. */
  abstract save(record: DeliveryRecord): Promise<void>;
}
