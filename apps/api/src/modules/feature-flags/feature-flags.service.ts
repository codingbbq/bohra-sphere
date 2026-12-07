import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  DEFAULT_FEATURE_FLAGS,
  ExperienceZone,
  FeatureFlagItem,
  FeatureFlagState,
  FeatureModuleKey,
  resolveClientFeatureFlags,
  ResolvedClientFeatureFlagsResponse,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { AuditLogService } from '../audit-log/audit-log.service';
import { UpdateFeatureFlagDto } from './dto/update-feature-flag.dto';

@Injectable()
export class FeatureFlagsService {
  private readonly logger = new Logger(FeatureFlagsService.name);
  private dbSeeded = false;
  private fallbackFlags: FeatureFlagItem[] = DEFAULT_FEATURE_FLAGS.map((def, idx) => ({
    ...def,
    id: `flag-${idx + 1}`,
    updatedAt: new Date().toISOString(),
  }));

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private async ensureDbSeeded(): Promise<void> {
    if (!this.prisma.connected || this.dbSeeded) {
      return;
    }
    try {
      for (const def of DEFAULT_FEATURE_FLAGS) {
        await this.prisma.client.featureFlag.upsert({
          where: { key: def.key },
          update: {
            label: def.label,
            hasBottomTab: def.hasBottomTab,
            sortOrder: def.sortOrder,
          },
          create: {
            key: def.key,
            label: def.label,
            description: def.description,
            zone: def.zone,
            state: def.state,
            showOnHome: def.showOnHome,
            hasBottomTab: def.hasBottomTab,
            maintenanceMessage: def.maintenanceMessage ?? null,
            sortOrder: def.sortOrder,
          },
        });
      }
      this.dbSeeded = true;
    } catch (err) {
      this.logger.warn(`Feature flags DB seed skipped: ${(err as Error).message}`);
    }
  }

  private mapRow(row: {
    id: string;
    key: string;
    label: string;
    description: string;
    zone: string;
    state: string;
    showOnHome: boolean;
    hasBottomTab: boolean;
    maintenanceMessage: string | null;
    sortOrder: number;
    updatedAt: Date;
  }): FeatureFlagItem {
    return {
      id: row.id,
      key: row.key as FeatureModuleKey,
      label: row.label,
      description: row.description,
      zone: row.zone as ExperienceZone,
      state: row.state as FeatureFlagState,
      showOnHome: row.showOnHome,
      hasBottomTab: row.hasBottomTab,
      maintenanceMessage: row.maintenanceMessage,
      sortOrder: row.sortOrder,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async listAdminFlags(): Promise<FeatureFlagItem[]> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.featureFlag.findMany({
          orderBy: { sortOrder: 'asc' },
        });
        if (rows.length > 0) {
          return rows.map((r) => this.mapRow(r));
        }
      } catch (err) {
        this.logger.warn(`Feature flags fallback read: ${(err as Error).message}`);
      }
    }

    return [...this.fallbackFlags].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getResolvedForClient(
    isAdminSession: boolean,
  ): Promise<ResolvedClientFeatureFlagsResponse> {
    const flags = await this.listAdminFlags();
    return resolveClientFeatureFlags(flags, isAdminSession);
  }

  async updateFlag(
    actor: AuthenticatedAdmin,
    key: string,
    dto: UpdateFeatureFlagDto,
  ): Promise<FeatureFlagItem> {
    await this.ensureDbSeeded();

    const cleanedMessage =
      dto.maintenanceMessage === undefined
        ? undefined
        : dto.maintenanceMessage?.trim() || null;

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.featureFlag.findUnique({
          where: { key },
        });
        if (!existing) {
          throw new NotFoundException(`Feature flag '${key}' does not exist.`);
        }
        const before = this.mapRow(existing);

        const updated = await this.prisma.client.featureFlag.update({
          where: { key },
          data: {
            ...(dto.state !== undefined ? { state: dto.state } : {}),
            ...(dto.showOnHome !== undefined ? { showOnHome: dto.showOnHome } : {}),
            ...(cleanedMessage !== undefined
              ? { maintenanceMessage: cleanedMessage }
              : {}),
          },
        });
        const after = this.mapRow(updated);

        await this.auditLog.record({
          actor,
          action: 'FEATURE_FLAG_UPDATED',
          entityType: 'FEATURE_FLAG',
          entityId: key,
          summary: `Updated module '${after.label}' → state=${after.state}, showOnHome=${after.showOnHome}`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });

        return after;
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
        this.logger.warn(`Feature flag fallback update: ${(err as Error).message}`);
      }
    }

    const idx = this.fallbackFlags.findIndex((f) => f.key === key);
    if (idx === -1) {
      throw new NotFoundException(`Feature flag '${key}' does not exist.`);
    }
    const before = { ...this.fallbackFlags[idx] };
    const next: FeatureFlagItem = {
      ...before,
      ...(dto.state !== undefined ? { state: dto.state } : {}),
      ...(dto.showOnHome !== undefined ? { showOnHome: dto.showOnHome } : {}),
      ...(cleanedMessage !== undefined ? { maintenanceMessage: cleanedMessage } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.fallbackFlags[idx] = next;

    await this.auditLog.record({
      actor,
      action: 'FEATURE_FLAG_UPDATED',
      entityType: 'FEATURE_FLAG',
      entityId: key,
      summary: `Updated module '${next.label}' → state=${next.state}, showOnHome=${next.showOnHome}`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...next },
    });

    return next;
  }
}
