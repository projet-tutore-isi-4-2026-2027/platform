import { Repository } from 'typeorm';
import { Account } from '../../../domain/model/account.aggregate.js';
import { AccountStatus } from '../../../domain/model/account-status.enum.js';
import { AccountVersionConflictException } from '../../../domain/exceptions/account.exceptions.js';
import { AccountMapper } from '../mappers/account.mapper.js';
import { AccountOrmEntity } from '../entities/account.orm-entity.js';
import { PgAccountRepository } from './pg-account.repository.js';

describe('PgAccountRepository', () => {
  it('uses the aggregate version in its conditional update and reports a conflict', async () => {
    const execute = vi.fn().mockResolvedValue({ affected: 0 });
    const builder = {
      update: vi.fn().mockReturnThis(),
      set: vi.fn().mockReturnThis(),
      where: vi.fn().mockReturnThis(),
      execute,
    };
    const ormRepository = {
      createQueryBuilder: vi.fn().mockReturnValue(builder),
      existsBy: vi.fn().mockResolvedValue(true),
    } as unknown as Repository<AccountOrmEntity>;
    const repository = new PgAccountRepository(
      ormRepository,
      new AccountMapper(),
    );
    const now = new Date('2026-01-01T00:00:00.000Z');
    const account = Account.reconstitute({
      id: 'account-id',
      status: AccountStatus.ACTIVE,
      version: 7,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      firstName: 'Ada',
      lastName: null,
      locale: 'fr',
      role: 'DRIVER',
      photoKey: null,
      photoUpdatedAt: null,
      identitySyncedAt: new Date(0),
    });

    await expect(repository.save(account)).rejects.toBeInstanceOf(
      AccountVersionConflictException,
    );
    expect(builder.where).toHaveBeenCalledWith(
      '"id" = :id AND "version" = :version',
      {
        id: 'account-id',
        version: 7,
      },
    );
  });
});
