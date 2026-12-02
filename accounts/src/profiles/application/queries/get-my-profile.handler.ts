import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { GetMyProfileQuery } from './get-my-profile.query.js';

@QueryHandler(GetMyProfileQuery)
export class GetMyProfileHandler implements IQueryHandler<GetMyProfileQuery> {
  constructor(private readonly accounts: AccountRepository) {}

  execute(query: GetMyProfileQuery): Promise<Account> {
    return this.accounts.findById(query.userId);
  }
}
