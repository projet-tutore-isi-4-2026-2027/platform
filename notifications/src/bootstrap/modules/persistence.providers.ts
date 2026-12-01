import type { Provider } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DeliveryRepository } from '../../application/ports/delivery-repository.port.js';
import { EventLock } from '../../application/ports/event-lock.port.js';
import { PostgresEventLock } from '../../infrastructure/persistence/postgres-event-lock.js';
import { TypeOrmDeliveryRepository } from '../../infrastructure/persistence/typeorm-delivery.repository.js';

/** DeliveryRepository and EventLock ports -> PostgreSQL adapters. */
export const PERSISTENCE_PROVIDERS: Provider[] = [
  {
    provide: DeliveryRepository,
    inject: [DataSource],
    useFactory: (dataSource: DataSource) =>
      new TypeOrmDeliveryRepository(dataSource),
  },
  {
    provide: EventLock,
    inject: [DataSource],
    useFactory: (dataSource: DataSource) => new PostgresEventLock(dataSource),
  },
];
