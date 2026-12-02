import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { UpdateMyProfileCommand } from './update-my-profile.command.js';
import { getOrCreateAccount } from './account-command.helpers.js';

@CommandHandler(UpdateMyProfileCommand)
export class UpdateMyProfileHandler implements ICommandHandler<UpdateMyProfileCommand> {
  constructor(private readonly accounts: AccountRepository) {}

  async execute(command: UpdateMyProfileCommand): Promise<Account> {
    const account = await getOrCreateAccount(
      this.accounts,
      command.userId,
      command.role,
    );
    if (!account.updateProfile(command.changes, command.expectedVersion)) {
      return account;
    }
    return this.accounts.save(account);
  }
}
