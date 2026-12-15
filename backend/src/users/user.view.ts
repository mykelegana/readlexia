import { Role } from './role';
import { User } from './user.entity';

/** What the API returns about an account. Never includes the password hash or token version. */
export interface UserView {
  id: string;
  email: string;
  displayName: string;
  role: Role;
  consentGiven: boolean;
  createdAt: string;
}

export function toUserView(user: User): UserView {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    consentGiven: user.consentGiven,
    createdAt: user.createdAt.toISOString(),
  };
}
