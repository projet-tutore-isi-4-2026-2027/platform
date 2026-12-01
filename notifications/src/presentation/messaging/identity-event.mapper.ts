import type { Command } from '@nestjs/cqrs';
import type { z } from 'zod';
import { SendEmailVerificationCodeCommand } from '../../application/commands/send-email-verification-code/send-email-verification-code.command.js';
import { SendSmsVerificationCodeCommand } from '../../application/commands/send-sms-verification-code/send-sms-verification-code.command.js';
import { toLocale } from '../../application/common/locale.js';
import type { SendOutcome } from '../../application/common/send-outcome.js';
import {
  EMAIL_VERIFICATION_REQUESTED,
  EmailVerificationRequestedPayload,
} from './contracts/email-verification-requested.event.js';
import type { EventEnvelope } from './contracts/event-envelope.js';
import { InvalidMessageError } from './contracts/invalid-message.error.js';
import {
  VERIFICATION_CODE_REQUESTED,
  VerificationCodeRequestedPayload,
} from './contracts/verification-code-requested.event.js';
import { describeIssues } from './contracts/zod-issues.js';

/** Routing keys this service listens to (bound on the queue). */
export const CONSUMED_EVENT_TYPES = [
  VERIFICATION_CODE_REQUESTED,
  EMAIL_VERIFICATION_REQUESTED,
] as const;

/**
 * Identity event -> command of the application. Returns null for an event type this service does not handle.
 * @param attempt 1 for the first delivery of the message, then 2, 3... after each retry
 * @throws InvalidMessageError
 */
export function toCommand(
  envelope: EventEnvelope,
  attempt: number,
): Command<SendOutcome> | null {
  const { eventId, eventType, payload } = envelope;
  switch (eventType) {
    case VERIFICATION_CODE_REQUESTED: {
      const p = parsePayload(
        VerificationCodeRequestedPayload,
        payload,
        eventType,
      );
      return new SendSmsVerificationCodeCommand(
        eventId,
        eventType,
        p.phoneNumber,
        p.code,
        new Date(p.expiresAt),
        toLocale(p.locale),
        attempt,
      );
    }
    case EMAIL_VERIFICATION_REQUESTED: {
      const p = parsePayload(
        EmailVerificationRequestedPayload,
        payload,
        eventType,
      );
      return new SendEmailVerificationCodeCommand(
        eventId,
        eventType,
        p.email.toLowerCase(),
        p.code,
        new Date(p.expiresAt),
        toLocale(p.locale),
        attempt,
      );
    }
    default:
      return null;
  }
}

function parsePayload<S extends z.ZodTypeAny>(
  schema: S,
  payload: unknown,
  eventType: string,
): z.infer<S> {
  const parsed = schema.safeParse(payload);
  if (!parsed.success)
    throw new InvalidMessageError(
      `Invalid payload of ${eventType}: ${describeIssues(parsed.error)}`,
    );
  return parsed.data;
}
