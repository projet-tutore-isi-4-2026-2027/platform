import { FakeSmsSender } from '../../../../test/fakes/fake-senders.js';
import { FakeTemplateRenderer } from '../../../../test/fakes/fake-template-renderer.js';
import { FixedClock, NOW } from '../../../../test/fakes/fixed-clock.js';
import { InMemoryDeliveryRepository } from '../../../../test/fakes/in-memory-delivery.repository.js';
import { InMemoryEventLock } from '../../../../test/fakes/in-memory-event-lock.js';
import { DeliveryJournal } from '../../delivery/delivery-journal.service.js';
import { ProcessOnceService } from '../../delivery/process-once.service.js';
import { PermanentDeliveryError } from '../../errors/permanent-delivery.error.js';
import { TemplateNotFoundError } from '../../errors/template-not-found.error.js';
import { TemporaryDeliveryError } from '../../errors/temporary-delivery.error.js';
import { SendSmsVerificationCodeCommand } from './send-sms-verification-code.command.js';
import { SendSmsVerificationCodeHandler } from './send-sms-verification-code.handler.js';

const EVENT_ID = '0193a7c2-0000-7000-8000-000000000001';

function command(overrides: { expiresAt?: Date; attempt?: number } = {}) {
  return new SendSmsVerificationCodeCommand(
    EVENT_ID,
    'identity.verification-code.requested',
    '+237690123456',
    '482913',
    overrides.expiresAt ?? new Date(NOW.getTime() + 5 * 60_000),
    'fr',
    overrides.attempt ?? 1,
  );
}

describe('SendSmsVerificationCodeHandler', () => {
  let deliveries: InMemoryDeliveryRepository;
  let sms: FakeSmsSender;
  let templates: FakeTemplateRenderer;
  let handler: SendSmsVerificationCodeHandler;

  beforeEach(() => {
    deliveries = new InMemoryDeliveryRepository();
    sms = new FakeSmsSender();
    templates = new FakeTemplateRenderer();
    handler = new SendSmsVerificationCodeHandler(
      new ProcessOnceService(new InMemoryEventLock(), deliveries),
      new DeliveryJournal(deliveries),
      templates,
      sms,
      new FixedClock(),
    );
  });

  it('should_send_the_sms_and_record_it_without_the_code', async () => {
    await expect(handler.execute(command())).resolves.toBe('SENT');

    expect(sms.sent).toEqual([
      {
        to: '+237690123456',
        text: 'verification-code.PHONE_SIGN_IN:482913:5',
        reference: EVENT_ID,
      },
    ]);
    expect(deliveries.records[0]).toMatchObject({
      channel: 'SMS',
      status: 'SENT',
      recipientMasked: '+237 6** *** 456',
      providerMessageId: 'sms-1',
      attemptCount: 1,
    });
    expect(JSON.stringify(deliveries.records)).not.toContain('482913');
  });

  it('should_send_the_same_event_only_once', async () => {
    await handler.execute(command());
    await expect(handler.execute(command({ attempt: 2 }))).resolves.toBe(
      'DUPLICATE',
    );
    expect(sms.sent).toHaveLength(1);
  });

  it('should_send_only_once_when_two_copies_arrive_at_the_same_time', async () => {
    const outcomes = await Promise.all([
      handler.execute(command()),
      handler.execute(command()),
    ]);
    expect(outcomes.sort()).toEqual(['DUPLICATE', 'SENT']);
    expect(sms.sent).toHaveLength(1);
  });

  it('should_not_send_an_expired_code', async () => {
    await expect(
      handler.execute(command({ expiresAt: new Date(NOW.getTime() - 1) })),
    ).resolves.toBe('EXPIRED');
    expect(sms.sent).toHaveLength(0);
    expect(deliveries.records[0].status).toBe('EXPIRED');
  });

  it('should_record_failed_without_retry_on_a_permanent_error', async () => {
    sms.failWith = new PermanentDeliveryError('SMS_PROVIDER_DISABLED');
    await expect(handler.execute(command())).resolves.toBe('FAILED');
    expect(deliveries.records[0]).toMatchObject({
      status: 'FAILED',
      lastError: 'SMS_PROVIDER_DISABLED',
    });
  });

  it('should_rethrow_a_temporary_error_so_that_the_message_is_retried', async () => {
    sms.failWith = new TemporaryDeliveryError('TIMEOUT');
    await expect(handler.execute(command())).rejects.toBeInstanceOf(
      TemporaryDeliveryError,
    );
    expect(deliveries.records).toHaveLength(0);
  });

  it('should_propagate_a_missing_template', async () => {
    templates.missing = true;
    await expect(handler.execute(command())).rejects.toBeInstanceOf(
      TemplateNotFoundError,
    );
  });
});
