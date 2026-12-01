import { DataSource } from 'typeorm';
import { EventLock } from '../../application/ports/event-lock.port.js';

/** PostgreSQL advisory lock on the eventId, held on one dedicated connection while `work` runs. */
export class PostgresEventLock extends EventLock {
  constructor(private readonly dataSource: DataSource) {
    super();
  }

  async runExclusively<T>(eventId: string, work: () => Promise<T>): Promise<T> {
    const runner = this.dataSource.createQueryRunner();
    await runner.connect();
    try {
      await runner.query('SELECT pg_advisory_lock(hashtextextended($1, 0))', [
        eventId,
      ]);
      try {
        return await work();
      } finally {
        await runner.query(
          'SELECT pg_advisory_unlock(hashtextextended($1, 0))',
          [eventId],
        );
      }
    } finally {
      await runner.release();
    }
  }
}
