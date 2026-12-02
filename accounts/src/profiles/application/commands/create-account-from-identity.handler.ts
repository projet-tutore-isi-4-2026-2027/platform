import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { CreateAccountFromIdentityCommand } from './create-account-from-identity.command.js';

@CommandHandler(CreateAccountFromIdentityCommand)
export class CreateAccountFromIdentityHandler implements ICommandHandler<CreateAccountFromIdentityCommand> {
  constructor(private readonly accounts: AccountRepository) {}

  async execute(command: CreateAccountFromIdentityCommand): Promise<Account> {
    if (await this.accounts.existsById(command.userId)) {
      return this.accounts.findById(command.userId);
    }

    const account = Account.createFromIdentity(
      command.userId,
      command.role,
      command.locale,
      command.occurredAt,
    );
    account.applyIdentityChanges(command.occurredAt, {
      role: command.role,
      locale: command.locale,
    });
    return this.accounts.save(account);
  }
}
