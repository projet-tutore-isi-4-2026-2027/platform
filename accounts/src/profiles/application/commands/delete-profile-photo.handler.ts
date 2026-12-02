import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { Injectable, Logger } from '@nestjs/common';
import { ApiException } from '../../../shared/presentation/filters/api-exception.js';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { PhotoStorage } from '../ports/photo-storage.port.js';
import { getOrCreateAccount } from './account-command.helpers.js';
import { DeleteProfilePhotoCommand } from './delete-profile-photo.command.js';

@Injectable()
@CommandHandler(DeleteProfilePhotoCommand)
export class DeleteProfilePhotoHandler implements ICommandHandler<DeleteProfilePhotoCommand> {
  private readonly logger = new Logger(DeleteProfilePhotoHandler.name);

  constructor(
    private readonly accounts: AccountRepository,
    private readonly storage: PhotoStorage,
  ) {}

  async execute(command: DeleteProfilePhotoCommand): Promise<Account> {
    const account = await getOrCreateAccount(
      this.accounts,
      command.userId,
      command.role,
    );
    const key = account.removePhoto();
    if (!key) {
      throw new ApiException(
        404,
        'ACCOUNTS_PHOTO_NOT_FOUND',
        'No photo for this account',
      );
    }

    const updatedAccount = await this.accounts.save(account);
    await this.deleteQuietly(key);
    return updatedAccount;
  }

  private async deleteQuietly(key: string): Promise<void> {
    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(
        `Suppression de ${key} impossible : ${(error as Error).message}`,
      );
    }
  }
}
