import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import {
  AdminTasbeehItem,
  TasbeehCatalogItem,
  TasbeehCompletionPayload,
  TasbeehOccasion,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { AuditLogService } from '../audit-log/audit-log.service';
import { PatchAdminTasbeehDto, UpsertAdminTasbeehDto } from './dto/tasbeeh.dto';

const DEFAULT_TASBEEH_SEED: AdminTasbeehItem[] = [
  {
    id: 'tasbeeh-panjetan',
    title: 'Salawat ala Muhammad wa Aale Muhammad',
    transliteration: 'Allahumma salle ala Muhammadin wa Aale Muhammad',
    arabicText: 'اللّهُمّ صَلّ عَلَى مُحَمّدٍ وَآلِ مُحَمّدٍ',
    meaning: 'O Allah, send blessings upon Muhammad and the family of Muhammad',
    recommendedCount: 100,
    occasion: TasbeehOccasion.DAILY,
    estimatedSeconds: 300,
    isFeatured: true,
    isActive: true,
    sortOrder: 1,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tasbeeh-fatema',
    title: 'Tasbeeh az-Zahra SA',
    transliteration: 'Allahu Akbar (34x), Alhamdulillah (33x), Subhanallah (33x)',
    arabicText: 'اللهُ أَكْبَرُ • الحَمْدُ لِلَّهِ • سُبْحَانَ اللَّهِ',
    meaning: 'Allah is the Greatest, All Praise is due to Allah, Glory be to Allah',
    recommendedCount: 100,
    occasion: TasbeehOccasion.DAILY,
    estimatedSeconds: 360,
    isFeatured: false,
    isActive: true,
    sortOrder: 2,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tasbeeh-ali',
    title: 'Ya Ali Madad',
    transliteration: 'Ya Ali Madad',
    arabicText: 'يَا عَلِيُّ مَدَدْ',
    meaning: 'O Ali, help and support us',
    recommendedCount: 110,
    occasion: TasbeehOccasion.GENERAL,
    estimatedSeconds: 240,
    isFeatured: false,
    isActive: true,
    sortOrder: 3,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'tasbeeh-hussain',
    title: 'Ya Husain',
    transliteration: 'Ya Husain',
    arabicText: 'يَا حُسَيْنُ',
    meaning: 'O Husain',
    recommendedCount: 128,
    occasion: TasbeehOccasion.MUHARRAM,
    estimatedSeconds: 300,
    isFeatured: false,
    isActive: true,
    sortOrder: 4,
    updatedAt: new Date().toISOString(),
  },
];

@Injectable()
export class TasbeehService {
  private readonly logger = new Logger(TasbeehService.name);
  private dbSeeded = false;
  private fallbackCatalog: AdminTasbeehItem[] = DEFAULT_TASBEEH_SEED.map((x) => ({ ...x }));

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private async ensureDbSeeded(): Promise<void> {
    if (!this.prisma.connected || this.dbSeeded) {
      return;
    }
    try {
      const count = await this.prisma.client.tasbeehCatalog.count();
      if (count === 0) {
        await this.prisma.client.tasbeehCatalog.createMany({
          data: DEFAULT_TASBEEH_SEED.map((item) => ({
            id: item.id,
            title: item.title,
            transliteration: item.transliteration,
            arabicText: item.arabicText ?? null,
            meaning: item.meaning,
            recommendedCount: item.recommendedCount,
            occasion: item.occasion,
            estimatedSeconds: item.estimatedSeconds,
            isFeatured: item.isFeatured,
            isActive: item.isActive,
            sortOrder: item.sortOrder,
          })),
        });
      }
      this.dbSeeded = true;
    } catch (err) {
      this.logger.warn(`Tasbeeh DB seed skipped: ${(err as Error).message}`);
    }
  }

  private mapDbRow(row: {
    id: string;
    title: string;
    transliteration: string;
    arabicText: string | null;
    meaning: string;
    recommendedCount: number;
    occasion: string;
    estimatedSeconds: number;
    isFeatured: boolean;
    isActive: boolean;
    sortOrder: number;
    updatedAt: Date;
  }): AdminTasbeehItem {
    return {
      id: row.id,
      title: row.title,
      transliteration: row.transliteration,
      arabicText: row.arabicText,
      meaning: row.meaning,
      recommendedCount: row.recommendedCount,
      occasion: row.occasion as AdminTasbeehItem['occasion'],
      estimatedSeconds: row.estimatedSeconds,
      isFeatured: row.isFeatured,
      isActive: row.isActive,
      sortOrder: row.sortOrder,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  async listAdminCatalog(): Promise<AdminTasbeehItem[]> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.tasbeehCatalog.findMany({
          orderBy: [{ isFeatured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
        });
        if (rows.length > 0) {
          return rows.map((r) => this.mapDbRow(r));
        }
      } catch (err) {
        this.logger.warn(`Tasbeeh fallback read: ${(err as Error).message}`);
      }
    }

    return [...this.fallbackCatalog].sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });
  }

  async getCatalog(): Promise<TasbeehCatalogItem[]> {
    const all = await this.listAdminCatalog();
    return all
      .filter((item) => item.isActive)
      .map((item) => ({
        id: item.id,
        title: item.title,
        transliteration: item.transliteration,
        arabicText: item.arabicText ?? undefined,
        meaning: item.meaning,
        recommendedCount: item.recommendedCount,
        occasion: item.occasion as TasbeehOccasion,
        estimatedSeconds: item.estimatedSeconds,
        isFeatured: item.isFeatured,
        isActive: item.isActive,
        sortOrder: item.sortOrder,
      }));
  }

  async getTasbeehOfTheDay(): Promise<TasbeehCatalogItem> {
    const active = await this.getCatalog();
    return (
      active.find((item) => item.isFeatured) ??
      active[0] ?? {
        id: DEFAULT_TASBEEH_SEED[0].id,
        title: DEFAULT_TASBEEH_SEED[0].title,
        transliteration: DEFAULT_TASBEEH_SEED[0].transliteration,
        arabicText: DEFAULT_TASBEEH_SEED[0].arabicText ?? undefined,
        meaning: DEFAULT_TASBEEH_SEED[0].meaning,
        recommendedCount: DEFAULT_TASBEEH_SEED[0].recommendedCount,
        occasion: TasbeehOccasion.DAILY,
        estimatedSeconds: DEFAULT_TASBEEH_SEED[0].estimatedSeconds,
        isFeatured: true,
        isActive: true,
      }
    );
  }

  async createTasbeeh(
    actor: AuthenticatedAdmin,
    dto: UpsertAdminTasbeehDto,
  ): Promise<AdminTasbeehItem> {
    await this.ensureDbSeeded();
    const isFeatured = dto.isFeatured ?? false;
    const isActive = dto.isActive ?? true;
    const estimatedSeconds = dto.estimatedSeconds ?? 300;
    const sortOrder = dto.sortOrder ?? this.fallbackCatalog.length + 1;

    if (this.prisma.connected) {
      try {
        const created = await this.prisma.client.$transaction(async (tx) => {
          if (isFeatured) {
            await tx.tasbeehCatalog.updateMany({
              where: { isFeatured: true },
              data: { isFeatured: false },
            });
          }
          return tx.tasbeehCatalog.create({
            data: {
              title: dto.title.trim(),
              transliteration: dto.transliteration.trim(),
              arabicText: dto.arabicText?.trim() || null,
              meaning: dto.meaning.trim(),
              recommendedCount: dto.recommendedCount,
              occasion: dto.occasion,
              estimatedSeconds,
              isFeatured,
              isActive,
              sortOrder,
            },
          });
        });

        const mapped = this.mapDbRow(created);
        await this.auditLog.record({
          actor,
          action: 'TASBEEH_CREATED',
          entityType: 'TASBEEH',
          entityId: mapped.id,
          summary: `Created Tasbeeh '${mapped.title}' (${mapped.recommendedCount}x · ${mapped.occasion})`,
          afterSnapshot: { ...mapped },
        });
        return mapped;
      } catch (err) {
        this.logger.warn(`Tasbeeh create fallback: ${(err as Error).message}`);
      }
    }

    if (isFeatured) {
      this.fallbackCatalog = this.fallbackCatalog.map((t) => ({ ...t, isFeatured: false }));
    }
    const fb: AdminTasbeehItem = {
      id: `tasbeeh-${Date.now()}`,
      title: dto.title.trim(),
      transliteration: dto.transliteration.trim(),
      arabicText: dto.arabicText?.trim() || null,
      meaning: dto.meaning.trim(),
      recommendedCount: dto.recommendedCount,
      occasion: dto.occasion,
      estimatedSeconds,
      isFeatured,
      isActive,
      sortOrder,
      updatedAt: new Date().toISOString(),
    };
    this.fallbackCatalog.push(fb);
    await this.auditLog.record({
      actor,
      action: 'TASBEEH_CREATED',
      entityType: 'TASBEEH',
      entityId: fb.id,
      summary: `Created Tasbeeh '${fb.title}' (${fb.recommendedCount}x)`,
      afterSnapshot: { ...fb },
    });
    return fb;
  }

  async updateTasbeeh(
    actor: AuthenticatedAdmin,
    id: string,
    dto: PatchAdminTasbeehDto,
  ): Promise<AdminTasbeehItem> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.tasbeehCatalog.findUnique({
          where: { id },
        });
        if (!existing) {
          throw new NotFoundException('Tasbeeh entry not found.');
        }
        const before = this.mapDbRow(existing);

        const updated = await this.prisma.client.$transaction(async (tx) => {
          if (dto.isFeatured === true) {
            await tx.tasbeehCatalog.updateMany({
              where: { isFeatured: true, NOT: { id } },
              data: { isFeatured: false },
            });
          }
          return tx.tasbeehCatalog.update({
            where: { id },
            data: {
              ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
              ...(dto.transliteration !== undefined
                ? { transliteration: dto.transliteration.trim() }
                : {}),
              ...(dto.arabicText !== undefined
                ? { arabicText: dto.arabicText?.trim() || null }
                : {}),
              ...(dto.meaning !== undefined ? { meaning: dto.meaning.trim() } : {}),
              ...(dto.recommendedCount !== undefined
                ? { recommendedCount: dto.recommendedCount }
                : {}),
              ...(dto.occasion !== undefined ? { occasion: dto.occasion } : {}),
              ...(dto.estimatedSeconds !== undefined
                ? { estimatedSeconds: dto.estimatedSeconds }
                : {}),
              ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
              ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
              ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
            },
          });
        });

        const after = this.mapDbRow(updated);
        await this.auditLog.record({
          actor,
          action: 'TASBEEH_UPDATED',
          entityType: 'TASBEEH',
          entityId: id,
          summary: `Updated Tasbeeh '${after.title}' (active=${after.isActive}, featured=${after.isFeatured})`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });
        return after;
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
        this.logger.warn(`Tasbeeh update fallback: ${(err as Error).message}`);
      }
    }

    const idx = this.fallbackCatalog.findIndex((t) => t.id === id);
    if (idx === -1) {
      throw new NotFoundException('Tasbeeh entry not found.');
    }
    const before = { ...this.fallbackCatalog[idx] };
    if (dto.isFeatured === true) {
      this.fallbackCatalog = this.fallbackCatalog.map((t) => ({ ...t, isFeatured: false }));
    }
    const after: AdminTasbeehItem = {
      ...before,
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.transliteration !== undefined
        ? { transliteration: dto.transliteration.trim() }
        : {}),
      ...(dto.arabicText !== undefined
        ? { arabicText: dto.arabicText?.trim() || null }
        : {}),
      ...(dto.meaning !== undefined ? { meaning: dto.meaning.trim() } : {}),
      ...(dto.recommendedCount !== undefined
        ? { recommendedCount: dto.recommendedCount }
        : {}),
      ...(dto.occasion !== undefined ? { occasion: dto.occasion } : {}),
      ...(dto.estimatedSeconds !== undefined
        ? { estimatedSeconds: dto.estimatedSeconds }
        : {}),
      ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.fallbackCatalog[idx] = after;
    await this.auditLog.record({
      actor,
      action: 'TASBEEH_UPDATED',
      entityType: 'TASBEEH',
      entityId: id,
      summary: `Updated Tasbeeh '${after.title}' (active=${after.isActive}, featured=${after.isFeatured})`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...after },
    });
    return after;
  }

  async deleteTasbeeh(
    actor: AuthenticatedAdmin,
    id: string,
  ): Promise<{ deleted: boolean }> {
    await this.ensureDbSeeded();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.tasbeehCatalog.findUnique({
          where: { id },
        });
        if (!existing) {
          throw new NotFoundException('Tasbeeh entry not found.');
        }
        const before = this.mapDbRow(existing);
        await this.prisma.client.tasbeehCatalog.delete({ where: { id } });
        await this.auditLog.record({
          actor,
          action: 'TASBEEH_DELETED',
          entityType: 'TASBEEH',
          entityId: id,
          summary: `Deleted Tasbeeh '${before.title}'`,
          beforeSnapshot: { ...before },
        });
        return { deleted: true };
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
        // If TasbeehSession rows reference it, soft-archive instead
        const archived = await this.updateTasbeeh(actor, id, { isActive: false });
        return { deleted: !archived.isActive };
      }
    }

    const idx = this.fallbackCatalog.findIndex((t) => t.id === id);
    if (idx === -1) {
      throw new NotFoundException('Tasbeeh entry not found.');
    }
    const [removed] = this.fallbackCatalog.splice(idx, 1);
    await this.auditLog.record({
      actor,
      action: 'TASBEEH_DELETED',
      entityType: 'TASBEEH',
      entityId: id,
      summary: `Deleted Tasbeeh '${removed.title}'`,
      beforeSnapshot: { ...removed },
    });
    return { deleted: true };
  }

  recordCompletion(payload: TasbeehCompletionPayload) {
    const pointsAwarded = Math.min(25, Math.floor(payload.count / 4));
    return {
      success: true,
      tasbeehId: payload.tasbeehId,
      count: payload.count,
      noorPointsAwarded: pointsAwarded,
      streakUpdated: true,
      currentStreak: 12,
      celebrationTitle: 'MashaAllah! Tasbeeh Completed',
    };
  }
}
