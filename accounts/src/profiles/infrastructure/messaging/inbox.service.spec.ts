import type { Repository } from 'typeorm';
import { InboxMessageOrmEntity } from '../persistence/entities/inbox-message.orm-entity.js';
import { InboxService } from './inbox.service.js';

describe('InboxService', () => {
  it('reports only completed inbox events as processed', async () => {
    const repository = {
      findOneBy: vi
        .fn()
        .mockResolvedValueOnce({ processedAt: new Date() })
        .mockResolvedValueOnce({ processedAt: null })
        .mockResolvedValueOnce(null),
    } as unknown as Repository<InboxMessageOrmEntity>;
    const inbox = new InboxService(repository);

    await expect(inbox.isProcessed('event-1')).resolves.toBe(true);
    await expect(inbox.isProcessed('event-2')).resolves.toBe(false);
    await expect(inbox.isProcessed('event-3')).resolves.toBe(false);
  });

  it('marks an event processed after handling', async () => {
    const upsert = vi.fn().mockResolvedValue(undefined);
    const repository = {
      upsert,
    } as unknown as Repository<InboxMessageOrmEntity>;
    const inbox = new InboxService(repository);

    await inbox.markProcessed('event-1', 'identity.user.registered');

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'event-1',
        eventType: 'identity.user.registered',
        processedAt: expect.any(Date),
      }),
      ['eventId'],
    );
  });
});
