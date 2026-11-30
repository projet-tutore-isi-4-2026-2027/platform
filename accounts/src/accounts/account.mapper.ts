import { Account } from './account.entity.js';

// Transforme la ligne de base en la réponse JSON de la spécification (7.2)
export function toAccountResponse(account: Account) {
  const photoVersion = Math.floor((account.photoUpdatedAt ?? account.updatedAt).getTime() / 1000);
  return {
    id: account.id,
    firstName: account.firstName,
    lastName: account.lastName,
    locale: account.locale,
    photoUrl: account.photoObjectKey
      ? `/api/v1/accounts/${account.id}/photo?v=${photoVersion}`
      : null,
    profileCompleted: Boolean(account.firstName && account.lastName),
    role: account.role,
    status: account.status,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
    version: account.version,
  };
}