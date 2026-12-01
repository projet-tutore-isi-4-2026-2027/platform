/** Validity of a verification code: an expired code is useless and is not sent (auth spec 8). */
export class CodeValidity {
  constructor(private readonly expiresAt: Date) {}

  isExpiredAt(now: Date): boolean {
    return this.expiresAt.getTime() <= now.getTime();
  }

  /** Minutes left, rounded up and at least 1: a 5-minute code received 10 s later still says "5 minutes". */
  remainingMinutesAt(now: Date): number {
    return Math.max(
      1,
      Math.ceil((this.expiresAt.getTime() - now.getTime()) / 60_000),
    );
  }
}
