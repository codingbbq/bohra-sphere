import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@bohra-sphere/database';
import {
  AdminAuditLogItem,
  AdminRole,
  AuditEntityType,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';

export interface RecordAuditParams {
  actor: AuthenticatedAdmin;
  action: string;
  entityType: AuditEntityType;
  entityId?: string | null;
  summary: string;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);
  private fallbackLogs: AdminAuditLogItem[] = [];

  constructor(private readonly prisma: PrismaService) {}

  async record(params: RecordAuditParams): Promise<AdminAuditLogItem> {
    const nowIso = new Date().toISOString();

    if (this.prisma.connected) {
      try {
        const created = await this.prisma.client.adminAuditLog.create({
          data: {
            adminId: params.actor.id,
            adminEmail: params.actor.email,
            adminRole: params.actor.role,
            action: params.action,
            entityType: params.entityType,
            entityId: params.entityId ?? null,
            summary: params.summary,
            beforeSnapshot: params.beforeSnapshot
              ? (params.beforeSnapshot as Prisma.InputJsonValue)
              : Prisma.DbNull,
            afterSnapshot: params.afterSnapshot
              ? (params.afterSnapshot as Prisma.InputJsonValue)
              : Prisma.DbNull,
          },
        });

        return {
          id: created.id,
          adminId: created.adminId,
          adminEmail: created.adminEmail,
          adminRole: created.adminRole as AdminRole,
          action: created.action,
          entityType: created.entityType as AuditEntityType,
          entityId: created.entityId,
          summary: created.summary,
          beforeSnapshot: (created.beforeSnapshot as Record<string, unknown> | null) ?? null,
          afterSnapshot: (created.afterSnapshot as Record<string, unknown> | null) ?? null,
          createdAt: created.createdAt.toISOString(),
        };
      } catch (err) {
        this.logger.warn(`Audit log fallback write: ${(err as Error).message}`);
      }
    }

    const entry: AdminAuditLogItem = {
      id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      adminId: params.actor.id,
      adminEmail: params.actor.email,
      adminRole: params.actor.role,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      summary: params.summary,
      beforeSnapshot: params.beforeSnapshot ?? null,
      afterSnapshot: params.afterSnapshot ?? null,
      createdAt: nowIso,
    };

    this.fallbackLogs.unshift(entry);
    if (this.fallbackLogs.length > 500) {
      this.fallbackLogs = this.fallbackLogs.slice(0, 500);
    }
    return entry;
  }

  async listLogs(filters?: {
    entityType?: string;
    adminEmail?: string;
    limit?: number;
  }): Promise<AdminAuditLogItem[]> {
    const take = Math.min(Math.max(filters?.limit ?? 50, 1), 100);

    if (this.prisma.connected) {
      try {
        const where: Prisma.AdminAuditLogWhereInput = {};
        if (filters?.entityType && filters.entityType !== 'ALL') {
          where.entityType = filters.entityType;
        }
        if (filters?.adminEmail) {
          where.adminEmail = { contains: filters.adminEmail.trim(), mode: 'insensitive' };
        }

        const rows = await this.prisma.client.adminAuditLog.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take,
        });

        return rows.map((r) => ({
          id: r.id,
          adminId: r.adminId,
          adminEmail: r.adminEmail,
          adminRole: r.adminRole as AdminRole,
          action: r.action,
          entityType: r.entityType as AuditEntityType,
          entityId: r.entityId,
          summary: r.summary,
          beforeSnapshot: (r.beforeSnapshot as Record<string, unknown> | null) ?? null,
          afterSnapshot: (r.afterSnapshot as Record<string, unknown> | null) ?? null,
          createdAt: r.createdAt.toISOString(),
        }));
      } catch (err) {
        this.logger.warn(`Audit log fallback read: ${(err as Error).message}`);
      }
    }

    return this.fallbackLogs
      .filter((item) => {
        if (filters?.entityType && filters.entityType !== 'ALL' && item.entityType !== filters.entityType) {
          return false;
        }
        if (
          filters?.adminEmail &&
          !item.adminEmail.toLowerCase().includes(filters.adminEmail.trim().toLowerCase())
        ) {
          return false;
        }
        return true;
      })
      .slice(0, take);
  }
}
