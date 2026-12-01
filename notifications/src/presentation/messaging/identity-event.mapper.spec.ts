import { SendEmailVerificationCodeCommand } from '../../application/commands/send-email-verification-code/send-email-verification-code.command.js';
import { SendSmsVerificationCodeCommand } from '../../application/commands/send-sms-verification-code/send-sms-verification-code.command.js';
import { parseEnvelope } from './contracts/event-envelope.js';
import { InvalidMessageError } from './contracts/invalid-message.error.js';
import { toCommand } from './identity-event.mapper.js';

const message = (eventType: string, payload: unknown) =>
  Buffer.from(
    JSON.stringify({
      eventId: '0193a7c2-0000-7000-8000-000000000001',
      eventType,
      eventVersion: 1,
      occurredAt: '2026-11-30T21:00:00Z',
      producer: 'identity',
      correlationId: 'corr-1',
      causationId: 'corr-1',
      payload,
    }),
  );

const map = (eventType: string, payload: unknown, attempt = 1) =>
  toCommand(parseEnvelope(message(eventType, payload)), attempt);

describe('identity events -> commands (current identity contract)', () => {
  it('should_map_a_phone_code_to_the_sms_use_case', () => {
    const command = map('identity.verification-code.requested', {
      phoneNumber: '+237690123456',
      code: '482913',
      expiresAt: '2026-11-30T21:05:00Z',
      locale: 'en',
    });
    expect(command).toBeInstanceOf(SendSmsVerificationCodeCommand);
    expect(command).toMatchObject({
      phoneNumber: '+237690123456',
      code: '482913',
      locale: 'en',
      attempt: 1,
    });
  });

  it('should_map_an_email_code_to_the_email_use_case_with_fr_by_default', () => {
    const command = map(
      'identity.email-verification.requested',
      {
        email: 'Marie@Example.com',
        code: '1',
        expiresAt: '2026-11-30T21:05:00Z',
      },
      2,
    );
    expect(command).toBeInstanceOf(SendEmailVerificationCodeCommand);
    expect(command).toMatchObject({
      email: 'marie@example.com',
      locale: 'fr',
      attempt: 2,
    });
  });

  it('should_ignore_other_event_types', () => {
    expect(map('identity.user.registered', { userId: 'x' })).toBeNull();
  });

  it('should_reject_invalid_messages_without_echoing_the_code', () => {
    expect(() => parseEnvelope(Buffer.from('{'))).toThrow(InvalidMessageError);
    expect(() =>
      map('identity.verification-code.requested', {
        phoneNumber: '690',
        code: '482913',
      }),
    ).toThrow(
      expect.objectContaining({
        message: expect.not.stringContaining('482913'),
      }),
    );
  });
});
