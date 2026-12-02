import type { AccountStatus } from '../model/account-status.enum.js';
import type { Account } from '../model/account.aggregate.js';

export interface FindAccountsPage {
  offset: number;
  limit: number;
  status?: AccountStatus;
  role?: string;
  search?: string;
  sortBy?: 'createdAt' | 'lastName';
  sortDirection?: 'asc' | 'desc';
}

export interface AccountsPage {
  items: Account[];
  totalItems: number;
}

export abstract class AccountRepository {
  abstract findById(id: string): Promise<Account>;
  abstract findAllPaginated(page: FindAccountsPage): Promise<AccountsPage>;
  abstract save(account: Account): Promise<Account>;
  abstract existsById(id: string): Promise<boolean>;
}
