import { Injectable } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import type { AuthenticatedUser } from '../../shared/presentation/security/authenticated-user.interface.js';
import { ApiException } from '../../shared/presentation/filters/api-exception.js';
import { AccountNotFoundException } from '../domain/exceptions/account.exceptions.js';
import type { Account } from '../domain/model/account.aggregate.js';
import { AnonymizeAccountCommand } from '../application/commands/anonymize-account.command.js';
import { CreateAccountFromIdentityCommand } from '../application/commands/create-account-from-identity.command.js';
import { DeleteProfilePhotoCommand } from '../application/commands/delete-profile-photo.command.js';
import { UpdateMyProfileCommand } from '../application/commands/update-my-profile.command.js';
import { UploadProfilePhotoCommand } from '../application/commands/upload-profile-photo.command.js';
import { GetAccountByIdQuery } from '../application/queries/get-account-by-id.query.js';
import { GetMyProfileQuery } from '../application/queries/get-my-profile.query.js';
import { GetProfilePhotoQuery } from '../application/queries/get-profile-photo.query.js';
import {
  ListAccountsQuery,
  type ListAccountsResult,
} from '../application/queries/list-accounts.query.js';
import {
  AccountListItemDto,
  AccountProfileDto,
  ProfilePhotoDto,
  type ListAccountsDto,
  type PaginatedAccountsDto,
  UploadProfilePhotoDto,
} from './dto/account-profile.dto.js';
import { parseIfMatchVersion } from '../presentation/http/if-match.version.js';

@Injectable()
export class ProfilesFacade {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  async getMyProfile(user: AuthenticatedUser): Promise<AccountProfileDto> {
    let account: Account;
    try {
      account = await this.queryBus.execute<GetMyProfileQuery, Account>(
        new GetMyProfileQuery(user.userId),
      );
    } catch (error) {
      if (!(error instanceof AccountNotFoundException)) throw error;
      account = await this.commandBus.execute<
        CreateAccountFromIdentityCommand,
        Account
      >(new CreateAccountFromIdentityCommand(user.userId, user.role));
    }
    return new AccountProfileDto(account);
  }

  async updateMyProfile(
    user: AuthenticatedUser,
    dto: {
      firstName?: string;
      lastName?: string;
      locale?: string;
    },
    ifMatchHeader?: string,
  ): Promise<AccountProfileDto> {
    const changes: {
      firstName?: string;
      lastName?: string;
      locale?: string;
    } = {};
    if (typeof dto.firstName === 'string') changes.firstName = dto.firstName;
    if (typeof dto.lastName === 'string') changes.lastName = dto.lastName;
    if (typeof dto.locale === 'string') changes.locale = dto.locale;

    const account = await this.commandBus.execute<
      UpdateMyProfileCommand,
      Account
    >(
      new UpdateMyProfileCommand(
        user.userId,
        user.role,
        changes,
        parseIfMatchVersion(ifMatchHeader),
      ),
    );
    return new AccountProfileDto(account);
  }

  async uploadProfilePhoto(
    user: AuthenticatedUser,
    file: UploadProfilePhotoDto | undefined,
  ): Promise<AccountProfileDto> {
    if (!file) {
      throw new ApiException(
        400,
        'ACCOUNTS_INVALID_PHOTO',
        'A file is required',
        [{ field: 'file', code: 'REQUIRED' }],
      );
    }

    const account = await this.commandBus.execute<
      UploadProfilePhotoCommand,
      Account
    >(
      new UploadProfilePhotoCommand(
        user.userId,
        user.role,
        file.buffer,
        file.size,
      ),
    );
    return new AccountProfileDto(account);
  }

  async deleteProfilePhoto(
    user: AuthenticatedUser,
  ): Promise<AccountProfileDto> {
    const account = await this.commandBus.execute<
      DeleteProfilePhotoCommand,
      Account
    >(new DeleteProfilePhotoCommand(user.userId, user.role));
    return new AccountProfileDto(account);
  }

  async getAccountById(accountId: string): Promise<AccountProfileDto> {
    const account = await this.queryBus.execute<GetAccountByIdQuery, Account>(
      new GetAccountByIdQuery(accountId),
    );
    return new AccountProfileDto(account);
  }

  async listAccounts(query: ListAccountsDto): Promise<PaginatedAccountsDto> {
    const page = query.page ?? 1;
    const size = query.size ?? 20;
    const [sortField, sortDirection] = (query.sort ?? 'createdAt,desc').split(
      ',',
    );
    const result = await this.queryBus.execute<
      ListAccountsQuery,
      ListAccountsResult
    >(
      new ListAccountsQuery(
        page,
        size,
        query.status,
        query.role,
        query.search,
        sortField === 'lastName' ? 'lastName' : 'createdAt',
        sortDirection === 'asc' ? 'asc' : 'desc',
      ),
    );
    return {
      items: result.items.map((account) => new AccountListItemDto(account)),
      page: result.page,
    };
  }

  async getProfilePhoto(accountId: string): Promise<ProfilePhotoDto> {
    const photo = await this.queryBus.execute<
      GetProfilePhotoQuery,
      ProfilePhotoDto
    >(new GetProfilePhotoQuery(accountId));
    return new ProfilePhotoDto(photo.body, photo.contentType);
  }

  async anonymizeAccount(
    userId: string,
    occurredAt: Date,
  ): Promise<AccountProfileDto> {
    const account = await this.commandBus.execute<
      AnonymizeAccountCommand,
      Account
    >(new AnonymizeAccountCommand(userId, occurredAt));
    return new AccountProfileDto(account);
  }
}
