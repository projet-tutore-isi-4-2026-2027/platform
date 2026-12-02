import type { AccountStatus } from '../../domain/model/account-status.enum.js';

export class UpdateAccountIdentityCommand {
  constructor(
    public readonly userId: string,
    public readonly occurredAt: Date,
    public readonly changes: {
      role?: string;
      status?: AccountStatus;
    },
  ) {}
}
