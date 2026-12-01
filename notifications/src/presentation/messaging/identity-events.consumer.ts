import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import amqp, {
  type AmqpConnectionManager,
  type ChannelWrapper,
} from 'amqp-connection-manager';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import { TemplateNotFoundError } from '../../application/ports/template-renderer.port.js';
import { SendNotificationUseCase } from '../../application/send-notification.use-case.js';
import {
  IDENTITY_EXCHANGE,
  InvalidMessageError,
  NOTIFICATIONS_QUEUE,
  ROUTING_KEYS,
  toSendCommand,
} from './identity-events.js';

export const DEAD_LETTER_QUEUE = `${NOTIFICATIONS_QUEUE}.dlq`;

/** Delay queues (auth spec 8): a failed message waits there (TTL) then goes back to the main queue. */
export const RETRY_QUEUES = [
  { name: `${NOTIFICATIONS_QUEUE}.retry.5s`, delayMs: 5_000 },
  { name: `${NOTIFICATIONS_QUEUE}.retry.30s`, delayMs: 30_000 },
  { name: `${NOTIFICATIONS_QUEUE}.retry.2m`, delayMs: 120_000 },
] as const;

/**
 * Consumes notifications.identity-events. Durable queue, persistent messages, manual ack AFTER processing.
 * - success, FAILED, EXPIRED, duplicate: ack;
 * - temporary failure: copied to the next delay queue (x-attempt header), then .dlq after the 3rd retry;
 * - invalid message or missing template: straight to .dlq, never retried.
 */
@Injectable()
export class IdentityEventsConsumer
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(IdentityEventsConsumer.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;

  constructor(
    private readonly url: string,
    private readonly sendNotification: SendNotificationUseCase,
  ) {}

  isConnected(): boolean {
    return this.connection?.isConnected() ?? false;
  }

  onApplicationBootstrap(): void {
    this.connection = amqp.connect([this.url]);
    this.connection.on('connect', () =>
      this.logger.log('Connected to RabbitMQ'),
    );
    this.connection.on('disconnect', ({ err }) =>
      this.logger.warn(
        `RabbitMQ connection lost: ${err?.message ?? 'unknown reason'}`,
      ),
    );
    // setup is replayed after every (re)connection
    this.channel = this.connection.createChannel({
      setup: (channel: ConfirmChannel) => this.setup(channel),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }

  private async setup(channel: ConfirmChannel): Promise<void> {
    await channel.assertExchange(IDENTITY_EXCHANGE, 'topic', { durable: true });
    await channel.assertQueue(NOTIFICATIONS_QUEUE, { durable: true });
    for (const key of ROUTING_KEYS)
      await channel.bindQueue(NOTIFICATIONS_QUEUE, IDENTITY_EXCHANGE, key);

    await channel.assertQueue(DEAD_LETTER_QUEUE, { durable: true });
    for (const retry of RETRY_QUEUES) {
      await channel.assertQueue(retry.name, {
        durable: true,
        arguments: {
          'x-message-ttl': retry.delayMs,
          'x-dead-letter-exchange': '',
          'x-dead-letter-routing-key': NOTIFICATIONS_QUEUE,
        },
      });
    }

    await channel.prefetch(5);
    await channel.consume(NOTIFICATIONS_QUEUE, (message) => {
      if (message) void this.onMessage(message);
    });
  }

  /** Exposed for the tests. */
  async onMessage(message: ConsumeMessage): Promise<void> {
    const retries = Number(message.properties.headers?.['x-attempt'] ?? 0);
    try {
      const command = toSendCommand(message.content, retries + 1);
      if (command) {
        await this.sendNotification.execute(command);
      } else {
        this.logger.warn(
          `Unexpected event type ${String(message.properties.type ?? '?')}: ignored`,
        );
      }
      this.channel!.ack(message); // ack AFTER processing
    } catch (error) {
      await this.handleFailure(message, error as Error, retries);
    }
  }

  private async handleFailure(
    message: ConsumeMessage,
    error: Error,
    retries: number,
  ): Promise<void> {
    try {
      if (
        error instanceof InvalidMessageError ||
        error instanceof TemplateNotFoundError
      ) {
        await this.forward(DEAD_LETTER_QUEUE, message, {
          'x-error': error.message,
        });
        this.logger.error(
          `Message ${message.properties.messageId ?? '?'} sent to ${DEAD_LETTER_QUEUE}: ${error.message}`,
        );
      } else if (retries >= RETRY_QUEUES.length) {
        await this.forward(DEAD_LETTER_QUEUE, message, {
          'x-error': error.message,
          'x-attempt': retries,
        });
        this.logger.error(
          `Message ${message.properties.messageId ?? '?'} failed ${retries + 1} times, sent to ${DEAD_LETTER_QUEUE}: ${error.message}`,
        );
      } else {
        const retry = RETRY_QUEUES[retries];
        await this.forward(retry.name, message, {
          'x-attempt': retries + 1,
          'x-last-error': error.message,
        });
        this.logger.warn(
          `Message ${message.properties.messageId ?? '?'} failed (${error.message}), retry ${retries + 1}/${RETRY_QUEUES.length} in ${retry.delayMs / 1000} s`,
        );
      }
      this.channel!.ack(message); // handed over to another queue
    } catch (publishError) {
      // Cannot hand it over: put it back in the main queue
      this.logger.error(
        `Cannot republish the message: ${(publishError as Error).message}`,
      );
      this.channel!.nack(message, false, true);
    }
  }

  private async forward(
    queue: string,
    message: ConsumeMessage,
    headers: Record<string, unknown>,
  ): Promise<void> {
    const props = message.properties;
    await this.channel!.sendToQueue(queue, message.content, {
      persistent: true,
      contentType: 'application/json',
      messageId: props.messageId,
      type: props.type,
      correlationId: props.correlationId,
      headers: {
        ...props.headers,
        ...Object.fromEntries(
          Object.entries(headers).map(([k, v]) => [
            k,
            typeof v === 'string' ? v.slice(0, 500) : v,
          ]),
        ),
      },
    });
  }
}
