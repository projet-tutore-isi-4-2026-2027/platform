import { CodeValidity } from './code-validity.js';

const NOW = new Date('2026-11-30T21:00:00Z');
const at = (ms: number) => new Date(NOW.getTime() + ms);

describe('CodeValidity', () => {
  it('should_be_expired_at_or_after_expiresAt', () => {
    expect(new CodeValidity(NOW).isExpiredAt(NOW)).toBe(true);
    expect(new CodeValidity(at(1)).isExpiredAt(NOW)).toBe(false);
  });

  it('should_round_the_remaining_minutes_up', () => {
    expect(
      new CodeValidity(at(5 * 60_000 - 10_000)).remainingMinutesAt(NOW),
    ).toBe(5);
    expect(new CodeValidity(at(5_000)).remainingMinutesAt(NOW)).toBe(1);
  });
});
