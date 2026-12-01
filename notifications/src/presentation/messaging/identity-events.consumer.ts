import {
  Injectable,
  Logger,
  type OnApplicationBootstrap,
  type OnModuleDestroy,
} from '@nestjs/common';
import type { ChannelWrapper } from 'amqp-connection-manager';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import { IdentityEventsDispatcher } from './identity-events.dispatcher.js';
import { decideOnFailure } from './rabbitmq/failure-policy.js';
import {
  declareTopology,
  NOTIFICATIONS_QUEUE,
} from './rabbitmq/identity-events.topology.js';
import { RabbitMqConnection } from './rabbitmq/rabbitmq.connection.js';

/**
 * Listens to notifications.identity-events: durable queue, persistent messages, ack AFTER processing.
 * On failure, the message is copied to the queue chosen by the failure policy, then acknowledged.
 */
@Injectable()
export class IdentityEventsConsumer
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(IdentityEventsConsumer.name);
  private channel?: ChannelWrapper;

  constructor(
    private readonly connection: RabbitMqConnection,
    private readonly dispatcher: IdentityEventsDispatcher,
  ) {}

  onApplicationBootstrap(): void {
    this.channel = this.connection.createChannel((channel) =>
      this.listen(channel),
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
  }

  private async listen(channel: ConfirmChannel): Promise<void> {
    await declareTopology(channel);
    await channel.prefetch(5);
    await channel.consume(NOTIFICATIONS_QUEUE, (message) => {
      if (message) void this.onMessage(message);
    });
  }

  private async onMessage(message: ConsumeMessage): Promise<void> {
    const retries = Number(message.properties.headers?.['x-attempt'] ?? 0);
    try {
      await this.dispatcher.dispatch(message.content, retries + 1);
      this.channel!.ack(message);
    } catch (error) {
      await this.handOver(message, error as Error, retries);
    }
  }

  private async handOver(
    message: ConsumeMessage,
    error: Error,
    retries: number,
  ): Promise<void> {
    const decision = decideOnFailure(error, retries);
    const id = message.properties.messageId ?? '?';
    try {
      await this.channel!.sendToQueue(decision.queue, message.content, {
        persistent: true,
        contentType: 'application/json',
        messageId: message.properties.messageId,
        type: message.properties.type,
        correlationId: message.properties.correlationId,
        headers: { ...message.properties.headers, ...decision.headers },
      });
      this.channel!.ack(message);
      if (decision.retry)
        this.logger.warn(
          `Message ${id} failed (${error.message}), moved to ${decision.queue}`,
        );
      else
        this.logger.error(
          `Message ${id} sent to ${decision.queue}: ${error.message}`,
        );
    } catch (publishError) {
      this.logger.error(
        `Cannot move message ${id}: ${(publishError as Error).message}`,
      );
      this.channel!.nack(message, false, true); // back to the main queue
    }
  }
}
