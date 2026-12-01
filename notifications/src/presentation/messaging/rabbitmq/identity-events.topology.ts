import type { ConfirmChannel } from 'amqplib';
import { CONSUMED_EVENT_TYPES } from '../identity-event.mapper.js';

/** Exchange published by identity (architecture 21.2: one topic exchange per producer). */
export const IDENTITY_EXCHANGE = 'identity.events';
/** Queue of this service (architecture 21.2: <consumer>.<producer>-events). */
export const NOTIFICATIONS_QUEUE = 'notifications.identity-events';
export const DEAD_LETTER_QUEUE = `${NOTIFICATIONS_QUEUE}.dlq`;

/** Delay queues (auth spec 8): a failed message waits there (TTL), then goes back to the main queue. */
export const RETRY_QUEUES = [
  { name: `${NOTIFICATIONS_QUEUE}.retry.5s`, delayMs: 5_000 },
  { name: `${NOTIFICATIONS_QUEUE}.retry.30s`, delayMs: 30_000 },
  { name: `${NOTIFICATIONS_QUEUE}.retry.2m`, delayMs: 120_000 },
] as const;

/** Declares everything the service needs. Idempotent: replayed after every reconnection. */
export async function declareTopology(channel: ConfirmChannel): Promise<void> {
  await channel.assertExchange(IDENTITY_EXCHANGE, 'topic', { durable: true });
  await channel.assertQueue(NOTIFICATIONS_QUEUE, { durable: true });
  for (const eventType of CONSUMED_EVENT_TYPES) {
    await channel.bindQueue(NOTIFICATIONS_QUEUE, IDENTITY_EXCHANGE, eventType);
  }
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
}
