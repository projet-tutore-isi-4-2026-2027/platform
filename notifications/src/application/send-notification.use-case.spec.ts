import { Clock } from './ports/clock.port.js';
import {
  PermanentDeliveryError,
  TemporaryDeliveryError,
} from './ports/delivery-errors.js';
import {
  DeliveryStore,
  type DeliveryRecord,
} from './ports/delivery-store.port.js';
import { EmailSender, type EmailMessage } from './ports/email-sender.port.js';
import { SmsSender, type SmsMessage } from './ports/sms-sender.port.js';
import {
  TemplateNotFoundError,
  TemplateRenderer,
  type RenderedMessage,
} from './ports/template-renderer.port.js';
import {
  SendNotificationUseCase,
  type SendNotificationCommand,
} from './send-notification.use-case.js';

const NOW = new Date('2026-11-30T21:00:00Z');

class InMemoryStore extends DeliveryStore {
  readonly records: DeliveryRecord[] = [];
  private readonly locks = new Map<string, Promise<unknown>>();
  async runExclusively<T>(eventId: string, work: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(eventId) ?? Promise.resolve();
    const current = previous.then(work, work);
    this.locks.set(
      eventId,
      current.catch(() => undefined),
    );
    return current;
  }
  async isProcessed(eventId: string) {
    return this.records.some((r) => r.eventId === eventId);
  }
  async record(delivery: DeliveryRecord) {
    if (await this.isProcessed(delivery.eventId)) return false;
    this.records.push(delivery);
    return true;
  }
}

class FakeSms extends SmsSender {
  readonly name = 'fake';
  readonly sent: SmsMessage[] = [];
  failWith?: Error;
  async send(message: SmsMessage) {
    if (this.failWith) throw this.failWith;
    this.sent.push(message);
    return { providerMessageId: 'sms-1' };
  }
}

class FakeEmail extends EmailSender {
  readonly name = 'fake';
  readonly sent: EmailMessage[] = [];
  async send(message: EmailMessage) {
    this.sent.push(message);
    return { providerMessageId: 'mail-1' };
  }
}

class EchoRenderer extends TemplateRenderer {
  async render(
    template: string,
    channel: 'SMS' | 'EMAIL',
    locale: 'fr' | 'en',
    v: Readonly<Record<string, string>>,
  ): Promise<RenderedMessage> {
    if (template === 'missing') throw new TemplateNotFoundError(template);
    const text = `${template}:${v.code}:${v.expiresInMinutes}`;
    return channel === 'SMS'
      ? { channel, locale, text }
      : { channel, locale, subject: 'subject', text, html: `<p>${text}</p>` };
  }
}

class FixedClock extends Clock {
  now() {
    return NOW;
  }
}

function command(
  overrides: Partial<SendNotificationCommand> = {},
): SendNotificationCommand {
  return {
    eventId: '0193a7c2-0000-7000-8000-000000000001',
    eventType: 'identity.verification-code.requested',
    correlationId: 'corr-1',
    channel: 'SMS',
    recipient: '+237690123456',
    template: 'verification-code.PHONE_SIGN_IN',
    locale: 'fr',
    expiresAt: new Date(NOW.getTime() + 5 * 60_000),
    variables: { code: '482913' },
    attempt: 1,
    ...overrides,
  };
}

describe('SendNotificationUseCase', () => {
  let store: InMemoryStore;
  let sms: FakeSms;
  let email: FakeEmail;
  let useCase: SendNotificationUseCase;

  beforeEach(() => {
    store = new InMemoryStore();
    sms = new FakeSms();
    email = new FakeEmail();
    useCase = new SendNotificationUseCase(
      store,
      new EchoRenderer(),
      sms,
      email,
      new FixedClock(),
    );
  });

  it('should_send_the_sms_and_record_it_without_the_code', async () => {
    await expect(useCase.execute(command())).resolves.toBe('SENT');

    expect(sms.sent).toEqual([
      {
        to: '+237690123456',
        text: 'verification-code.PHONE_SIGN_IN:482913:5',
        reference: command().eventId,
      },
    ]);
    expect(store.records).toHaveLength(1);
    const record = store.records[0];
    expect(record).toMatchObject({
      status: 'SENT',
      recipientMasked: '+237 6** *** 456',
      providerMessageId: 'sms-1',
    });
    expect(JSON.stringify(record)).not.toContain('482913');
  });

  it('should_send_the_same_event_only_once', async () => {
    await useCase.execute(command());
    await expect(useCase.execute(command({ attempt: 2 }))).resolves.toBe(
      'DUPLICATE',
    );
    expect(sms.sent).toHaveLength(1);
  });

  it('should_send_only_once_when_two_copies_arrive_at_the_same_time', async () => {
    const outcomes = await Promise.all([
      useCase.execute(command()),
      useCase.execute(command({ attempt: 2 })),
    ]);
    expect(outcomes.sort()).toEqual(['DUPLICATE', 'SENT']);
    expect(sms.sent).toHaveLength(1);
  });

  it('should_not_send_an_expired_code', async () => {
    const outcome = await useCase.execute(
      command({ expiresAt: new Date(NOW.getTime() - 1) }),
    );
    expect(outcome).toBe('EXPIRED');
    expect(sms.sent).toHaveLength(0);
    expect(store.records[0].status).toBe('EXPIRED');
  });

  it('should_record_failed_without_retry_on_permanent_error', async () => {
    sms.failWith = new PermanentDeliveryError('SMS_PROVIDER_DISABLED');
    await expect(useCase.execute(command())).resolves.toBe('FAILED');
    expect(store.records[0]).toMatchObject({
      status: 'FAILED',
      lastError: 'SMS_PROVIDER_DISABLED',
    });
  });

  it('should_rethrow_a_temporary_error_so_that_the_message_is_retried', async () => {
    sms.failWith = new TemporaryDeliveryError('TIMEOUT');
    await expect(useCase.execute(command())).rejects.toBeInstanceOf(
      TemporaryDeliveryError,
    );
    expect(store.records).toHaveLength(0);
  });

  it('should_send_emails_with_text_and_html', async () => {
    const outcome = await useCase.execute(
      command({
        channel: 'EMAIL',
        recipient: 'marie.ngo@example.com',
        template: 'verification-code.EMAIL_VERIFICATION',
      }),
    );
    expect(outcome).toBe('SENT');
    expect(email.sent[0]).toMatchObject({
      to: 'marie.ngo@example.com',
      subject: 'subject',
    });
    expect(email.sent[0].html).toContain('<p>');
    expect(store.records[0].recipientMasked).toBe('m***@example.com');
  });

  it('should_propagate_a_missing_template', async () => {
    await expect(
      useCase.execute(command({ template: 'missing' })),
    ).rejects.toBeInstanceOf(TemplateNotFoundError);
  });
});
