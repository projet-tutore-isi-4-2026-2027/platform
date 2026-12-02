import { z } from 'zod';
import { Role } from '../../domain/model/role.enum.js';

export const IDENTITY_EXCHANGE = 'identity.events';
export const IDENTITY_BINDING_KEY = 'identity.user.#';
export const IDENTITY_QUEUE = 'accounts.identity-events';

const Uuid = z.string().uuid();
const UserId = z.object({ userId: Uuid });

export const PAYLOAD_SCHEMAS = {
  'identity.user.registered': UserId.extend({
    role: z.nativeEnum(Role),
    locale: z.enum(['fr', 'en']).catch('fr'),
  }),
  'identity.user.suspended': UserId,
  'identity.user.reactivated': UserId,
  'identity.user.role-changed': UserId.extend({ role: z.nativeEnum(Role) }),
  'identity.user.deletion-requested': UserId,
  'identity.user.deletion-cancelled': UserId,
  'identity.user.deleted': UserId,
} as const;

export type IdentityEventType = keyof typeof PAYLOAD_SCHEMAS;

type Payloads = {
  [K in IdentityEventType]: z.infer<(typeof PAYLOAD_SCHEMAS)[K]>;
};

export interface IdentityEventEnvelope {
  eventId: string;
  eventType: string;
  eventVersion: 1;
  occurredAt: string;
  producer: string;
  correlationId: string;
  causationId: string | null;
  payload: unknown;
}

export type IdentityEvent = {
  [K in IdentityEventType]: Omit<
    IdentityEventEnvelope,
    'eventType' | 'occurredAt' | 'payload'
  > & {
    eventType: K;
    occurredAt: Date;
    payload: Payloads[K];
  };
}[IdentityEventType];

const EnvelopeSchema = z
  .object({
    eventId: Uuid,
    eventType: z.string().min(1),
    eventVersion: z.literal(1),
    occurredAt: z.string().datetime({ offset: true }),
    producer: z.string().min(1),
    correlationId: Uuid,
    causationId: Uuid.nullable(),
    payload: z.unknown(),
  })
  .strict()
  .superRefine((value, context) => {
    if (!Object.prototype.hasOwnProperty.call(value, 'payload')) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['payload'],
        message: 'Required',
      });
    }
  });

export class InvalidEventError extends Error {}

function describe(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('; ');
}

export function parseIdentityEvent(content: Buffer): {
  envelope: IdentityEventEnvelope;
  event: IdentityEvent | null;
} {
  let json: unknown;
  try {
    json = JSON.parse(content.toString('utf8'));
  } catch {
    throw new InvalidEventError('Invalid JSON');
  }

  const parsedEnvelope = EnvelopeSchema.safeParse(json);
  if (!parsedEnvelope.success) {
    throw new InvalidEventError(
      `Invalid envelope: ${describe(parsedEnvelope.error)}`,
    );
  }

  const envelope = parsedEnvelope.data;
  const normalizedEnvelope: IdentityEventEnvelope = {
    ...envelope,
    payload: envelope.payload,
  };
  if (
    !Object.prototype.hasOwnProperty.call(PAYLOAD_SCHEMAS, envelope.eventType)
  ) {
    return { envelope: normalizedEnvelope, event: null };
  }

  const eventType = envelope.eventType as IdentityEventType;
  const parsedPayload = PAYLOAD_SCHEMAS[eventType].safeParse(envelope.payload);
  if (!parsedPayload.success) {
    throw new InvalidEventError(
      `Invalid payload: ${describe(parsedPayload.error)}`,
    );
  }

  const event = {
    ...envelope,
    occurredAt: new Date(envelope.occurredAt),
    payload: parsedPayload.data,
  } as IdentityEvent;

  return { envelope: normalizedEnvelope, event };
}
