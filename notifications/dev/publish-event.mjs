// Publishes a fake identity event, to test the service without identity:
//   node dev/publish-event.mjs sms +237690123456 [fr|en]
//   node dev/publish-event.mjs email marie@example.com [fr|en]
import amqp from 'amqplib';
import { randomUUID } from 'node:crypto';

const [kind = 'sms', recipient = kind === 'sms' ? '+237690123456' : 'test@example.com', locale = 'fr'] = process.argv.slice(2);
const url = process.env.RABBITMQ_URL ?? 'amqp://lightway:lightway@localhost:5672';
const eventType = kind === 'sms' ? 'identity.verification-code.requested' : 'identity.email-verification.requested';
const code = String(Math.floor(100000 + Math.random() * 900000));
const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
const payload = kind === 'sms' ? { phoneNumber: recipient, code, expiresAt, locale } : { email: recipient, code, expiresAt, locale };

const envelope = {
  eventId: randomUUID(),
  eventType,
  eventVersion: 1,
  occurredAt: new Date().toISOString(),
  producer: 'identity',
  correlationId: randomUUID(),
  causationId: null,
  payload,
};

const connection = await amqp.connect(url);
const channel = await connection.createConfirmChannel();
await channel.assertExchange('identity.events', 'topic', { durable: true });
channel.publish('identity.events', eventType, Buffer.from(JSON.stringify(envelope)), {
  persistent: true,
  contentType: 'application/json',
  messageId: envelope.eventId,
  type: eventType,
  correlationId: envelope.correlationId,
});
await channel.waitForConfirms();
console.log(`Published ${eventType} ${envelope.eventId} (code ${code})`);
await connection.close();
