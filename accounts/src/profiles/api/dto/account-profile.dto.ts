import type { Account } from '../../domain/model/account.aggregate.js';
import type { AccountStatus } from '../../domain/model/account-status.enum.js';
import type { Readable } from 'node:stream';

function photoUrlOf(account: Account): string | null {
  if (!account.photoKey) return null;
  const photoVersion = Math.floor(
    (account.photoUpdatedAt ?? account.updatedAt).getTime() / 1000,
  );
  return `/api/v1/accounts/${account.id}/photo?v=${photoVersion}`;
}

export class AccountProfileDto {
  id: string;
  firstName: string | null;
  lastName: string | null;
  locale: string;
  photoUrl: string | null;
  profileCompleted: boolean;
  role: string;
  status: string;
  createdAt: string;
  updatedAt: string;
  version: number;

  constructor(account: Account) {
    this.id = account.id;
    this.firstName = account.firstName;
    this.lastName = account.lastName;
    this.locale = account.locale;
    this.photoUrl = photoUrlOf(account);
    this.profileCompleted = Boolean(account.firstName && account.lastName);
    this.role = account.role;
    this.status = account.status;
    this.createdAt = account.createdAt.toISOString();
    this.updatedAt = account.updatedAt.toISOString();
    this.version = account.version;
  }
}

export class AccountListItemDto {
  id: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  status: string;
  photoUrl: string | null;
  createdAt: string;

  constructor(account: Account) {
    this.id = account.id;
    this.firstName = account.firstName;
    this.lastName = account.lastName;
    this.role = account.role;
    this.status = account.status;
    this.photoUrl = photoUrlOf(account);
    this.createdAt = account.createdAt.toISOString();
  }
}

export interface ListAccountsDto {
  page?: number;
  size?: number;
  status?: AccountStatus;
  role?: string;
  search?: string;
  sort?: string;
}

export interface PaginatedAccountsDto {
  items: AccountListItemDto[];
  page: {
    number: number;
    size: number;
    totalItems: number;
    totalPages: number;
  };
}

export class UploadProfilePhotoDto {
  constructor(
    public readonly buffer: Buffer,
    public readonly size: number,
  ) {}
}

export class ProfilePhotoDto {
  constructor(
    public readonly body: Readable,
    public readonly contentType: string,
  ) {}
}
