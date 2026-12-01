import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Clock } from '../application/ports/clock.port.js';
import { DeliveryStore } from '../application/ports/delivery-store.port.js';
import { EmailSender } from '../application/ports/email-sender.port.js';
import { SmsSender } from '../application/ports/sms-sender.port.js';
import { TemplateRenderer } from '../application/ports/template-renderer.port.js';
import { SendNotificationUseCase } from '../application/send-notification.use-case.js';
import { SystemClock } from '../infrastructure/clock/system-clock.js';
import { SmtpEmailSender } from '../infrastructure/email/smtp-email-sender.js';
import { TypeOrmDeliveryStore } from '../infrastructure/persistence/typeorm-delivery-store.js';
import { ConsoleSmsSender } from '../infrastructure/sms/console-sms-sender.js';
import { DisabledSmsSender } from '../infrastructure/sms/disabled-sms-sender.js';
import { FileTemplateRenderer } from '../infrastructure/templates/file-template-renderer.js';
import { HealthController } from '../presentation/http/health.controller.js';
import { IdentityEventsConsumer } from '../presentation/messaging/identity-events.consumer.js';
import { APP_CONFIG, type AppConfig } from './config.js';
import { dataSourceOptions } from './database.js';

/** Assembly: each port of the application is bound to its adapter here, and nowhere else. */
@Module({})
export class AppModule {
  static register(config: AppConfig) {
    return {
      module: AppModule,
      imports: [TypeOrmModule.forRoot(dataSourceOptions(config))],
      controllers: [HealthController],
      providers: [
        { provide: APP_CONFIG, useValue: config },
        { provide: Clock, useClass: SystemClock },
        {
          provide: DeliveryStore,
          useFactory: (dataSource: DataSource) =>
            new TypeOrmDeliveryStore(dataSource),
          inject: [DataSource],
        },
        {
          provide: TemplateRenderer,
          useFactory: () => new FileTemplateRenderer(config.TEMPLATES_DIR),
        },
        {
          // To plug a real SMS provider: add its adapter here (see application/ports/sms-sender.port.ts)
          provide: SmsSender,
          useFactory: () =>
            config.SMS_PROVIDER === 'console'
              ? new ConsoleSmsSender()
              : new DisabledSmsSender(),
        },
        {
          provide: EmailSender,
          useFactory: () =>
            new SmtpEmailSender({
              host: config.SMTP_HOST,
              port: config.SMTP_PORT,
              secure: config.SMTP_SECURE,
              user: config.SMTP_USER,
              password: config.SMTP_PASSWORD,
              from: config.SMTP_FROM,
            }),
        },
        SendNotificationUseCase,
        {
          provide: IdentityEventsConsumer,
          useFactory: (useCase: SendNotificationUseCase) =>
            new IdentityEventsConsumer(config.RABBITMQ_URL, useCase),
          inject: [SendNotificationUseCase],
        },
      ],
    };
  }
}
