import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import {
  ListAccountsQuery,
  type ListAccountsResult,
} from './list-accounts.query.js';

@QueryHandler(ListAccountsQuery)
export class ListAccountsHandler implements IQueryHandler<
  ListAccountsQuery,
  ListAccountsResult
> {
  constructor(private readonly accounts: AccountRepository) {}

  async execute(query: ListAccountsQuery): Promise<ListAccountsResult> {
    const { items, totalItems } = await this.accounts.findAllPaginated({
      offset: (query.page - 1) * query.size,
      limit: query.size,
      status: query.status,
      role: query.role,
      search: query.search,
      sortBy: query.sortBy,
      sortDirection: query.sortDirection,
    });

    return {
      items,
      totalItems,
      page: {
        number: query.page,
        size: query.size,
        totalItems,
        totalPages: Math.ceil(totalItems / query.size),
      },
    };
  }
}
