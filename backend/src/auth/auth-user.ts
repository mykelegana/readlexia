import { Role } from '../users/role';

/** The signed-in account attached to a request by JwtAuthGuard. */
export interface AuthUser {
  id: string;
  role: Role;
}
