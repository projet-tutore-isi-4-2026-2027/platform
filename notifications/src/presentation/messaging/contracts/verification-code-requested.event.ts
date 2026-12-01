import { z } from 'zod';

/**
 * identity.verification-code.requested, eventVersion 1, as published TODAY by identity
 * (OutboxEventHandlers.java): the code a driver must type to sign in with his phone.
 */
export const VERIFICATION_CODE_REQUESTED =
  'identity.verification-code.requested';

export const VerificationCodeRequestedPayload = z.object({
  phoneNumber: z.string().regex(/^\+[1-9]\d{6,14}$/, 'must be in E.164 format'),
  code: z.string().min(1).max(20),
  expiresAt: z.string().datetime({ offset: true }),
  locale: z.string().nullish(),
});

export type VerificationCodeRequestedPayload = z.infer<
  typeof VerificationCodeRequestedPayload
>;
