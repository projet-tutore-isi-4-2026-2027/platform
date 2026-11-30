import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiException } from '../common/errors/api-exception.js';
import { Account } from './account.entity.js';
import { AccountStatus } from './account.enums.js';
import { ListAccountsQueryDto } from './dto/list-accounts-query.dto.js';

// Cette expression doit être IDENTIQUE à celle de l'index créé par la migration, sinon PostgreSQL ne l'utilise pas
const SEARCH_TEXT =
  `accounts_profiles.immutable_unaccent(lower(coalesce("a"."first_name", '') || ' ' || coalesce("a"."last_name", '')))`;

// Dans un LIKE, % et _ sont des jokers : on les neutralise pour qu'ils soient cherchés comme de simples caractères
const escapeLike = (term: string) => term.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class AccountsAdminService {
  constructor(@InjectRepository(Account) private readonly repo: Repository<Account>) {}

  async list(query: ListAccountsQueryDto) {
    const page = query.page ?? 1;
    const size = query.size ?? 20;
    const [sortField, sortDirection] = (query.sort ?? 'createdAt,desc').split(',');

    const qb = this.repo.createQueryBuilder('a');

    // Les comptes supprimés n'apparaissent que si on demande explicitement status=DELETED
    if (query.status) {
      qb.andWhere('a.status = :status', { status: query.status });
    } else {
      qb.andWhere('a.status <> :deleted', { deleted: AccountStatus.DELETED });
    }
    if (query.role) {
      qb.andWhere('a.role = :role', { role: query.role });
    }
    if (query.search) {
      qb.andWhere(
        `${SEARCH_TEXT} LIKE '%' || accounts_profiles.immutable_unaccent(lower(:search)) || '%'`,
        { search: escapeLike(query.search) },
      );
    }

    qb.orderBy(
      sortField === 'lastName' ? 'a.lastName' : 'a.createdAt',
      sortDirection === 'asc' ? 'ASC' : 'DESC',
      'NULLS LAST',
    )
      .addOrderBy('a.id', 'ASC') // départage les égalités pour que les pages restent stables
      .skip((page - 1) * size)
      .take(size);

    const [items, totalItems] = await qb.getManyAndCount();

    return {
      items,
      page: { number: page, size, totalItems, totalPages: Math.ceil(totalItems / size) },
    };
  }

  async getById(id: string): Promise<Account> {
    const account = await this.repo.findOneBy({ id });
    if (!account) {
      throw new ApiException(404, 'ACCOUNT_NOT_FOUND', 'Account not found');
    }
    return account;
  }
}