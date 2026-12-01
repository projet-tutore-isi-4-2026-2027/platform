import { z } from 'zod';
import { InvalidMessageError } from './invalid-message.error.js';
import { describeIssues } from './zod-issues.js';

/** Common envelope of every RabbitMQ message (architecture 21.2). */
const EventEnvelopeSchema = z.object({
  eventId: z.string().uuid(),
  eventType: z.string().min(1),
  eventVersion: z.literal(1),
  occurredAt: z.string().datetime({ offset: true }),
  producer: z.string().optional(),
  correlationId: z.string().nullish(),
  causationId: z.string().nullish(),
  payload: z.unknown(),
});

export type EventEnvelope = z.infer<typeof EventEnvelopeSchema>;

/** @throws InvalidMessageError */
export function parseEnvelope(content: Buffer): EventEnvelope {
  let json: unknown;
  try {
    json = JSON.parse(content.toString('utf8'));
  } catch {
    throw new InvalidMessageError('Invalid JSON');
  }
  const parsed = EventEnvelopeSchema.safeParse(json);
  if (!parsed.success)
    throw new InvalidMessageError(
      `Invalid envelope: ${describeIssues(parsed.error)}`,
    );
  return parsed.data;
}
