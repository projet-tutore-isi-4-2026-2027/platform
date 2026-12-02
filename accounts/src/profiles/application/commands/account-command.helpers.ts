import { Role } from '../../domain/model/role.enum.js';
import { Account } from '../../domain/model/account.aggregate.js';
import { AccountRepository } from '../../domain/repositories/account.repository.js';

export async function getOrCreateAccount(
  accounts: AccountRepository,
  userId: string,
  role: string = Role.DRIVER,
): Promise<Account> {
  if (await accounts.existsById(userId)) {
    return accounts.findById(userId);
  }

  const account = Account.createFromIdentity(userId, role);
  return accounts.save(account);
}
