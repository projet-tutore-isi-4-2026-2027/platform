import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { getOrCreateAccount } from '../commands/account-command.helpers.js';
import { UpdateAccountIdentityCommand } from '../commands/identity-account.commands.js';

@CommandHandler(UpdateAccountIdentityCommand)
export class UpdateAccountIdentityHandler implements ICommandHandler<UpdateAccountIdentityCommand> {
  constructor(private readonly accounts: AccountRepository) {}

  async execute(command: UpdateAccountIdentityCommand): Promise<void> {
    const account = await getOrCreateAccount(this.accounts, command.userId);

    if (account.applyIdentityChanges(command.occurredAt, command.changes)) {
      await this.accounts.save(account);
    }
  }
}
