import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ConfigService } from '@nestjs/config';
import amqp, {
  AmqpConnectionManager,
  ChannelWrapper,
} from 'amqp-connection-manager';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import pino, { type Logger as PinoLogger } from 'pino';
import { AnonymizeAccountCommand } from '../../application/commands/anonymize-account.command.js';
import { CreateAccountFromIdentityCommand } from '../../application/commands/create-account-from-identity.command.js';
import { UpdateAccountIdentityCommand } from '../../application/commands/identity-account.commands.js';
import { InboxService } from '../../infrastructure/messaging/inbox.service.js';
import { AccountStatus } from '../../domain/model/account-status.enum.js';
import {
  IDENTITY_BINDING_KEY,
  IDENTITY_EXCHANGE,
  IDENTITY_QUEUE,
  InvalidEventError,
  parseIdentityEvent,
} from './identity-events.js';

const DEAD_LETTER_QUEUE = `${IDENTITY_QUEUE}.dlq`;

// Files d'attente avec délai : un message y reste (TTL) puis revient dans la file principale
const RETRY_QUEUES = [
  { name: `${IDENTITY_QUEUE}.retry.5s`, delayMs: 5_000 },
  { name: `${IDENTITY_QUEUE}.retry.30s`, delayMs: 30_000 },
  { name: `${IDENTITY_QUEUE}.retry.2m`, delayMs: 120_000 },
];

const jsonLogger = pino({ name: 'accounts.identity-events' });

@Injectable()
export class IdentityEventsConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IdentityEventsConsumer.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;

  constructor(
    private readonly config: ConfigService,
    private readonly commandBus: CommandBus,
    private readonly inbox: InboxService,
  ) {}

  onModuleInit(): void {
    const url = this.config.get<string>('RABBITMQ_URL');
    if (!url) {
      this.logger.warn(
        "RABBITMQ_URL absente : le consommateur d'événements est désactivé",
      );
      return;
    }

    this.connection = amqp.connect([url]);
    this.connection.on('connect', () =>
      jsonLogger.info('Connected to RabbitMQ'),
    );
    this.connection.on('disconnect', ({ err }) =>
      jsonLogger.warn({ err }, 'RabbitMQ connection lost'),
    );

    // « setup » est rejoué à chaque (re)connexion
    this.channel = this.connection.createChannel({
      setup: (channel: ConfirmChannel) => this.setup(channel),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  // Déclare tout ce dont on a besoin, puis commence à écouter
  private async setup(channel: ConfirmChannel): Promise<void> {
    await channel.assertExchange(IDENTITY_EXCHANGE, 'topic', { durable: true });

    await channel.assertQueue(IDENTITY_QUEUE, { durable: true });
    await channel.bindQueue(
      IDENTITY_QUEUE,
      IDENTITY_EXCHANGE,
      IDENTITY_BINDING_KEY,
    );

    await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
    for (const retry of RETRY_QUEUES) {
      await channel.assertQueue(retry.name, {
        durable: true,
        arguments: {
          'x-message-ttl': retry.delayMs,
          'x-dead-letter-exchange': '',
          'x-dead-letter-routing-key': IDENTITY_QUEUE,
        },
      });
    }

    await channel.prefetch(10);
    await channel.consume(IDENTITY_QUEUE, (message) => {
      if (message) void this.onMessage(message);
    });
  }

  private async onMessage(message: ConsumeMessage): Promise<void> {
    const messageLogger = this.createMessageLogger(message.content);
    try {
      const { envelope, event } = parseIdentityEvent(message.content);
      const eventLogger = jsonLogger.child({
        correlationId: envelope.correlationId,
        eventId: envelope.eventId,
        eventType: envelope.eventType,
      });
      if (event) {
        if (await this.inbox.isProcessed(event.eventId)) {
          eventLogger.info('Duplicate event ignored');
        } else {
          await this.commandBus.execute(this.commandFor(event));
          await this.inbox.markProcessed(event.eventId, event.eventType);
          eventLogger.info('Identity event processed');
        }
      } else {
        eventLogger.warn('Unknown identity event ignored');
      }
      this.channel!.ack(message); // acquittement APRÈS le traitement
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      try {
        if (error instanceof InvalidEventError) {
          messageLogger.warn(
            { err: error },
            'Invalid identity event sent to dead-letter queue',
          );
          await this.sendToDeadLetter(message, error.message, messageLogger);
        } else {
          messageLogger.error(
            { err: error },
            'Identity event processing failed',
          );
          await this.retryLater(message, new Error(reason), messageLogger);
        }
        this.channel!.ack(message); // le message a été confié à une autre file
      } catch (publishError) {
        // Impossible de le confier à une autre file : on le remet dans la file principale
        messageLogger.error(
          { err: publishError },
          'Unable to republish identity event',
        );
        this.channel!.nack(message, false, true);
      }
    }
  }

  private commandFor(
    event: Exclude<ReturnType<typeof parseIdentityEvent>['event'], null>,
  ) {
    const { userId } = event.payload;
    switch (event.eventType) {
      case 'identity.user.registered':
        return new CreateAccountFromIdentityCommand(
          userId,
          event.payload.role,
          event.payload.locale,
          event.occurredAt,
        );
      case 'identity.user.deleted':
        return new AnonymizeAccountCommand(userId, event.occurredAt);
      case 'identity.user.suspended':
        return new UpdateAccountIdentityCommand(userId, event.occurredAt, {
          status: AccountStatus.SUSPENDED,
        });
      case 'identity.user.reactivated':
      case 'identity.user.deletion-cancelled':
        return new UpdateAccountIdentityCommand(userId, event.occurredAt, {
          status: AccountStatus.ACTIVE,
        });
      case 'identity.user.deletion-requested':
        return new UpdateAccountIdentityCommand(userId, event.occurredAt, {
          status: AccountStatus.PENDING_DELETION,
        });
      case 'identity.user.role-changed':
        return new UpdateAccountIdentityCommand(userId, event.occurredAt, {
          role: event.payload.role,
        });
    }
  }

  private createMessageLogger(content: Buffer): PinoLogger {
    try {
      const value: unknown = JSON.parse(content.toString('utf8'));
      if (typeof value === 'object' && value !== null) {
        const envelope = value as Record<string, unknown>;
        return jsonLogger.child({
          correlationId:
            typeof envelope.correlationId === 'string'
              ? envelope.correlationId
              : null,
          eventId:
            typeof envelope.eventId === 'string' ? envelope.eventId : undefined,
          eventType:
            typeof envelope.eventType === 'string'
              ? envelope.eventType
              : undefined,
        });
      }
    } catch {
      return jsonLogger.child({ correlationId: null });
    }
    return jsonLogger.child({ correlationId: null });
  }

  private async retryLater(
    message: ConsumeMessage,
    error: Error,
    logger: PinoLogger,
  ): Promise<void> {
    const attempt = Number(message.properties.headers?.['x-attempt'] ?? 0);
    const id = message.properties.messageId ?? '?';

    if (attempt >= RETRY_QUEUES.length) {
      logger.error(
        { eventId: id, attempt, err: error },
        'Identity event permanently failed',
      );
      await this.sendToDeadLetter(message, error.message, logger);
      return;
    }

    const retry = RETRY_QUEUES[attempt];
    logger.warn(
      { eventId: id, attempt: attempt + 1, delayMs: retry.delayMs, err: error },
      'Retrying identity event',
    );
    await this.channel!.sendToQueue(retry.name, message.content, {
      persistent: true,
      contentType: 'application/json',
      messageId: message.properties.messageId,
      headers: {
        ...message.properties.headers,
        'x-attempt': attempt + 1,
        'x-last-error': error.message.slice(0, 500),
      },
    });
  }

  private async sendToDeadLetter(
    message: ConsumeMessage,
    reason: string,
    logger = jsonLogger,
  ): Promise<void> {
    logger.error(
      { eventId: message.properties.messageId ?? '?', reason },
      'Identity event sent to dead-letter queue',
    );
    await this.channel!.sendToQueue(DEAD_LETTER_QUEUE, message.content, {
      persistent: true,
      contentType: 'application/json',
      messageId: message.properties.messageId,
      headers: {
        ...message.properties.headers,
        'x-error': reason.slice(0, 500),
      },
    });
  }
}
