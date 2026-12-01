import { Command } from '@nestjs/cqrs';
import type { Locale } from '../../common/locale.js';
import type { SendOutcome } from '../../common/send-outcome.js';

/** Send by SMS the code that lets a driver sign in with his phone number. */
export class SendSmsVerificationCodeCommand extends Command<SendOutcome> {
  constructor(
    readonly eventId: string,
    readonly eventType: string,
    readonly phoneNumber: string,
    readonly code: string,
    readonly expiresAt: Date,
    readonly locale: Locale,
    readonly attempt: number,
  ) {
    super();
  }
}
