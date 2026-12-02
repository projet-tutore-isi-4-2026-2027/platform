import { Account } from '../../domain/model/account.aggregate.js';
import { AccountStatus } from '../../domain/model/account-status.enum.js';
import { AccountProfileDto } from './account-profile.dto.js';

describe('AccountProfileDto', () => {
  it('serializes profile fields in camelCase and dates as UTC ISO strings', () => {
    const account = Account.reconstitute({
      id: 'a7b5beca-6920-44bf-b5cb-e515caf4c8db',
      status: AccountStatus.ACTIVE,
      version: 2,
      createdAt: new Date('2026-01-02T03:04:05.000Z'),
      updatedAt: new Date('2026-01-03T04:05:06.000Z'),
      deletedAt: null,
      firstName: 'Ada',
      lastName: 'Lovelace',
      locale: 'en',
      role: 'DRIVER',
      photoKey: null,
      photoUpdatedAt: null,
      identitySyncedAt: new Date(0),
    });

    expect(new AccountProfileDto(account)).toEqual({
      id: account.id,
      firstName: 'Ada',
      lastName: 'Lovelace',
      locale: 'en',
      photoUrl: null,
      profileCompleted: true,
      role: 'DRIVER',
      status: AccountStatus.ACTIVE,
      createdAt: '2026-01-02T03:04:05.000Z',
      updatedAt: '2026-01-03T04:05:06.000Z',
      version: 2,
    });
  });
});
