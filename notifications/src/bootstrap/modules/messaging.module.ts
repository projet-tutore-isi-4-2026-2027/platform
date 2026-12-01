import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { HealthController } from '../../presentation/http/health.controller.js';
import { IdentityEventsConsumer } from '../../presentation/messaging/identity-events.consumer.js';
import { IdentityEventsDispatcher } from '../../presentation/messaging/identity-events.dispatcher.js';
import { RabbitMqConnection } from '../../presentation/messaging/rabbitmq/rabbitmq.connection.js';
import { APP_CONFIG } from '../config/app-config.module.js';
import type { AppConfig } from '../config/env.schema.js';

/** Presentation layer: RabbitMQ consumer (entry point of the use cases) and health routes. */
@Module({
  imports: [CqrsModule],
  controllers: [HealthController],
  providers: [
    {
      provide: RabbitMqConnection,
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) =>
        new RabbitMqConnection(config.RABBITMQ_URL),
    },
    IdentityEventsDispatcher,
    IdentityEventsConsumer,
  ],
})
export class MessagingModule {}
