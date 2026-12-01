import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { TemplateName } from '../../common/template-name.js';
import type { SendOutcome } from '../../common/send-outcome.js';
import { CodeValidity } from '../../delivery/code-validity.js';
import { Delivery } from '../../delivery/delivery.js';
import { DeliveryJournal } from '../../delivery/delivery-journal.service.js';
import { ProcessOnceService } from '../../delivery/process-once.service.js';
import { PermanentDeliveryError } from '../../errors/permanent-delivery.error.js';
import { Clock } from '../../ports/clock.port.js';
import { SmsSender } from '../../ports/sms-sender.port.js';
import { TemplateRenderer } from '../../ports/template-renderer.port.js';
import { SendSmsVerificationCodeCommand } from './send-sms-verification-code.command.js';

/**
 * Once per eventId: expired code -> EXPIRED (not sent); otherwise render the template and send the SMS.
 * Permanent provider failure -> FAILED; temporary failure -> rethrown, the message is retried.
 */
@CommandHandler(SendSmsVerificationCodeCommand)
export class SendSmsVerificationCodeHandler implements ICommandHandler<
  SendSmsVerificationCodeCommand,
  SendOutcome
> {
  constructor(
    private readonly processOnce: ProcessOnceService,
    private readonly journal: DeliveryJournal,
    private readonly templates: TemplateRenderer,
    private readonly sms: SmsSender,
    private readonly clock: Clock,
  ) {}

  execute(command: SendSmsVerificationCodeCommand): Promise<SendOutcome> {
    return this.processOnce.run(command.eventId, () => this.send(command));
  }

  private async send(
    command: SendSmsVerificationCodeCommand,
  ): Promise<SendOutcome> {
    const now = this.clock.now();
    const validity = new CodeValidity(command.expiresAt);
    const delivery = Delivery.start({
      eventId: command.eventId,
      eventType: command.eventType,
      channel: 'SMS',
      template: TemplateName.PHONE_SIGN_IN,
      locale: command.locale,
      recipient: command.phoneNumber,
      attempt: command.attempt,
      receivedAt: now,
    });

    if (validity.isExpiredAt(now))
      return this.journal.record(delivery.expired());

    const sms = await this.templates.renderSms(
      TemplateName.PHONE_SIGN_IN,
      command.locale,
      {
        code: command.code,
        expiresInMinutes: String(validity.remainingMinutesAt(now)),
      },
    );

    try {
      const receipt = await this.sms.send({
        to: command.phoneNumber,
        text: sms.text,
        reference: command.eventId,
      });
      return this.journal.record(
        delivery.sent(receipt, this.clock.now(), sms.locale),
      );
    } catch (error) {
      if (error instanceof PermanentDeliveryError)
        return this.journal.record(delivery.failed(error.reason));
      throw error;
    }
  }
}
