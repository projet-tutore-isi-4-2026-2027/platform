/** Exclusive lock on an eventId, shared by every instance of the service. */
export abstract class EventLock {
  abstract runExclusively<T>(
    eventId: string,
    work: () => Promise<T>,
  ): Promise<T>;
}
