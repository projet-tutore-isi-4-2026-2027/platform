import type { AccountProfileChanges } from '../../domain/model/account.aggregate.js';

export class UpdateMyProfileCommand {
  constructor(
    public readonly userId: string,
    public readonly role: string,
    public readonly changes: AccountProfileChanges,
    public readonly expectedVersion?: number,
  ) {}
}
