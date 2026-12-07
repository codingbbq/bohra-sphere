import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { AdminRole } from '@bohra-sphere/shared-types';
import { ADMIN_ROLES_KEY } from './admin-auth.decorators';
import { AdminJwtTokenPayload, FastifyRequestWithAdmin } from './admin-jwt.types';
import { AdminAuthService } from './admin-auth.service';

function extractBearerToken(request: FastifyRequestWithAdmin): string | null {
  const authHeader = request.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const [scheme, token] = authHeader.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token.trim();
}

@Injectable()
export class AdminJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly adminAuthService: AdminAuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequestWithAdmin>();
    const token = extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException('Missing Admin Bearer authentication token.');
    }

    try {
      const payload = await this.jwtService.verifyAsync<AdminJwtTokenPayload>(token);
      if (payload.type !== 'admin' || !payload.sub) {
        throw new UnauthorizedException('Invalid admin token scope.');
      }
      const verified = await this.adminAuthService.verifyActiveAdmin(payload.sub);
      if (!verified) {
        throw new UnauthorizedException('Admin account is inactive or no longer exists.');
      }
      request.admin = verified;
      return true;
    } catch (err) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      throw new UnauthorizedException('Expired or invalid Admin authentication token.');
    }
  }
}

@Injectable()
export class OptionalAdminJwtGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly adminAuthService: AdminAuthService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<FastifyRequestWithAdmin>();
    const token = extractBearerToken(request);
    if (!token) {
      return true;
    }

    try {
      const payload = await this.jwtService.verifyAsync<AdminJwtTokenPayload>(token);
      if (payload.type === 'admin' && payload.sub) {
        const verified = await this.adminAuthService.verifyActiveAdmin(payload.sub);
        if (verified) {
          request.admin = verified;
        }
      }
    } catch {
      // Ignore expired/invalid tokens on public endpoints; resolve as non-admin
    }

    return true;
  }
}

@Injectable()
export class AdminRolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<AdminRole[] | undefined>(
      ADMIN_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<FastifyRequestWithAdmin>();
    if (!request.admin) {
      throw new UnauthorizedException('Admin authentication required.');
    }
    if (!requiredRoles.includes(request.admin.role)) {
      throw new ForbiddenException(
        `This operation requires ${requiredRoles.join(' or ')} role.`,
      );
    }
    return true;
  }
}
