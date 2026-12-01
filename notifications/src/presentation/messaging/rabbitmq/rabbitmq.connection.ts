import { Logger, type OnModuleDestroy } from '@nestjs/common';
import amqp, {
  type AmqpConnectionManager,
  type ChannelWrapper,
} from 'amqp-connection-manager';
import type { ConfirmChannel } from 'amqplib';

/** Connection to RabbitMQ, reconnected automatically. The setup of each channel is replayed after a reconnection. */
export class RabbitMqConnection implements OnModuleDestroy {
  private readonly logger = new Logger(RabbitMqConnection.name);
  private readonly connection: AmqpConnectionManager;

  constructor(url: string) {
    this.connection = amqp.connect([url]);
    this.connection.on('connect', () =>
      this.logger.log('Connected to RabbitMQ'),
    );
    this.connection.on('disconnect', ({ err }) =>
      this.logger.warn(
        `RabbitMQ connection lost: ${err?.message ?? 'unknown reason'}`,
      ),
    );
  }

  isConnected(): boolean {
    return this.connection.isConnected();
  }

  createChannel(
    setup: (channel: ConfirmChannel) => Promise<void>,
  ): ChannelWrapper {
    return this.connection.createChannel({ setup });
  }

  async onModuleDestroy(): Promise<void> {
    await this.connection.close();
  }
}
