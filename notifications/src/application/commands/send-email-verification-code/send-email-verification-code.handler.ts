import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { TemplateName } from '../../common/template-name.js';
import type { SendOutcome } from '../../common/send-outcome.js';
import { CodeValidity } from '../../delivery/code-validity.js';
import { Delivery } from '../../delivery/delivery.js';
import { DeliveryJournal } from '../../delivery/delivery-journal.service.js';
import { ProcessOnceService } from '../../delivery/process-once.service.js';
import { PermanentDeliveryError } from '../../errors/permanent-delivery.error.js';
import { Clock } from '../../ports/clock.port.js';
import { EmailSender } from '../../ports/email-sender.port.js';
import { TemplateRenderer } from '../../ports/template-renderer.port.js';
import { SendEmailVerificationCodeCommand } from './send-email-verification-code.command.js';

/**
 * Once per eventId: expired code -> EXPIRED (not sent); otherwise render the template (text + HTML)
 * and send the e-mail. Permanent failure -> FAILED; temporary failure -> rethrown, the message is retried.
 */
@CommandHandler(SendEmailVerificationCodeCommand)
export class SendEmailVerificationCodeHandler implements ICommandHandler<
  SendEmailVerificationCodeCommand,
  SendOutcome
> {
  constructor(
    private readonly processOnce: ProcessOnceService,
    private readonly journal: DeliveryJournal,
    private readonly templates: TemplateRenderer,
    private readonly email: EmailSender,
    private readonly clock: Clock,
  ) {}

  execute(command: SendEmailVerificationCodeCommand): Promise<SendOutcome> {
    return this.processOnce.run(command.eventId, () => this.send(command));
  }

  private async send(
    command: SendEmailVerificationCodeCommand,
  ): Promise<SendOutcome> {
    const now = this.clock.now();
    const validity = new CodeValidity(command.expiresAt);
    const delivery = Delivery.start({
      eventId: command.eventId,
      eventType: command.eventType,
      channel: 'EMAIL',
      template: TemplateName.EMAIL_VERIFICATION,
      locale: command.locale,
      recipient: command.email,
      attempt: command.attempt,
      receivedAt: now,
    });

    if (validity.isExpiredAt(now))
      return this.journal.record(delivery.expired());

    const email = await this.templates.renderEmail(
      TemplateName.EMAIL_VERIFICATION,
      command.locale,
      {
        code: command.code,
        expiresInMinutes: String(validity.remainingMinutesAt(now)),
      },
    );

    try {
      const receipt = await this.email.send({
        to: command.email,
        subject: email.subject,
        text: email.text,
        html: email.html,
        reference: command.eventId,
      });
      return this.journal.record(
        delivery.sent(receipt, this.clock.now(), email.locale),
      );
    } catch (error) {
      if (error instanceof PermanentDeliveryError)
        return this.journal.record(delivery.failed(error.reason));
      throw error;
    }
  }
}
