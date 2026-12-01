import { DataSource, IsNull, Not } from 'typeorm';
import type { DeliveryRecord } from '../../application/delivery/delivery-record.js';
import { DeliveryRepository } from '../../application/ports/delivery-repository.port.js';
import { DeliveryMapper } from './delivery.mapper.js';
import { DeliveryOrmEntity } from './entities/delivery.orm-entity.js';
import { InboxMessageOrmEntity } from './entities/inbox-message.orm-entity.js';

export class TypeOrmDeliveryRepository extends DeliveryRepository {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  isProcessed(eventId: string): Promise<boolean> {
    return this.dataSource
      .getRepository(InboxMessageOrmEntity)
      .exists({ where: { eventId, processedAt: Not(IsNull()) } });
  }

  async save(record: DeliveryRecord): Promise<void> {
    await this.dataSource.transaction(async (em) => {
      const now = new Date();
      await em.insert(
        InboxMessageOrmEntity,
        DeliveryMapper.toInboxEntity(record, now),
      );
      await em.insert(
        DeliveryOrmEntity,
        DeliveryMapper.toDeliveryEntity(record, now),
      );
    });
  }
}
