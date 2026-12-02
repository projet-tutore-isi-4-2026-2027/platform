import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AccountNotFoundException,
  AccountVersionConflictException,
} from '../../../domain/exceptions/account.exceptions.js';
import { AccountStatus } from '../../../domain/model/account-status.enum.js';
import type { Account } from '../../../domain/model/account.aggregate.js';
import {
  AccountRepository,
  type AccountsPage,
  type FindAccountsPage,
} from '../../../domain/repositories/account.repository.js';
import { AccountOrmEntity } from '../entities/account.orm-entity.js';
import { AccountMapper } from '../mappers/account.mapper.js';

const SEARCH_TEXT = `accounts_profiles.immutable_unaccent(lower(coalesce("account"."first_name", '') || ' ' || coalesce("account"."last_name", '')))`;

const escapeLike = (term: string) => term.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class PgAccountRepository extends AccountRepository {
  constructor(
    @InjectRepository(AccountOrmEntity)
    private readonly repository: Repository<AccountOrmEntity>,
    private readonly mapper: AccountMapper,
  ) {
    super();
  }

  async findById(id: string): Promise<Account> {
    const orm = await this.repository.findOneBy({ id });
    if (!orm) throw new AccountNotFoundException(id);
    return this.mapper.toDomain(orm);
  }

  async findAllPaginated(page: FindAccountsPage): Promise<AccountsPage> {
    const query = this.repository.createQueryBuilder('account');
    if (page.status) {
      query.andWhere('account.status = :status', { status: page.status });
    } else {
      query.andWhere('account.status <> :deleted', {
        deleted: AccountStatus.DELETED,
      });
    }
    if (page.role) {
      query.andWhere('account.role = :role', { role: page.role });
    }
    if (page.search) {
      query.andWhere(
        `${SEARCH_TEXT} LIKE '%' || accounts_profiles.immutable_unaccent(lower(:search)) || '%'`,
        { search: escapeLike(page.search) },
      );
    }

    query
      .orderBy(
        page.sortBy === 'lastName' ? 'account.lastName' : 'account.createdAt',
        page.sortDirection === 'asc' ? 'ASC' : 'DESC',
        'NULLS LAST',
      )
      .addOrderBy('account.id', 'ASC')
      .skip(page.offset)
      .take(page.limit);

    const [ormItems, totalItems] = await query.getManyAndCount();
    return {
      items: ormItems.map((orm) => this.mapper.toDomain(orm)),
      totalItems,
    };
  }

  async save(account: Account): Promise<Account> {
    const orm = this.mapper.toOrm(account);

    if (account.version === 0) {
      orm.version = 1;
      await this.repository
        .createQueryBuilder()
        .insert()
        .into(AccountOrmEntity)
        .values(orm)
        .orIgnore()
        .execute();
      return this.findById(account.id);
    }

    const { id, version, ...changes } = orm;
    const result = await this.repository
      .createQueryBuilder()
      .update(AccountOrmEntity)
      .set({ ...changes, version: () => '"version" + 1' })
      .where('"id" = :id AND "version" = :version', { id, version })
      .execute();

    if (!result.affected) {
      if (!(await this.existsById(id))) throw new AccountNotFoundException(id);
      throw new AccountVersionConflictException(id);
    }

    return this.findById(id);
  }

  existsById(id: string): Promise<boolean> {
    return this.repository.existsBy({ id });
  }
}
