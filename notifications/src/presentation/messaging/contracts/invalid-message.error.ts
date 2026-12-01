/** Unreadable or non-conforming message: retrying is useless, it goes straight to the .dlq. */
export class InvalidMessageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidMessageError';
  }
}
