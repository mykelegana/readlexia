import type { AuthUser } from '../../auth/auth-user';

declare global {
  namespace Express {
    interface Request {
      /** Set by RequestIdMiddleware. */
      id?: string;
      /** Set by JwtAuthGuard on authenticated routes. */
      authUser?: AuthUser;
    }
  }
}
