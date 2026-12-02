import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { Role } from '../../domain/model/role.enum.js';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountStatus } from '../../domain/model/account-status.enum.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { PhotoStorage } from '../ports/photo-storage.port.js';
import { AnonymizeAccountCommand } from './anonymize-account.command.js';

@CommandHandler(AnonymizeAccountCommand)
export class AnonymizeAccountHandler implements ICommandHandler<AnonymizeAccountCommand> {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly storage: PhotoStorage,
  ) {}

  async execute(command: AnonymizeAccountCommand): Promise<Account> {
    const account = (await this.accounts.existsById(command.userId))
      ? await this.accounts.findById(command.userId)
      : Account.createFromIdentity(command.userId, Role.DRIVER);
    const photoKey =
      account.status === AccountStatus.DELETED ? null : account.photoKey;

    account.applyIdentityChanges(command.occurredAt, { anonymize: true });

    if (photoKey) await this.storage.delete(photoKey);
    return this.accounts.save(account);
  }
}
