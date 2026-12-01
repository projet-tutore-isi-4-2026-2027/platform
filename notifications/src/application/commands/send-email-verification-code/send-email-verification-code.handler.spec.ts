import { FakeEmailSender } from '../../../../test/fakes/fake-senders.js';
import { FakeTemplateRenderer } from '../../../../test/fakes/fake-template-renderer.js';
import { FixedClock, NOW } from '../../../../test/fakes/fixed-clock.js';
import { InMemoryDeliveryRepository } from '../../../../test/fakes/in-memory-delivery.repository.js';
import { InMemoryEventLock } from '../../../../test/fakes/in-memory-event-lock.js';
import { DeliveryJournal } from '../../delivery/delivery-journal.service.js';
import { ProcessOnceService } from '../../delivery/process-once.service.js';
import { PermanentDeliveryError } from '../../errors/permanent-delivery.error.js';
import { SendEmailVerificationCodeCommand } from './send-email-verification-code.command.js';
import { SendEmailVerificationCodeHandler } from './send-email-verification-code.handler.js';

const EVENT_ID = '0193a7c2-0000-7000-8000-000000000002';

function command(expiresAt = new Date(NOW.getTime() + 5 * 60_000)) {
  return new SendEmailVerificationCodeCommand(
    EVENT_ID,
    'identity.email-verification.requested',
    'marie.ngo@example.com',
    '123456',
    expiresAt,
    'en',
    1,
  );
}

describe('SendEmailVerificationCodeHandler', () => {
  let deliveries: InMemoryDeliveryRepository;
  let email: FakeEmailSender;
  let handler: SendEmailVerificationCodeHandler;

  beforeEach(() => {
    deliveries = new InMemoryDeliveryRepository();
    email = new FakeEmailSender();
    handler = new SendEmailVerificationCodeHandler(
      new ProcessOnceService(new InMemoryEventLock(), deliveries),
      new DeliveryJournal(deliveries),
      new FakeTemplateRenderer(),
      email,
      new FixedClock(),
    );
  });

  it('should_send_the_email_with_text_and_html', async () => {
    await expect(handler.execute(command())).resolves.toBe('SENT');
    expect(email.sent[0]).toMatchObject({
      to: 'marie.ngo@example.com',
      subject: 'subject',
      text: 'verification-code.EMAIL_VERIFICATION:123456:5',
      reference: EVENT_ID,
    });
    expect(email.sent[0].html).toContain('<p>');
    expect(deliveries.records[0]).toMatchObject({
      channel: 'EMAIL',
      locale: 'en',
      recipientMasked: 'm***@example.com',
    });
  });

  it('should_not_send_an_expired_code', async () => {
    await expect(
      handler.execute(command(new Date(NOW.getTime() - 1))),
    ).resolves.toBe('EXPIRED');
    expect(email.sent).toHaveLength(0);
  });

  it('should_record_failed_when_the_recipient_is_rejected', async () => {
    email.failWith = new PermanentDeliveryError('SMTP_550');
    await expect(handler.execute(command())).resolves.toBe('FAILED');
    expect(deliveries.records[0].lastError).toBe('SMTP_550');
  });
});
