import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import { AdminRole } from '@bohra-sphere/shared-types';
import { AuthenticatedAdmin, FastifyRequestWithAdmin } from './admin-jwt.types';

export const ADMIN_ROLES_KEY = 'admin_roles';

export const AdminRoles = (...roles: AdminRole[]) => SetMetadata(ADMIN_ROLES_KEY, roles);

export const CurrentAdmin = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedAdmin | undefined => {
    const request = ctx.switchToHttp().getRequest<FastifyRequestWithAdmin>();
    return request.admin;
  },
);
