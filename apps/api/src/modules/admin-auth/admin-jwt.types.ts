import { FastifyRequest } from 'fastify';
import { AdminRole } from '@bohra-sphere/shared-types';

export interface AuthenticatedAdmin {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
}

export interface AdminJwtTokenPayload {
  sub: string;
  email: string;
  displayName: string;
  role: AdminRole;
  type: 'admin';
}

export interface FastifyRequestWithAdmin extends FastifyRequest {
  admin?: AuthenticatedAdmin;
}
