import { z } from 'zod';
import { TEMPLATES, toLocale } from '../../application/notification.js';
import type { SendNotificationCommand } from '../../application/send-notification.use-case.js';

/**
 * Contract with Identity and access, as it is published TODAY by identity
 * (OutboxEventHandlers.java): exchange identity.events, routing key = eventType.
 */
export const IDENTITY_EXCHANGE = 'identity.events';
export const NOTIFICATIONS_QUEUE = 'notifications.identity-events';

const PhoneNumber = z
  .string()
  .regex(/^\+[1-9]\d{6,14}$/, 'must be in E.164 format');
const Instant = z.string().datetime({ offset: true });

/** Payload of each event this service consumes (eventVersion 1). Each one is turned into a send command. */
export const CONSUMED_EVENTS = {
  'identity.verification-code.requested': {
    payload: z.object({
      phoneNumber: PhoneNumber,
      code: z.string().min(1).max(20),
      expiresAt: Instant,
      locale: z.string().nullish(),
    }),
    toCommand: (p: {
      phoneNumber: string;
      code: string;
      expiresAt: string;
      locale?: string | null;
    }) => ({
      channel: 'SMS' as const,
      recipient: p.phoneNumber,
      template: TEMPLATES.PHONE_SIGN_IN,
      locale: toLocale(p.locale),
      expiresAt: new Date(p.expiresAt),
      variables: { code: p.code },
    }),
  },
  'identity.email-verification.requested': {
    payload: z.object({
      email: z.string().email().max(254),
      code: z.string().min(1).max(20),
      expiresAt: Instant,
      locale: z.string().nullish(),
    }),
    toCommand: (p: {
      email: string;
      code: string;
      expiresAt: string;
      locale?: string | null;
    }) => ({
      channel: 'EMAIL' as const,
      recipient: p.email.toLowerCase(),
      template: TEMPLATES.EMAIL_VERIFICATION,
      locale: toLocale(p.locale),
      expiresAt: new Date(p.expiresAt),
      variables: { code: p.code },
    }),
  },
} as const;

export type ConsumedEventType = keyof typeof CONSUMED_EVENTS;
export const ROUTING_KEYS = Object.keys(CONSUMED_EVENTS) as ConsumedEventType[];

/** Common envelope (architecture 21.2). */
const Envelope = z.object({
  eventId: z.string().uuid(),
  eventType: z.string().min(1),
  eventVersion: z.literal(1),
  occurredAt: Instant,
  producer: z.string().optional(),
  correlationId: z.string().nullish(),
  causationId: z.string().nullish(),
  payload: z.unknown(),
});

/** Unreadable or non-conforming message: retrying is useless, it goes straight to the .dlq. */
export class InvalidMessageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidMessageError';
  }
}

function describe(error: z.ZodError): string {
  // Only paths and messages: never the received values (they contain the code)
  return error.issues
    .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('; ');
}

/**
 * Bytes received -> send command. Returns null for an event type this service does not handle.
 * @throws InvalidMessageError
 */
export function toSendCommand(
  content: Buffer,
  attempt: number,
): SendNotificationCommand | null {
  let json: unknown;
  try {
    json = JSON.parse(content.toString('utf8'));
  } catch {
    throw new InvalidMessageError('Invalid JSON');
  }
  const envelope = Envelope.safeParse(json);
  if (!envelope.success)
    throw new InvalidMessageError(
      `Invalid envelope: ${describe(envelope.error)}`,
    );

  const { eventId, eventType, correlationId, payload } = envelope.data;
  if (!Object.hasOwn(CONSUMED_EVENTS, eventType)) return null;

  const definition = CONSUMED_EVENTS[eventType as ConsumedEventType];
  const parsed = definition.payload.safeParse(payload);
  if (!parsed.success)
    throw new InvalidMessageError(
      `Invalid payload of ${eventType}: ${describe(parsed.error)}`,
    );

  return {
    eventId,
    eventType,
    correlationId: correlationId ?? null,
    attempt,
    ...definition.toCommand(parsed.data as never),
  };
}
