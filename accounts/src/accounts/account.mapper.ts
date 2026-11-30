import { Account } from './account.entity.js';

function photoUrlOf(account: Account): string | null {
  if (!account.photoObjectKey) return null;
  const photoVersion = Math.floor((account.photoUpdatedAt ?? account.updatedAt).getTime() / 1000);
  return `/api/v1/accounts/${account.id}/photo?v=${photoVersion}`;
}

// Réponse complète d'un compte (GET /accounts/me, GET /accounts/{id}, etc.)
export function toAccountResponse(account: Account) {
  return {
    id: account.id,
    firstName: account.firstName,
    lastName: account.lastName,
    locale: account.locale,
    photoUrl: photoUrlOf(account),
    profileCompleted: Boolean(account.firstName && account.lastName),
    role: account.role,
    status: account.status,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
    version: account.version,
  };
}

// Une ligne de la liste d'administration : moins de champs que la réponse complète (spécification 7.2)
export function toAccountListItem(account: Account) {
  return {
    id: account.id,
    firstName: account.firstName,
    lastName: account.lastName,
    role: account.role,
    status: account.status,
    photoUrl: photoUrlOf(account),
    createdAt: account.createdAt,
  };
}