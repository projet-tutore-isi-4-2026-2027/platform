import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { GetAccountByIdQuery } from './get-account-by-id.query.js';

@QueryHandler(GetAccountByIdQuery)
export class GetAccountByIdHandler implements IQueryHandler<GetAccountByIdQuery> {
  constructor(private readonly accounts: AccountRepository) {}

  execute(query: GetAccountByIdQuery): Promise<Account> {
    return this.accounts.findById(query.accountId);
  }
}
