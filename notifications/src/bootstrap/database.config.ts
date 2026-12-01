import type { DataSourceOptions } from 'typeorm';
import { DeliveryOrmEntity } from '../infrastructure/persistence/entities/delivery.orm-entity.js';
import { InboxMessageOrmEntity } from '../infrastructure/persistence/entities/inbox-message.orm-entity.js';
import { CreateNotificationsSchema1796083300000 } from '../infrastructure/persistence/migrations/1796083300000-CreateNotificationsSchema.js';
import type { AppConfig } from './config/env.schema.js';

/** Dedicated database, schema notifications. The ORM never generates the schema (architecture 19.9). */
export function databaseConfig(config: AppConfig): DataSourceOptions {
  return {
    type: 'postgres',
    host: config.DB_HOST,
    port: config.DB_PORT,
    database: config.DB_NAME,
    username: config.DB_USER,
    password: config.DB_PASSWORD,
    entities: [DeliveryOrmEntity, InboxMessageOrmEntity],
    migrations: [CreateNotificationsSchema1796083300000],
    migrationsTableName: 'migrations',
    migrationsRun: config.DB_MIGRATIONS_RUN,
    synchronize: false,
  };
}
