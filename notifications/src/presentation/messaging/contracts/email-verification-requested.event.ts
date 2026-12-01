import { z } from 'zod';

/**
 * identity.email-verification.requested, eventVersion 1, as published TODAY by identity
 * (OutboxEventHandlers.java): the code that confirms an e-mail address.
 */
export const EMAIL_VERIFICATION_REQUESTED =
  'identity.email-verification.requested';

export const EmailVerificationRequestedPayload = z.object({
  email: z.string().email().max(254),
  code: z.string().min(1).max(20),
  expiresAt: z.string().datetime({ offset: true }),
  locale: z.string().nullish(),
});

export type EmailVerificationRequestedPayload = z.infer<
  typeof EmailVerificationRequestedPayload
>;
