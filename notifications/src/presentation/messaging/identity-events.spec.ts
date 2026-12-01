import { InvalidMessageError, toSendCommand } from './identity-events.js';

const envelope = (eventType: string, payload: unknown) =>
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

describe('identity events -> send command (current identity contract)', () => {
  it('should_map_a_phone_code_to_an_sms', () => {
    const cmd = toSendCommand(
      envelope('identity.verification-code.requested', {
        phoneNumber: '+237690123456',
        code: '482913',
        expiresAt: '2026-11-30T21:05:00Z',
        locale: 'en',
      }),
      1,
    );
    expect(cmd).toMatchObject({
      channel: 'SMS',
      recipient: '+237690123456',
      template: 'verification-code.PHONE_SIGN_IN',
      locale: 'en',
      variables: { code: '482913' },
      correlationId: 'corr-1',
      attempt: 1,
    });
  });

  it('should_map_an_email_code_to_an_email_with_fr_by_default', () => {
    const cmd = toSendCommand(
      envelope('identity.email-verification.requested', {
        email: 'Marie@Example.com',
        code: '1',
        expiresAt: '2026-11-30T21:05:00Z',
      }),
      2,
    );
    expect(cmd).toMatchObject({
      channel: 'EMAIL',
      recipient: 'marie@example.com',
      locale: 'fr',
      attempt: 2,
    });
  });

  it('should_ignore_other_event_types', () => {
    expect(
      toSendCommand(envelope('identity.user.registered', { userId: 'x' }), 1),
    ).toBeNull();
  });

  it('should_reject_invalid_messages_without_echoing_the_code', () => {
    expect(() => toSendCommand(Buffer.from('{'), 1)).toThrow(
      InvalidMessageError,
    );
    try {
      toSendCommand(
        envelope('identity.verification-code.requested', {
          phoneNumber: '690',
          code: '482913',
        }),
        1,
      );
      throw new Error('should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(InvalidMessageError);
      expect((error as Error).message).not.toContain('482913');
    }
  });
});
