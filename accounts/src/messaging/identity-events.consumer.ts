import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import amqp, { AmqpConnectionManager, ChannelWrapper } from 'amqp-connection-manager';
import type { ConfirmChannel, ConsumeMessage } from 'amqplib';
import { IdentityEventsHandler } from './identity-events.handler.js';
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

@Injectable()
export class IdentityEventsConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(IdentityEventsConsumer.name);
  private connection?: AmqpConnectionManager;
  private channel?: ChannelWrapper;

  constructor(
    private readonly config: ConfigService,
    private readonly handler: IdentityEventsHandler,
  ) {}

  onModuleInit(): void {
    const url = this.config.get<string>('RABBITMQ_URL');
    if (!url) {
      this.logger.warn("RABBITMQ_URL absente : le consommateur d'événements est désactivé");
      return;
    }

    this.connection = amqp.connect([url]);
    this.connection.on('connect', () => this.logger.log('Connecté à RabbitMQ'));
    this.connection.on('disconnect', ({ err }) =>
      this.logger.warn(`Connexion à RabbitMQ perdue : ${err?.message ?? 'inconnue'}`),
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
    await channel.bindQueue(IDENTITY_QUEUE, IDENTITY_EXCHANGE, IDENTITY_BINDING_KEY);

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
    try {
      const event = parseIdentityEvent(message.content);
      if (event) {
        await this.handler.handle(event);
      } else {
        this.logger.warn("Type d'événement inconnu : ignoré");
      }
      this.channel!.ack(message); // acquittement APRÈS le traitement
    } catch (error) {
      try {
        if (error instanceof InvalidEventError) {
          await this.sendToDeadLetter(message, error.message);
        } else {
          await this.retryLater(message, error as Error);
        }
        this.channel!.ack(message); // le message a été confié à une autre file
      } catch (publishError) {
        // Impossible de le confier à une autre file : on le remet dans la file principale
        this.logger.error(`Republication impossible : ${(publishError as Error).message}`);
        this.channel!.nack(message, false, true);
      }
    }
  }

  private async retryLater(message: ConsumeMessage, error: Error): Promise<void> {
    const attempt = Number(message.properties.headers?.['x-attempt'] ?? 0);
    const id = message.properties.messageId ?? '?';

    if (attempt >= RETRY_QUEUES.length) {
      this.logger.error(`Événement ${id} : échec définitif après ${attempt} reprises (${error.message})`);
      await this.sendToDeadLetter(message, error.message);
      return;
    }

    const retry = RETRY_QUEUES[attempt];
    this.logger.warn(
      `Événement ${id} : échec (${error.message}), reprise ${attempt + 1}/${RETRY_QUEUES.length} dans ${retry.delayMs / 1000} s`,
    );
    await this.channel!.sendToQueue(retry.name, message.content, {
      persistent: true,
      contentType: 'application/json',
      messageId: message.properties.messageId,
      headers: { ...message.properties.headers, 'x-attempt': attempt + 1, 'x-last-error': error.message.slice(0, 500) },
    });
  }

  private async sendToDeadLetter(message: ConsumeMessage, reason: string): Promise<void> {
    this.logger.error(`Événement ${message.properties.messageId ?? '?'} envoyé en file .dlq : ${reason}`);
    await this.channel!.sendToQueue(DEAD_LETTER_QUEUE, message.content, {
      persistent: true,
      contentType: 'application/json',
      messageId: message.properties.messageId,
      headers: { ...message.properties.headers, 'x-error': reason.slice(0, 500) },
    });
  }
}