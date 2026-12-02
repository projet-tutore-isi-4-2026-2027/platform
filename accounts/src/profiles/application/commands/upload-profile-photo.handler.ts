import { CommandHandler, type ICommandHandler } from '@nestjs/cqrs';
import { ConfigService } from '@nestjs/config';
import { Injectable, Logger } from '@nestjs/common';
import { ApiException } from '../../../shared/presentation/filters/api-exception.js';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { ImageProcessor } from '../ports/image-processor.port.js';
import { PhotoStorage } from '../ports/photo-storage.port.js';
import { getOrCreateAccount } from './account-command.helpers.js';
import { UploadProfilePhotoCommand } from './upload-profile-photo.command.js';

@Injectable()
@CommandHandler(UploadProfilePhotoCommand)
export class UploadProfilePhotoHandler implements ICommandHandler<UploadProfilePhotoCommand> {
  private readonly logger = new Logger(UploadProfilePhotoHandler.name);
  private readonly maxBytes: number;

  constructor(
    private readonly accounts: AccountRepository,
    private readonly images: ImageProcessor,
    private readonly storage: PhotoStorage,
    config: ConfigService,
  ) {
    this.maxBytes = Number(config.get<string>('PHOTO_MAX_BYTES', '5242880'));
  }

  async execute(command: UploadProfilePhotoCommand): Promise<Account> {
    if (!command.file || command.fileSize === undefined) {
      throw new ApiException(
        400,
        'ACCOUNTS_INVALID_PHOTO',
        'A file is required',
        [{ field: 'file', code: 'REQUIRED' }],
      );
    }

    if (command.fileSize > this.maxBytes) {
      throw new ApiException(
        413,
        'ACCOUNTS_PHOTO_TOO_LARGE',
        'The photo exceeds the 5 MB limit',
      );
    }

    const account = await getOrCreateAccount(
      this.accounts,
      command.userId,
      command.role,
    );
    const jpeg = await this.images.toAvatar(command.file);
    const now = new Date();
    const key = `accounts/${account.id}/photo-${now.getTime()}.jpg`;
    const previousKey = account.photoKey;

    await this.storage.put(key, jpeg, 'image/jpeg');
    account.attachPhoto(key, now);
    let updatedAccount: Account;
    try {
      updatedAccount = await this.accounts.save(account);
    } catch (error) {
      await this.storage.delete(key).catch(() => undefined);
      throw error;
    }

    if (previousKey) await this.deleteQuietly(previousKey);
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
