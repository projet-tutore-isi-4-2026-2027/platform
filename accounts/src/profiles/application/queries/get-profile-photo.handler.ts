import { QueryHandler, type IQueryHandler } from '@nestjs/cqrs';
import { ApiException } from '../../../shared/presentation/filters/api-exception.js';
import { AccountNotFoundException } from '../../domain/exceptions/account.exceptions.js';
import type { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';
import { PhotoStorage, type StoredPhoto } from '../ports/photo-storage.port.js';
import { GetProfilePhotoQuery } from './get-profile-photo.query.js';

@QueryHandler(GetProfilePhotoQuery)
export class GetProfilePhotoHandler implements IQueryHandler<
  GetProfilePhotoQuery,
  StoredPhoto
> {
  constructor(
    private readonly accounts: AccountRepository,
    private readonly storage: PhotoStorage,
  ) {}

  async execute(query: GetProfilePhotoQuery): Promise<StoredPhoto> {
    let account: Account;
    try {
      account = await this.accounts.findById(query.accountId);
    } catch (error) {
      if (error instanceof AccountNotFoundException) throw this.notFound();
      throw error;
    }
    if (!account.photoKey) throw this.notFound();
    const photo = await this.storage.get(account.photoKey);
    if (!photo) throw this.notFound();
    return photo;
  }

  private notFound(): ApiException {
    return new ApiException(
      404,
      'ACCOUNTS_PHOTO_NOT_FOUND',
      'No photo for this account',
    );
  }
}
