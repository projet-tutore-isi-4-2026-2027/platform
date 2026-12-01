import { EventLock } from '../../src/application/ports/event-lock.port.js';

/** Serialises the work per eventId, like the PostgreSQL advisory lock. */
export class InMemoryEventLock extends EventLock {
  private readonly tails = new Map<string, Promise<unknown>>();

  runExclusively<T>(eventId: string, work: () => Promise<T>): Promise<T> {
    const previous = this.tails.get(eventId) ?? Promise.resolve();
    const current = previous.then(work, work);
    this.tails.set(
      eventId,
      current.catch(() => undefined),
    );
    return current;
  }
}
