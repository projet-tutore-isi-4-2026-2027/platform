import { Role } from '../../../profiles/domain/model/role.enum.js';

// Ce que le garde déduit du jeton et place dans la requête.
export interface AuthenticatedUser {
  userId: string; // champ "sub" du jeton : identifiant de l'identité
  role: Role;
  sessionId: string; // champ "sid"
  audience: string[]; // champ "aud"
}
