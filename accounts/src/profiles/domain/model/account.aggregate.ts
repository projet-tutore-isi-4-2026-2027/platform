import { AggregateRoot } from '@nestjs/cqrs';
import {
  AccountNotModifiableException,
  AccountVersionConflictException,
} from '../exceptions/account.exceptions.js';
import { AccountStatus } from './account-status.enum.js';

export interface AccountState {
  id: string;
  status: AccountStatus;
  version: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  firstName: string | null;
  lastName: string | null;
  locale: string;
  role: string;
  photoKey: string | null;
  photoUpdatedAt: Date | null;
  identitySyncedAt: Date;
}

export type AccountProfileChanges = Partial<
  Pick<AccountState, 'firstName' | 'lastName' | 'locale'>
>;

export interface IdentityAccountChanges {
  role?: string;
  locale?: string;
  status?: AccountStatus;
  anonymize?: boolean;
}

export class Account extends AggregateRoot {
  private readonly state: AccountState;

  private constructor(state: AccountState) {
    super();
    this.state = {
      ...state,
      createdAt: new Date(state.createdAt),
      updatedAt: new Date(state.updatedAt),
      deletedAt: state.deletedAt ? new Date(state.deletedAt) : null,
      photoUpdatedAt: state.photoUpdatedAt
        ? new Date(state.photoUpdatedAt)
        : null,
      identitySyncedAt: new Date(state.identitySyncedAt),
    };
  }

  static createFromIdentity(
    id: string,
    role: string,
    locale = 'fr',
    now = new Date(),
  ): Account {
    return new Account({
      id,
      status: AccountStatus.ACTIVE,
      version: 0,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      firstName: null,
      lastName: null,
      locale,
      role,
      photoKey: null,
      photoUpdatedAt: null,
      identitySyncedAt: new Date(0),
    });
  }

  static reconstitute(state: AccountState): Account {
    return new Account(state);
  }

  get id(): string {
    return this.state.id;
  }

  get status(): AccountStatus {
    return this.state.status;
  }

  get version(): number {
    return this.state.version;
  }

  get createdAt(): Date {
    return new Date(this.state.createdAt);
  }

  get updatedAt(): Date {
    return new Date(this.state.updatedAt);
  }

  get deletedAt(): Date | null {
    return this.state.deletedAt ? new Date(this.state.deletedAt) : null;
  }

  get firstName(): string | null {
    return this.state.firstName;
  }

  get lastName(): string | null {
    return this.state.lastName;
  }

  get locale(): string {
    return this.state.locale;
  }

  get role(): string {
    return this.state.role;
  }

  get photoKey(): string | null {
    return this.state.photoKey;
  }

  get photoUpdatedAt(): Date | null {
    return this.state.photoUpdatedAt
      ? new Date(this.state.photoUpdatedAt)
      : null;
  }

  get identitySyncedAt(): Date {
    return new Date(this.state.identitySyncedAt);
  }

  updateProfile(
    changes: AccountProfileChanges,
    expectedVersion?: number,
    now = new Date(),
  ): boolean {
    this.ensureModifiable();
    this.ensureVersion(expectedVersion);

    let changed = false;
    if (changes.firstName !== undefined) {
      this.state.firstName = changes.firstName;
      changed = true;
    }
    if (changes.lastName !== undefined) {
      this.state.lastName = changes.lastName;
      changed = true;
    }
    if (changes.locale !== undefined) {
      this.state.locale = changes.locale;
      changed = true;
    }

    if (changed) this.state.updatedAt = new Date(now);
    return changed;
  }

  attachPhoto(
    photoKey: string,
    now = new Date(),
    expectedVersion?: number,
  ): void {
    this.ensureVersion(expectedVersion);
    this.state.photoKey = photoKey;
    this.state.photoUpdatedAt = new Date(now);
    this.state.updatedAt = new Date(now);
  }

  removePhoto(now = new Date(), expectedVersion?: number): string | null {
    this.ensureVersion(expectedVersion);
    const previousKey = this.state.photoKey;
    if (previousKey) {
      this.state.photoKey = null;
      this.state.photoUpdatedAt = null;
      this.state.updatedAt = new Date(now);
    }
    return previousKey;
  }

  anonymize(now = new Date()): void {
    if (this.state.status === AccountStatus.DELETED) return;

    this.state.firstName = 'Utilisateur';
    this.state.lastName = 'supprimé';
    this.state.photoKey = null;
    this.state.photoUpdatedAt = null;
    this.state.status = AccountStatus.DELETED;
    this.state.deletedAt = new Date(now);
    this.state.updatedAt = new Date(now);
  }

  applyIdentityChanges(
    occurredAt: Date,
    changes: IdentityAccountChanges,
    now = new Date(),
  ): boolean {
    const isDeletion = changes.anonymize === true;
    if (!isDeletion && occurredAt < this.state.identitySyncedAt) return false;

    if (isDeletion) this.anonymize(now);
    if (changes.role !== undefined) this.state.role = changes.role;
    if (changes.locale !== undefined) this.state.locale = changes.locale;
    if (changes.status !== undefined) this.state.status = changes.status;
    if (occurredAt > this.state.identitySyncedAt) {
      this.state.identitySyncedAt = new Date(occurredAt);
    }
    this.state.updatedAt = new Date(now);
    return true;
  }

  private ensureModifiable(): void {
    if (
      this.state.status === AccountStatus.PENDING_DELETION ||
      this.state.status === AccountStatus.DELETED
    ) {
      throw new AccountNotModifiableException(this.state.id);
    }
  }

  private ensureVersion(expectedVersion?: number): void {
    if (
      expectedVersion !== undefined &&
      expectedVersion !== this.state.version
    ) {
      throw new AccountVersionConflictException(this.state.id);
    }
  }
}
