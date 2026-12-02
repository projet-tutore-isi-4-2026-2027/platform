import { AccountStatus } from '../../../domain/model/account-status.enum.js';
import { AccountMapper } from './account.mapper.js';
import { AccountOrmEntity } from '../entities/account.orm-entity.js';

describe('AccountMapper', () => {
  it('maps ORM column properties to and from the domain aggregate', () => {
    const mapper = new AccountMapper();
    const createdAt = new Date('2026-01-01T00:00:00.000Z');
    const photoUpdatedAt = new Date('2026-01-02T00:00:00.000Z');
    const deletedAt = new Date('2026-01-03T00:00:00.000Z');
    const orm = Object.assign(new AccountOrmEntity(), {
      id: 'account-id',
      status: AccountStatus.DELETED,
      version: 4,
      createdAt,
      updatedAt: deletedAt,
      deletedAt,
      firstName: 'Utilisateur',
      lastName: 'supprimé',
      locale: 'fr',
      role: 'DRIVER',
      photoKey: null,
      photoUpdatedAt,
      identitySyncedAt: createdAt,
    });

    const account = mapper.toDomain(orm);
    const mappedOrm = mapper.toOrm(account);

    expect(account.deletedAt).toEqual(deletedAt);
    expect(account.photoKey).toBeNull();
    expect(mappedOrm.deletedAt).toEqual(deletedAt);
    expect(mappedOrm.version).toBe(4);
  });
});
