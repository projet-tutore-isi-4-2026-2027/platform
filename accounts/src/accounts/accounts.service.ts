import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiException } from '../common/errors/api-exception.js';
import type { AuthenticatedUser } from '../auth/authenticated-user.js';
import { Account } from './account.entity.js';
import { AccountStatus } from './account.enums.js';
import { UpdateAccountDto } from './dto/update-account.dto.js';

@Injectable()
export class AccountsService {
  constructor(@InjectRepository(Account) private readonly repo: Repository<Account>) {}

  // Retourne le compte de l'utilisateur ; le crée à partir du jeton s'il n'existe pas encore (spécification 7.1)
  async getOrCreate(user: AuthenticatedUser): Promise<Account> {
    const existing = await this.repo.findOneBy({ id: user.id });
    if (existing) return existing;

    // ON CONFLICT DO NOTHING : si l'événement identity.user.registered crée le compte au même instant, aucune erreur
    await this.repo
      .createQueryBuilder()
      .insert()
      .into(Account)
      .values({
        id: user.id,
        role: user.role,
        status: AccountStatus.ACTIVE,
        identitySyncedAt: new Date(0), // 1970-01-01 : on ne sait pas quand le compte a été créé dans l'identité
      })
      .orIgnore()
      .execute();

    return this.repo.findOneByOrFail({ id: user.id });
  }

  async updateProfile(
    user: AuthenticatedUser,
    dto: UpdateAccountDto,
    ifMatchHeader?: string,
  ): Promise<Account> {
    const ifMatch = this.parseIfMatch(ifMatchHeader);
    const account = await this.getOrCreate(user);

    if (account.status === AccountStatus.PENDING_DELETION || account.status === AccountStatus.DELETED) {
      throw new ApiException(422, 'ACCOUNT_NOT_EDITABLE', 'This account can no longer be edited');
    }

    // On ne retient que les champs réellement envoyés
    const changes: Partial<Pick<Account, 'firstName' | 'lastName' | 'locale'>> = {};
    if (typeof dto.firstName === 'string') changes.firstName = dto.firstName;
    if (typeof dto.lastName === 'string') changes.lastName = dto.lastName;
    if (typeof dto.locale === 'string') changes.locale = dto.locale;

    if (Object.keys(changes).length === 0) {
      if (ifMatch !== undefined && ifMatch !== account.version) throw this.versionConflict();
      return account;
    }

    // Si If-Match est fourni, la modification n'a lieu que si la version est toujours la même
    const result = await this.repo.update(
      ifMatch === undefined ? { id: account.id } : { id: account.id, version: ifMatch },
      changes,
    );
    if (result.affected === 0) throw this.versionConflict();

    return this.repo.findOneByOrFail({ id: account.id });
  }

  private versionConflict(): ApiException {
    return new ApiException(409, 'ACCOUNT_VERSION_CONFLICT', 'The profile was modified in the meantime');
  }

  // L'en-tête vaut "3" (avec ou sans guillemets, avec ou sans W/) ; on en tire le numéro de version
  private parseIfMatch(header?: string): number | undefined {
    if (header === undefined) return undefined;
    const cleaned = header.trim().replace(/^W\//, '').replace(/^"|"$/g, '');
    const version = Number(cleaned);
    if (cleaned === '' || !Number.isInteger(version) || version < 0) {
      throw new ApiException(400, 'VALIDATION_FAILED', 'Invalid If-Match header', [
        { field: 'If-Match', code: 'INVALID_FORMAT' },
      ]);
    }
    return version;
  }
}