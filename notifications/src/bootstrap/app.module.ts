import { Module, type DynamicModule } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppConfigModule } from './config/app-config.module.js';
import type { AppConfig } from './config/env.schema.js';
import { databaseConfig } from './database.config.js';
import { MessagingModule } from './modules/messaging.module.js';
import { NotificationsModule } from './modules/notifications.module.js';

/** Root module: configuration, database, CommandBus, then the application and its entry points. */
@Module({})
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [
        AppConfigModule.forRoot(config),
        TypeOrmModule.forRoot(databaseConfig(config)),
        CqrsModule.forRoot(),
        NotificationsModule,
        MessagingModule,
      ],
    };
  }
}
