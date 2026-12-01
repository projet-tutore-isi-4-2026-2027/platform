import { DataSource, IsNull, Not } from 'typeorm';
import {
  DeliveryStore,
  type DeliveryRecord,
} from '../../application/ports/delivery-store.port.js';
import { DeliveryOrmEntity } from './delivery.orm-entity.js';
import { InboxMessageOrmEntity } from './inbox-message.orm-entity.js';

export class TypeOrmDeliveryStore extends DeliveryStore {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  /** PostgreSQL advisory lock on the eventId, held on one dedicated connection while `work` runs. */
  async runExclusively<T>(eventId: string, work: () => Promise<T>): Promise<T> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      await runner.query('SELECT pg_advisory_lock(hashtextextended($1, 0))', [
        eventId,
      ]);
      try {
        return await work();
      } finally {
        await runner.query(
          'SELECT pg_advisory_unlock(hashtextextended($1, 0))',
          [eventId],
        );
      }
    } finally {
      await runner.release();
    }
  }

  async isProcessed(eventId: string): Promise<boolean> {
    return this.dataSource
      .getRepository(InboxMessageOrmEntity)
      .exists({ where: { eventId, processedAt: Not(IsNull()) } });
  }

  async record(delivery: DeliveryRecord): Promise<boolean> {
    return this.dataSource.transaction(async (em) => {
      const now = new Date();
      // Inbox first: if another consumer already recorded this event, nothing is written
      const inserted = await em
        .createQueryBuilder()
        .insert()
        .into(InboxMessageOrmEntity)
        .values({
          eventId: delivery.eventId,
          eventType: delivery.eventType,
          receivedAt: delivery.receivedAt,
          processedAt: now,
        })
        .orIgnore()
        .returning('event_id')
        .execute();
      if ((inserted.raw as unknown[]).length === 0) return false;

      await em.insert(DeliveryOrmEntity, {
        eventId: delivery.eventId,
        channel: delivery.channel,
        template: delivery.template,
        locale: delivery.locale,
        recipientMasked: delivery.recipientMasked,
        status: delivery.status,
        attemptCount: delivery.attemptCount,
        providerMessageId: delivery.providerMessageId,
        lastError: delivery.lastError,
        sentAt: delivery.sentAt,
        createdAt: now,
      });
      return true;
    });
  }
}
