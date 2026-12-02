import type { AccountStatus } from '../../domain/model/account-status.enum.js';
import type { Account } from '../../domain/model/account.aggregate.js';

export interface ListAccountsResult {
  items: Account[];
  totalItems: number;
  page: {
    number: number;
    size: number;
    totalItems: number;
    totalPages: number;
  };
}

export class ListAccountsQuery {
  constructor(
    public readonly page: number,
    public readonly size: number,
    public readonly status?: AccountStatus,
    public readonly role?: string,
    public readonly search?: string,
    public readonly sortBy: 'createdAt' | 'lastName' = 'createdAt',
    public readonly sortDirection: 'asc' | 'desc' = 'desc',
  ) {}
}
