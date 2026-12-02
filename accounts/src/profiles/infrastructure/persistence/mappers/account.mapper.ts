import {
  Account,
  type AccountState,
} from '../../../domain/model/account.aggregate.js';
import { AccountOrmEntity } from '../entities/account.orm-entity.js';

export class AccountMapper {
  toDomain(orm: AccountOrmEntity): Account {
    const state: AccountState = {
      id: orm.id,
      status: orm.status,
      version: orm.version,
      createdAt: orm.createdAt,
      updatedAt: orm.updatedAt,
      deletedAt: orm.deletedAt,
      firstName: orm.firstName,
      lastName: orm.lastName,
      locale: orm.locale,
      role: orm.role,
      photoKey: orm.photoKey,
      photoUpdatedAt: orm.photoUpdatedAt,
      identitySyncedAt: orm.identitySyncedAt,
    };
    return Account.reconstitute(state);
  }

  toOrm(domain: Account): AccountOrmEntity {
    return Object.assign(new AccountOrmEntity(), {
      id: domain.id,
      status: domain.status,
      version: domain.version,
      createdAt: domain.createdAt,
      updatedAt: domain.updatedAt,
      deletedAt: domain.deletedAt,
      firstName: domain.firstName,
      lastName: domain.lastName,
      locale: domain.locale,
      role: domain.role,
      photoKey: domain.photoKey,
      photoUpdatedAt: domain.photoUpdatedAt,
      identitySyncedAt: domain.identitySyncedAt,
    });
  }
}
