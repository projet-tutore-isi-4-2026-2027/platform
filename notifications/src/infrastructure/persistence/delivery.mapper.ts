import type { DeliveryRecord } from '../../application/delivery/delivery-record.js';
import { DeliveryOrmEntity } from './entities/delivery.orm-entity.js';
import { InboxMessageOrmEntity } from './entities/inbox-message.orm-entity.js';

/** Application record -> persistence models (the application never sees the ORM entities). */
export const DeliveryMapper = {
  toDeliveryEntity(
    record: DeliveryRecord,
    createdAt: Date,
  ): Omit<DeliveryOrmEntity, 'id'> {
    return {
      eventId: record.eventId,
      channel: record.channel,
      template: record.template,
      locale: record.locale,
      recipientMasked: record.recipientMasked,
      status: record.status,
      attemptCount: record.attemptCount,
      providerMessageId: record.providerMessageId,
      lastError: record.lastError,
      sentAt: record.sentAt,
      createdAt,
    };
  },

  toInboxEntity(
    record: DeliveryRecord,
    processedAt: Date,
  ): InboxMessageOrmEntity {
    return {
      eventId: record.eventId,
      eventType: record.eventType,
      receivedAt: record.receivedAt,
      processedAt,
    };
  },
};
