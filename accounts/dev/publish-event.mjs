// Publie un faux événement Identité et accès dans RabbitMQ, pour tester le service Comptes.
// Usage : npm run dev:publish -- <type> <userId> [clé=valeur ...] [--at=DATE_ISO] [--event-id=UUID] [--invalid]
import 'dotenv/config';
import amqp from 'amqplib';
import { randomUUID } from 'node:crypto';

const [eventType, userId, ...rest] = process.argv.slice(2);
if (!eventType || !userId) {
  console.error('Usage : npm run dev:publish -- identity.user.registered <userId> [role=ADMIN] [locale=en] [--at=ISO] [--event-id=UUID] [--invalid]');
  process.exit(1);
}

const options = {};
const extras = {};
for (const arg of rest) {
  if (arg === '--invalid') options.invalid = true;
  else if (arg.startsWith('--at=')) options.at = arg.slice(5);
  else if (arg.startsWith('--event-id=')) options.eventId = arg.slice(11);
  else {
    const [key, ...value] = arg.split('=');
    extras[key] = value.join('=');
  }
}

const occurredAt = options.at ?? new Date().toISOString();
const defaults = {
  'identity.user.registered': { role: 'DRIVER', loginMethod: 'PHONE', locale: 'fr', registeredAt: occurredAt },
  'identity.user.suspended': { reason: 'Test', suspendedBy: randomUUID(), suspendedAt: occurredAt },
  'identity.user.reactivated': { reactivatedBy: randomUUID(), reactivatedAt: occurredAt },
  'identity.user.role-changed': { role: 'ADMIN', previousRole: 'DRIVER', changedBy: randomUUID() },
  'identity.user.deletion-requested': { deletionScheduledAt: new Date(Date.now() + 30 * 86_400_000).toISOString() },
  'identity.user.deletion-cancelled': {},
  'identity.user.deleted': { deletedAt: occurredAt },
};

const payload = { userId, ...(defaults[eventType] ?? {}), ...extras };
if (options.invalid) delete payload.userId; // message volontairement invalide

const envelope = {
  eventId: options.eventId ?? randomUUID(),
  eventType,
  eventVersion: 1,
  occurredAt,
  producer: 'identity',
  correlationId: randomUUID(),
  causationId: null,
  payload,
};

const connection = await amqp.connect(process.env.RABBITMQ_URL);
const channel = await connection.createConfirmChannel();
await channel.assertExchange('identity.events', 'topic', { durable: true });
channel.publish('identity.events', eventType, Buffer.from(JSON.stringify(envelope)), {
  persistent: true,
  contentType: 'application/json',
  messageId: envelope.eventId,
});
await channel.waitForConfirms();
console.log(`Publié : ${eventType} (eventId ${envelope.eventId}) pour ${userId}`);
await channel.close();
await connection.close();