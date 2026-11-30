import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { AuthenticatedUser } from '../../auth/authenticated-user.js';
import { ApiException } from '../../common/errors/api-exception.js';
import { Account } from '../account.entity.js';
import { AccountsService } from '../accounts.service.js';
import { ImageProcessor } from './image-processor.port.js';
import { PhotoStorage, StoredPhoto } from './photo-storage.port.js';

@Injectable()
export class AccountPhotosService {
  private readonly logger = new Logger(AccountPhotosService.name);
  private readonly maxBytes: number;

  constructor(
    @InjectRepository(Account) private readonly repo: Repository<Account>,
    private readonly accounts: AccountsService,
    private readonly storage: PhotoStorage,
    private readonly images: ImageProcessor,
    config: ConfigService,
  ) {
    this.maxBytes = Number(config.get<string>('PHOTO_MAX_BYTES', '5242880'));
  }

  async upload(user: AuthenticatedUser, file: Express.Multer.File | undefined): Promise<Account> {
    if (!file) {
      throw new ApiException(400, 'VALIDATION_FAILED', 'A file is required', [
        { field: 'file', code: 'REQUIRED' },
      ]);
    }
    if (file.size > this.maxBytes) {
      throw new ApiException(413, 'ACCOUNT_PHOTO_TOO_LARGE', 'The photo exceeds the 5 MB limit');
    }

    const account = await this.accounts.getOrCreate(user);

    const jpeg = await this.images.toAvatar(file.buffer);
    const now = new Date();
    const key = `accounts/${account.id}/photo-${now.getTime()}.jpg`;
    const previousKey = account.photoObjectKey;

    await this.storage.put(key, jpeg, 'image/jpeg');
    try {
      await this.repo.update({ id: account.id }, { photoObjectKey: key, photoUpdatedAt: now });
    } catch (error) {
      await this.storage.delete(key).catch(() => undefined); // on ne laisse pas une photo orpheline
      throw error;
    }

    // L'ancienne photo n'est supprimée qu'après l'enregistrement de la nouvelle
    if (previousKey) await this.deleteQuietly(previousKey);

    return this.repo.findOneByOrFail({ id: account.id });
  }

  async remove(user: AuthenticatedUser): Promise<Account> {
    const account = await this.accounts.getOrCreate(user);
    const key = account.photoObjectKey;
    if (!key) throw this.notFound();

    await this.repo.update({ id: account.id }, { photoObjectKey: null, photoUpdatedAt: null });
    await this.deleteQuietly(key);

    return this.repo.findOneByOrFail({ id: account.id });
  }

  async read(accountId: string): Promise<StoredPhoto> {
    const account = await this.repo.findOneBy({ id: accountId });
    if (!account?.photoObjectKey) throw this.notFound();
    const photo = await this.storage.get(account.photoObjectKey);
    if (!photo) throw this.notFound();
    return photo;
  }

  // Supprimer un fichier devenu inutile ne doit pas faire échouer la requête de l'utilisateur
  private async deleteQuietly(key: string): Promise<void> {
    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(`Suppression de ${key} impossible : ${(error as Error).message}`);
    }
  }

  private notFound(): ApiException {
    return new ApiException(404, 'ACCOUNT_PHOTO_NOT_FOUND', 'No photo for this account');
  }
}