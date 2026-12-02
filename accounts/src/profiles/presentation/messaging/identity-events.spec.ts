import { InvalidEventError, parseIdentityEvent } from './identity-events.js';

const userId = '5105c2cf-1f91-4dbc-a7e8-950b2f6d2d55';
const envelope = {
  eventId: '23ec2f11-2093-4302-8340-bf2f377c10a6',
  eventType: 'identity.user.registered',
  eventVersion: 1,
  occurredAt: '2026-01-01T00:00:00.000Z',
  producer: 'identity',
  correlationId: 'c0d8c339-a7d4-48e1-a746-8d42ce7dc043',
  causationId: null,
  payload: { userId, role: 'DRIVER', locale: 'fr' },
};

describe('parseIdentityEvent', () => {
  it('accepts a complete event envelope and parses its payload', () => {
    const parsed = parseIdentityEvent(Buffer.from(JSON.stringify(envelope)));

    expect(parsed.envelope.correlationId).toBe(envelope.correlationId);
    expect(parsed.event?.eventType).toBe('identity.user.registered');
    expect(parsed.event?.occurredAt).toEqual(new Date(envelope.occurredAt));
  });

  it.each([
    { ...envelope, producer: undefined },
    { ...envelope, unexpected: true },
    { ...envelope, payload: undefined },
  ])('rejects envelopes that do not match the exact schema', (invalid) => {
    expect(() =>
      parseIdentityEvent(Buffer.from(JSON.stringify(invalid))),
    ).toThrow(InvalidEventError);
  });
});
