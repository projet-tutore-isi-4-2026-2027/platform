import { Command } from '@nestjs/cqrs';
import type { Locale } from '../../common/locale.js';
import type { SendOutcome } from '../../common/send-outcome.js';

/** Send by e-mail the code that confirms an e-mail address. */
export class SendEmailVerificationCodeCommand extends Command<SendOutcome> {
  constructor(
    readonly eventId: string,
    readonly eventType: string,
    readonly email: string,
    readonly code: string,
    readonly expiresAt: Date,
    readonly locale: Locale,
    readonly attempt: number,
  ) {
    super();
  }
}
