import { z } from 'zod';
import { Role } from '../accounts/account.enums.js';

// Échange (exchange) et files (spécification 9.1)
export const IDENTITY_EXCHANGE = 'identity.events';
export const IDENTITY_BINDING_KEY = 'identity.user.#';
export const IDENTITY_QUEUE = 'accounts.identity-events';

const Uuid = z.string().uuid();
const UserId = z.object({ userId: Uuid });

// Contenu (payload) de chaque événement : on ne vérifie que ce dont Comptes a besoin (spécification 9.2)
export const PAYLOAD_SCHEMAS = {
  'identity.user.registered': UserId.extend({
    role: z.nativeEnum(Role),
    locale: z.enum(['fr', 'en']).catch('fr'), // fr par défaut si absente ou inconnue
  }),
  'identity.user.suspended': UserId,
  'identity.user.reactivated': UserId,
  'identity.user.role-changed': UserId.extend({ role: z.nativeEnum(Role) }),
  'identity.user.deletion-requested': UserId,
  'identity.user.deletion-cancelled': UserId,
  'identity.user.deleted': UserId,
} as const;

export type IdentityEventType = keyof typeof PAYLOAD_SCHEMAS;

type Payloads = { [K in IdentityEventType]: z.infer<(typeof PAYLOAD_SCHEMAS)[K]> };

// Un événement reconnu : le type de l'événement détermine la forme de son contenu
export type IdentityEvent = {
  [K in IdentityEventType]: {
    eventId: string;
    eventType: K;
    occurredAt: Date;
    payload: Payloads[K];
  };
}[IdentityEventType];

// Enveloppe commune (section 21.2 du document d'architecture : à vérifier, voir plus haut)
const EnvelopeSchema = z.object({
  eventId: Uuid,
  eventType: z.string().min(1),
  eventVersion: z.literal(1),
  occurredAt: z.string().datetime({ offset: true }),
  payload: z.unknown(), // <- nom du champ qui contient le contenu de l'événement
});

// Message illisible ou non conforme : inutile de le réessayer
export class InvalidEventError extends Error {}

function describe(error: z.ZodError): string {
  return error.issues.map((issue) => `${issue.path.join('.') || '(racine)'}: ${issue.message}`).join('; ');
}

// Transforme les octets reçus en événement. Retourne null pour un type d'événement inconnu (on l'ignore).
export function parseIdentityEvent(content: Buffer): IdentityEvent | null {
  let json: unknown;
  try {
    json = JSON.parse(content.toString('utf8'));
  } catch {
    throw new InvalidEventError('JSON invalide');
  }

  const envelope = EnvelopeSchema.safeParse(json);
  if (!envelope.success) throw new InvalidEventError(`Enveloppe invalide : ${describe(envelope.error)}`);

  const { eventId, eventType, occurredAt, payload } = envelope.data;
  if (!Object.prototype.hasOwnProperty.call(PAYLOAD_SCHEMAS, eventType)) return null;

  const schema = PAYLOAD_SCHEMAS[eventType as IdentityEventType];
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new InvalidEventError(`Contenu invalide : ${describe(parsed.error)}`);

  return { eventId, eventType, occurredAt: new Date(occurredAt), payload: parsed.data } as IdentityEvent;
}