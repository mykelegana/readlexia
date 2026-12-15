import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { InjectRepository } from '@nestjs/typeorm';
import { Request } from 'express';
import { Repository } from 'typeorm';
import { IS_OPTIONAL_AUTH_KEY, IS_PUBLIC_KEY } from '../../common/decorators/public.decorator';
import { User } from '../../users/user.entity';
import { TokenService } from '../token.service';

/**
 * Global guard. Every route needs a valid access token unless marked @Public().
 * On every request it loads the account and rejects it if it no longer exists,
 * is deactivated, or the token was issued before the last password change
 * (token_version). Deactivation therefore works immediately, not only at login.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokenService,
    @InjectRepository(User) private readonly users: Repository<User>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets)) {
      return true;
    }
    const request = context.switchToHttp().getRequest<Request>();
    const token = extractBearerToken(request);
    if (token === null) {
      if (this.reflector.getAllAndOverride<boolean | undefined>(IS_OPTIONAL_AUTH_KEY, targets)) {
        return true;
      }
      throw new UnauthorizedException();
    }

    const payload = await this.tokens.verifyAccessToken(token);
    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user || !user.isActive || user.tokenVersion !== payload.ver) {
      throw new UnauthorizedException();
    }
    request.authUser = { id: user.id, role: user.role };
    return true;
  }
}

function extractBearerToken(request: Request): string | null {
  const header = request.headers.authorization;
  if (typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
}
