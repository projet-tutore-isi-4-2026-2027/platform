import {
  AccountNotModifiableException,
  AccountVersionConflictException,
} from '../exceptions/account.exceptions.js';
import { Account } from './account.aggregate.js';
import { AccountStatus } from './account-status.enum.js';

const now = new Date('2026-01-01T00:00:00.000Z');

function accountWithStatus(status: AccountStatus): Account {
  return Account.reconstitute({
    id: 'account-id',
    status,
    version: 3,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    firstName: null,
    lastName: null,
    locale: 'fr',
    role: 'DRIVER',
    photoKey: null,
    photoUpdatedAt: null,
    identitySyncedAt: new Date(0),
  });
}

describe('Account aggregate', () => {
  it('updates profile fields only when the expected version matches', () => {
    const account = accountWithStatus(AccountStatus.ACTIVE);

    expect(account.updateProfile({ firstName: 'Ada' }, 3, now)).toBe(true);
    expect(account.firstName).toBe('Ada');
    expect(account.updatedAt).toEqual(now);
    expect(() =>
      account.updateProfile({ lastName: 'Lovelace' }, 2, now),
    ).toThrow(AccountVersionConflictException);
  });

  it('does not allow profile edits while deletion is pending', () => {
    const account = accountWithStatus(AccountStatus.PENDING_DELETION);

    expect(() => account.updateProfile({ firstName: 'Ada' }, 3, now)).toThrow(
      AccountNotModifiableException,
    );
  });

  it('anonymizes the profile and is idempotent', () => {
    const account = accountWithStatus(AccountStatus.ACTIVE);
    account.attachPhoto('photos/account.jpg', now);

    account.anonymize(now);
    account.anonymize(new Date('2026-02-01T00:00:00.000Z'));

    expect(account.status).toBe(AccountStatus.DELETED);
    expect(account.firstName).toBe('Utilisateur');
    expect(account.lastName).toBe('supprimé');
    expect(account.photoKey).toBeNull();
    expect(account.deletedAt).toEqual(now);
  });

  it('ignores stale identity updates', () => {
    const account = accountWithStatus(AccountStatus.ACTIVE);
    account.applyIdentityChanges(
      new Date('2026-02-01T00:00:00.000Z'),
      { role: 'ADMIN' },
      now,
    );

    expect(
      account.applyIdentityChanges(
        new Date('2026-01-15T00:00:00.000Z'),
        { role: 'DRIVER' },
        now,
      ),
    ).toBe(false);
    expect(account.role).toBe('ADMIN');
  });
});
