import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AdminMiqaatItem,
  CalendarAnchorType,
  CalendarEventItem,
  CalendarEventTag,
  CalendarRecurrence,
  getMisriMonthDays,
  getTodayIsoDate,
  gregorianToJdn,
  gregorianToMisri,
  jdnToGregorian,
  jdnToMisri,
  MiqaatCategory,
  MiqaatImportance,
  MISRI_MONTHS,
  misriToJdn,
  parseIsoDate,
  SYSTEM_MIQAATS,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { AuditLogService } from '../audit-log/audit-log.service';
import { PatchAdminMiqaatDto, UpsertAdminMiqaatDto } from './dto/admin-miqaat.dto';
import { CreateCalendarEventDto } from './dto/create-calendar-event.dto';

interface StoredPersonalEvent {
  id: string;
  title: string;
  location?: string | null;
  notes?: string | null;
  baseIsoDate: string;
  hijriYear: number;
  hijriMonth: number;
  hijriDay: number;
  startTime?: string | null;
  endTime?: string | null;
  isAllDay: boolean;
  tag: CalendarEventTag;
  anchor: CalendarAnchorType;
  recurrence: CalendarRecurrence;
  colorHex: string;
}

interface StoredMiqaatRecord {
  id: string;
  slug: string;
  hijriYear: number | null;
  hijriMonth: number;
  hijriDay: number;
  overrideGregorianIso: string | null;
  title: string;
  subtitle: string | null;
  category: MiqaatCategory;
  importance: MiqaatImportance;
  description: string | null;
  recommendedAmal: string | null;
  linkedTasbeehId: string | null;
  linkedZiyaratSlug: string | null;
  adminPrepNotes: string | null;
  sourceZiyaratSlug: string | null;
  isActive: boolean;
  updatedAt: string;
}

const TAG_COLORS: Record<CalendarEventTag, string> = {
  [CalendarEventTag.WARAS]: '#d97706',
  [CalendarEventTag.BIRTHDAY]: '#2563eb',
  [CalendarEventTag.ANNIVERSARY]: '#7c3aed',
  [CalendarEventTag.MAJLIS]: '#2d6a4f',
  [CalendarEventTag.MIQAAT]: '#b45309',
  [CalendarEventTag.CUSTOM]: '#0f766e',
};

function slugifyTitle(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

@Injectable()
export class CalendarService {
  private readonly logger = new Logger(CalendarService.name);
  private dbMiqaatsSeeded = false;
  private fallbackEvents: StoredPersonalEvent[] = [];
  private fallbackMiqaats: StoredMiqaatRecord[] = SYSTEM_MIQAATS.map((m, idx) => ({
    id: `miqaat-seed-${idx + 1}`,
    slug: m.slug,
    hijriYear: m.hijriYear ?? null,
    hijriMonth: m.hijriMonth,
    hijriDay: m.hijriDay,
    overrideGregorianIso: null,
    title: m.title,
    subtitle: m.subtitle ?? null,
    category: m.category,
    importance: m.importance,
    description: m.description ?? null,
    recommendedAmal: m.recommendedAmal ?? null,
    linkedTasbeehId: m.linkedTasbeehId ?? null,
    linkedZiyaratSlug: m.linkedZiyaratSlug ?? null,
    adminPrepNotes: null,
    sourceZiyaratSlug: null,
    isActive: true,
    updatedAt: new Date().toISOString(),
  }));

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private async ensureMiqaatsSeeded(): Promise<void> {
    if (!this.prisma.connected || this.dbMiqaatsSeeded) {
      return;
    }
    try {
      const count = await this.prisma.client.systemMiqaat.count();
      if (count === 0) {
        for (const m of SYSTEM_MIQAATS) {
          await this.prisma.client.systemMiqaat.upsert({
            where: { slug: m.slug },
            update: {},
            create: {
              slug: m.slug,
              hijriMonth: m.hijriMonth,
              hijriDay: m.hijriDay,
              title: m.title,
              subtitle: m.subtitle ?? null,
              category: m.category,
              importance: m.importance,
              isActive: true,
            },
          });
        }
      }
      this.dbMiqaatsSeeded = true;
    } catch (err) {
      this.logger.warn(`Miqaats DB seed skipped: ${(err as Error).message}`);
    }
  }

  private mapDbMiqaat(row: {
    id: string;
    slug: string;
    hijriYear: number | null;
    hijriMonth: number;
    hijriDay: number;
    overrideGregorianDate: Date | null;
    title: string;
    subtitle: string | null;
    category: string;
    importance: string;
    description: string | null;
    recommendedAmal: string | null;
    linkedTasbeehId: string | null;
    linkedZiyaratSlug: string | null;
    adminPrepNotes: string | null;
    sourceZiyaratSlug: string | null;
    isActive: boolean;
    updatedAt: Date;
  }): StoredMiqaatRecord {
    return {
      id: row.id,
      slug: row.slug,
      hijriYear: row.hijriYear,
      hijriMonth: row.hijriMonth,
      hijriDay: row.hijriDay,
      overrideGregorianIso: row.overrideGregorianDate
        ? row.overrideGregorianDate.toISOString().split('T')[0]
        : null,
      title: row.title,
      subtitle: row.subtitle,
      category: row.category as MiqaatCategory,
      importance: (row.importance as MiqaatImportance) || 'SIGNIFICANT',
      description: row.description,
      recommendedAmal: row.recommendedAmal,
      linkedTasbeehId: row.linkedTasbeehId,
      linkedZiyaratSlug: row.linkedZiyaratSlug,
      adminPrepNotes: row.adminPrepNotes,
      sourceZiyaratSlug: row.sourceZiyaratSlug,
      isActive: row.isActive,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private computeHorizonInfo(record: StoredMiqaatRecord, todayIso: string): {
    nextOccurrenceIso: string;
    nextOccurrenceHijriFormatted: string;
    daysUntilNext: number;
  } {
    const todayParts = parseIsoDate(todayIso);
    const todayJdn = gregorianToJdn(todayParts.year, todayParts.month, todayParts.day);
    const todayMisri = jdnToMisri(todayJdn);

    let targetJdn: number;
    if (record.overrideGregorianIso) {
      const ov = parseIsoDate(record.overrideGregorianIso);
      targetJdn = gregorianToJdn(ov.year, ov.month, ov.day);
    } else if (record.hijriYear) {
      const clampedDay = Math.min(
        record.hijriDay,
        getMisriMonthDays(record.hijriYear, record.hijriMonth),
      );
      targetJdn = misriToJdn(record.hijriYear, record.hijriMonth, clampedDay);
    } else {
      const dayThisYear = Math.min(
        record.hijriDay,
        getMisriMonthDays(todayMisri.year, record.hijriMonth),
      );
      const jdnThisYear = misriToJdn(todayMisri.year, record.hijriMonth, dayThisYear);
      if (jdnThisYear >= todayJdn) {
        targetJdn = jdnThisYear;
      } else {
        const nextYear = todayMisri.year + 1;
        const dayNextYear = Math.min(
          record.hijriDay,
          getMisriMonthDays(nextYear, record.hijriMonth),
        );
        targetJdn = misriToJdn(nextYear, record.hijriMonth, dayNextYear);
      }
    }

    const greg = jdnToGregorian(targetJdn);
    const misri = jdnToMisri(targetJdn);
    return {
      nextOccurrenceIso: greg.isoDate,
      nextOccurrenceHijriFormatted: `${misri.day} ${misri.monthName} ${misri.year}H`,
      daysUntilNext: targetJdn - todayJdn,
    };
  }

  private toAdminMiqaatItem(record: StoredMiqaatRecord, todayIso: string): AdminMiqaatItem {
    const horizon = this.computeHorizonInfo(record, todayIso);
    return {
      id: record.id,
      slug: record.slug,
      hijriYear: record.hijriYear,
      hijriMonth: record.hijriMonth,
      hijriDay: record.hijriDay,
      overrideGregorianIso: record.overrideGregorianIso,
      title: record.title,
      subtitle: record.subtitle ?? undefined,
      category: record.category,
      importance: record.importance,
      description: record.description ?? undefined,
      recommendedAmal: record.recommendedAmal ?? undefined,
      linkedTasbeehId: record.linkedTasbeehId ?? undefined,
      linkedZiyaratSlug: record.linkedZiyaratSlug ?? undefined,
      isActive: record.isActive,
      adminPrepNotes: record.adminPrepNotes,
      sourceZiyaratSlug: record.sourceZiyaratSlug,
      nextOccurrenceIso: horizon.nextOccurrenceIso,
      nextOccurrenceHijriFormatted: horizon.nextOccurrenceHijriFormatted,
      daysUntilNext: horizon.daysUntilNext,
      updatedAt: record.updatedAt,
    };
  }

  private async loadAllMiqaatRecords(): Promise<StoredMiqaatRecord[]> {
    await this.ensureMiqaatsSeeded();

    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.systemMiqaat.findMany({
          orderBy: [{ hijriMonth: 'asc' }, { hijriDay: 'asc' }],
        });
        if (rows.length > 0) {
          return rows.map((r) => this.mapDbMiqaat(r));
        }
      } catch (err) {
        this.logger.warn(`Miqaats fallback read: ${(err as Error).message}`);
      }
    }

    return [...this.fallbackMiqaats];
  }

  async listAdminMiqaats(): Promise<AdminMiqaatItem[]> {
    const todayIso = getTodayIsoDate();
    const records = await this.loadAllMiqaatRecords();
    const items = records.map((r) => this.toAdminMiqaatItem(r, todayIso));

    return items.sort((a, b) => {
      const aPast = a.daysUntilNext < 0;
      const bPast = b.daysUntilNext < 0;
      if (aPast !== bPast) {
        return aPast ? 1 : -1;
      }
      return a.daysUntilNext - b.daysUntilNext;
    });
  }

  async createAdminMiqaat(
    actor: AuthenticatedAdmin,
    dto: UpsertAdminMiqaatDto,
  ): Promise<AdminMiqaatItem> {
    await this.ensureMiqaatsSeeded();
    const todayIso = getTodayIsoDate();
    const baseSlug = dto.slug?.trim()
      ? slugifyTitle(dto.slug.trim())
      : `${slugifyTitle(dto.title)}-${dto.hijriMonth}-${dto.hijriDay}${dto.hijriYear ? `-${dto.hijriYear}` : ''}`;

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.systemMiqaat.findUnique({
          where: { slug: baseSlug },
        });
        if (existing) {
          throw new ConflictException(`A Miqaat entry with slug '${baseSlug}' already exists.`);
        }

        const created = await this.prisma.client.systemMiqaat.create({
          data: {
            slug: baseSlug,
            title: dto.title.trim(),
            subtitle: dto.subtitle?.trim() || null,
            hijriYear: dto.hijriYear ?? null,
            hijriMonth: dto.hijriMonth,
            hijriDay: dto.hijriDay,
            overrideGregorianDate: dto.overrideGregorianIso
              ? new Date(`${dto.overrideGregorianIso}T00:00:00.000Z`)
              : null,
            category: dto.category,
            importance: dto.importance,
            isActive: dto.isActive ?? true,
            description: dto.description?.trim() || null,
            recommendedAmal: dto.recommendedAmal?.trim() || null,
            linkedTasbeehId: dto.linkedTasbeehId?.trim() || null,
            linkedZiyaratSlug: dto.linkedZiyaratSlug?.trim() || null,
            adminPrepNotes: dto.adminPrepNotes?.trim() || null,
          },
        });

        const mapped = this.toAdminMiqaatItem(this.mapDbMiqaat(created), todayIso);
        await this.auditLog.record({
          actor,
          action: 'MIQAAT_CREATED',
          entityType: 'MIQAAT',
          entityId: mapped.id,
          summary: `Created calendar Miqaat '${mapped.title}' (${mapped.hijriDay}/${mapped.hijriMonth}${mapped.hijriYear ? `/${mapped.hijriYear}H` : ' recurring'})`,
          afterSnapshot: { ...mapped },
        });
        return mapped;
      } catch (err) {
        if (err instanceof ConflictException) throw err;
        this.logger.warn(`Miqaat create fallback: ${(err as Error).message}`);
      }
    }

    if (this.fallbackMiqaats.some((m) => m.slug === baseSlug)) {
      throw new ConflictException(`A Miqaat entry with slug '${baseSlug}' already exists.`);
    }
    const fb: StoredMiqaatRecord = {
      id: `miqaat-${Date.now()}`,
      slug: baseSlug,
      title: dto.title.trim(),
      subtitle: dto.subtitle?.trim() || null,
      hijriYear: dto.hijriYear ?? null,
      hijriMonth: dto.hijriMonth,
      hijriDay: dto.hijriDay,
      overrideGregorianIso: dto.overrideGregorianIso ?? null,
      category: dto.category,
      importance: dto.importance,
      description: dto.description?.trim() || null,
      recommendedAmal: dto.recommendedAmal?.trim() || null,
      linkedTasbeehId: dto.linkedTasbeehId?.trim() || null,
      linkedZiyaratSlug: dto.linkedZiyaratSlug?.trim() || null,
      adminPrepNotes: dto.adminPrepNotes?.trim() || null,
      sourceZiyaratSlug: null,
      isActive: dto.isActive ?? true,
      updatedAt: new Date().toISOString(),
    };
    this.fallbackMiqaats.push(fb);
    const mapped = this.toAdminMiqaatItem(fb, todayIso);
    await this.auditLog.record({
      actor,
      action: 'MIQAAT_CREATED',
      entityType: 'MIQAAT',
      entityId: mapped.id,
      summary: `Created calendar Miqaat '${mapped.title}'`,
      afterSnapshot: { ...mapped },
    });
    return mapped;
  }

  async updateAdminMiqaat(
    actor: AuthenticatedAdmin,
    id: string,
    dto: PatchAdminMiqaatDto,
  ): Promise<AdminMiqaatItem> {
    await this.ensureMiqaatsSeeded();
    const todayIso = getTodayIsoDate();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.systemMiqaat.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundException('Calendar Miqaat entry not found.');
        }
        const before = this.toAdminMiqaatItem(this.mapDbMiqaat(existing), todayIso);

        const updated = await this.prisma.client.systemMiqaat.update({
          where: { id },
          data: {
            ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
            ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle?.trim() || null } : {}),
            ...(dto.hijriYear !== undefined ? { hijriYear: dto.hijriYear } : {}),
            ...(dto.hijriMonth !== undefined ? { hijriMonth: dto.hijriMonth } : {}),
            ...(dto.hijriDay !== undefined ? { hijriDay: dto.hijriDay } : {}),
            ...(dto.overrideGregorianIso !== undefined
              ? {
                  overrideGregorianDate: dto.overrideGregorianIso
                    ? new Date(`${dto.overrideGregorianIso}T00:00:00.000Z`)
                    : null,
                }
              : {}),
            ...(dto.category !== undefined ? { category: dto.category } : {}),
            ...(dto.importance !== undefined ? { importance: dto.importance } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
            ...(dto.description !== undefined
              ? { description: dto.description?.trim() || null }
              : {}),
            ...(dto.recommendedAmal !== undefined
              ? { recommendedAmal: dto.recommendedAmal?.trim() || null }
              : {}),
            ...(dto.linkedTasbeehId !== undefined
              ? { linkedTasbeehId: dto.linkedTasbeehId?.trim() || null }
              : {}),
            ...(dto.linkedZiyaratSlug !== undefined
              ? { linkedZiyaratSlug: dto.linkedZiyaratSlug?.trim() || null }
              : {}),
            ...(dto.adminPrepNotes !== undefined
              ? { adminPrepNotes: dto.adminPrepNotes?.trim() || null }
              : {}),
          },
        });
        const after = this.toAdminMiqaatItem(this.mapDbMiqaat(updated), todayIso);

        await this.auditLog.record({
          actor,
          action: 'MIQAAT_UPDATED',
          entityType: 'MIQAAT',
          entityId: id,
          summary: `Updated Miqaat '${after.title}' (active=${after.isActive})`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });
        return after;
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
        this.logger.warn(`Miqaat update fallback: ${(err as Error).message}`);
      }
    }

    const idx = this.fallbackMiqaats.findIndex((m) => m.id === id);
    if (idx === -1) {
      throw new NotFoundException('Calendar Miqaat entry not found.');
    }
    const prevRecord = this.fallbackMiqaats[idx];
    const before = this.toAdminMiqaatItem(prevRecord, todayIso);
    const nextRecord: StoredMiqaatRecord = {
      ...prevRecord,
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle?.trim() || null } : {}),
      ...(dto.hijriYear !== undefined ? { hijriYear: dto.hijriYear } : {}),
      ...(dto.hijriMonth !== undefined ? { hijriMonth: dto.hijriMonth } : {}),
      ...(dto.hijriDay !== undefined ? { hijriDay: dto.hijriDay } : {}),
      ...(dto.overrideGregorianIso !== undefined
        ? { overrideGregorianIso: dto.overrideGregorianIso }
        : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.importance !== undefined ? { importance: dto.importance } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description?.trim() || null }
        : {}),
      ...(dto.recommendedAmal !== undefined
        ? { recommendedAmal: dto.recommendedAmal?.trim() || null }
        : {}),
      ...(dto.linkedTasbeehId !== undefined
        ? { linkedTasbeehId: dto.linkedTasbeehId?.trim() || null }
        : {}),
      ...(dto.linkedZiyaratSlug !== undefined
        ? { linkedZiyaratSlug: dto.linkedZiyaratSlug?.trim() || null }
        : {}),
      ...(dto.adminPrepNotes !== undefined
        ? { adminPrepNotes: dto.adminPrepNotes?.trim() || null }
        : {}),
      updatedAt: new Date().toISOString(),
    };
    this.fallbackMiqaats[idx] = nextRecord;
    const after = this.toAdminMiqaatItem(nextRecord, todayIso);

    await this.auditLog.record({
      actor,
      action: 'MIQAAT_UPDATED',
      entityType: 'MIQAAT',
      entityId: id,
      summary: `Updated Miqaat '${after.title}' (active=${after.isActive})`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...after },
    });
    return after;
  }

  async deleteAdminMiqaat(
    actor: AuthenticatedAdmin,
    id: string,
  ): Promise<{ deleted: boolean }> {
    await this.ensureMiqaatsSeeded();
    const todayIso = getTodayIsoDate();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.systemMiqaat.findUnique({ where: { id } });
        if (!existing) {
          throw new NotFoundException('Calendar Miqaat entry not found.');
        }
        const before = this.toAdminMiqaatItem(this.mapDbMiqaat(existing), todayIso);
        await this.prisma.client.systemMiqaat.delete({ where: { id } });

        await this.auditLog.record({
          actor,
          action: 'MIQAAT_DELETED',
          entityType: 'MIQAAT',
          entityId: id,
          summary: `Deleted Miqaat '${before.title}'`,
          beforeSnapshot: { ...before },
        });
        return { deleted: true };
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
      }
    }

    const idx = this.fallbackMiqaats.findIndex((m) => m.id === id);
    if (idx === -1) {
      throw new NotFoundException('Calendar Miqaat entry not found.');
    }
    const [removed] = this.fallbackMiqaats.splice(idx, 1);
    await this.auditLog.record({
      actor,
      action: 'MIQAAT_DELETED',
      entityType: 'MIQAAT',
      entityId: id,
      summary: `Deleted Miqaat '${removed.title}'`,
      beforeSnapshot: { ...this.toAdminMiqaatItem(removed, todayIso) },
    });
    return { deleted: true };
  }

  async syncUrusFromZiyarat(site: {
    slug: string;
    urusTitle: string;
    city: string;
    country: string;
    urusHijriMonth: number;
    urusHijriDay: number;
    isActive: boolean;
    syncUrusToCalendar: boolean;
  }): Promise<void> {
    if (!site.syncUrusToCalendar) {
      return;
    }
    await this.ensureMiqaatsSeeded();
    const syncSlug = `ziyarat-urus-${site.slug}`;
    const subtitle = `${site.city}, ${site.country}`;

    if (this.prisma.connected) {
      try {
        await this.prisma.client.systemMiqaat.upsert({
          where: { slug: syncSlug },
          update: {
            title: site.urusTitle,
            subtitle,
            hijriMonth: site.urusHijriMonth,
            hijriDay: site.urusHijriDay,
            linkedZiyaratSlug: site.slug,
            sourceZiyaratSlug: site.slug,
            isActive: site.isActive,
          },
          create: {
            slug: syncSlug,
            title: site.urusTitle,
            subtitle,
            hijriMonth: site.urusHijriMonth,
            hijriDay: site.urusHijriDay,
            category: 'URUS',
            importance: 'SIGNIFICANT',
            linkedZiyaratSlug: site.slug,
            sourceZiyaratSlug: site.slug,
            isActive: site.isActive,
          },
        });
        return;
      } catch (err) {
        this.logger.warn(`Sync Urus fallback: ${(err as Error).message}`);
      }
    }

    const idx = this.fallbackMiqaats.findIndex((m) => m.slug === syncSlug);
    if (idx >= 0) {
      this.fallbackMiqaats[idx] = {
        ...this.fallbackMiqaats[idx],
        title: site.urusTitle,
        subtitle,
        hijriMonth: site.urusHijriMonth,
        hijriDay: site.urusHijriDay,
        linkedZiyaratSlug: site.slug,
        sourceZiyaratSlug: site.slug,
        isActive: site.isActive,
        updatedAt: new Date().toISOString(),
      };
    } else {
      this.fallbackMiqaats.push({
        id: `miqaat-sync-${Date.now()}`,
        slug: syncSlug,
        hijriYear: null,
        hijriMonth: site.urusHijriMonth,
        hijriDay: site.urusHijriDay,
        overrideGregorianIso: null,
        title: site.urusTitle,
        subtitle,
        category: 'URUS',
        importance: 'SIGNIFICANT',
        description: null,
        recommendedAmal: null,
        linkedTasbeehId: null,
        linkedZiyaratSlug: site.slug,
        adminPrepNotes: null,
        sourceZiyaratSlug: site.slug,
        isActive: site.isActive,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  private async loadStoredEvents(): Promise<StoredPersonalEvent[]> {
    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.calendarEvent.findMany({
          orderBy: { createdAt: 'asc' },
        });
        return rows.map((r) => ({
          id: r.id,
          title: r.title,
          location: r.location,
          notes: r.notes,
          baseIsoDate: r.baseGregorianDate.toISOString().split('T')[0],
          hijriYear: r.hijriYear,
          hijriMonth: r.hijriMonth,
          hijriDay: r.hijriDay,
          startTime: r.startTime,
          endTime: r.endTime,
          isAllDay: r.isAllDay,
          tag: r.tag as unknown as CalendarEventTag,
          anchor: r.anchor as unknown as CalendarAnchorType,
          recurrence: r.recurrence as unknown as CalendarRecurrence,
          colorHex: r.colorHex,
        }));
      } catch (err) {
        this.logger.warn(`Using in-memory calendar fallback: ${(err as Error).message}`);
      }
    }
    return this.fallbackEvents;
  }

  private async loadActivePublicMiqaats(): Promise<StoredMiqaatRecord[]> {
    const all = await this.loadAllMiqaatRecords();
    return all.filter((m) => m.isActive);
  }

  async getEventsInRange(
    startIso: string,
    endIso: string,
    includeAyyam = false,
  ): Promise<CalendarEventItem[]> {
    const startParts = parseIsoDate(startIso);
    const endParts = parseIsoDate(endIso);
    const startJdn = gregorianToJdn(startParts.year, startParts.month, startParts.day);
    const endJdn = Math.min(
      startJdn + 400,
      gregorianToJdn(endParts.year, endParts.month, endParts.day),
    );

    const [personalEvents, miqaats] = await Promise.all([
      this.loadStoredEvents(),
      this.loadActivePublicMiqaats(),
    ]);

    const items: CalendarEventItem[] = [];

    for (let jdn = startJdn; jdn <= endJdn; jdn++) {
      const greg = jdnToGregorian(jdn);
      const misri = jdnToMisri(jdn);
      const hijriFormatted = `${misri.day} ${misri.monthName} ${misri.year}H`;

      // 1. Official System Miqaats (recurring, year-specific, or Gregorian override)
      for (const mq of miqaats) {
        let matchesToday = false;
        if (mq.overrideGregorianIso) {
          matchesToday = mq.overrideGregorianIso === greg.isoDate;
        } else if (mq.hijriYear) {
          matchesToday =
            mq.hijriYear === misri.year &&
            mq.hijriMonth === misri.month &&
            mq.hijriDay === misri.day;
        } else {
          matchesToday = mq.hijriMonth === misri.month && mq.hijriDay === misri.day;
        }

        if (matchesToday) {
          // Notice: adminPrepNotes is strictly omitted from public CalendarEventItem!
          items.push({
            id: `miqaat-${mq.slug}-${misri.year}`,
            title: mq.title,
            subtitle: mq.subtitle ?? undefined,
            isoDate: greg.isoDate,
            hijriYear: misri.year,
            hijriMonth: misri.month,
            hijriDay: misri.day,
            hijriFormatted,
            isAllDay: true,
            tag: CalendarEventTag.MIQAAT,
            anchor: mq.overrideGregorianIso
              ? CalendarAnchorType.GREGORIAN
              : CalendarAnchorType.MISRI,
            recurrence:
              mq.overrideGregorianIso || mq.hijriYear
                ? CalendarRecurrence.NONE
                : CalendarRecurrence.YEARLY,
            isSystemMiqaat: true,
            miqaatSlug: mq.slug,
            miqaatCategory: mq.category,
            miqaatImportance: mq.importance,
            description: mq.description ?? undefined,
            recommendedAmal: mq.recommendedAmal ?? undefined,
            linkedTasbeehId: mq.linkedTasbeehId ?? undefined,
            linkedZiyaratSlug: mq.linkedZiyaratSlug ?? undefined,
            colorHex: mq.importance === 'MAJOR' ? '#d97706' : '#2d6a4f',
          });
        }
      }

      if (
        includeAyyam &&
        (misri.day === 13 || misri.day === 14 || misri.day === 15) &&
        misri.month !== 9 &&
        !(misri.month === 12 && misri.day === 13)
      ) {
        items.push({
          id: `ayyam-${misri.year}-${misri.month}-${misri.day}`,
          title: `Ayyam al-Beedh (${misri.day} ${misri.monthShortName})`,
          subtitle: 'White-moon fasting observance',
          isoDate: greg.isoDate,
          hijriYear: misri.year,
          hijriMonth: misri.month,
          hijriDay: misri.day,
          hijriFormatted,
          isAllDay: true,
          tag: CalendarEventTag.MIQAAT,
          anchor: CalendarAnchorType.MISRI,
          recurrence: CalendarRecurrence.MONTHLY,
          isSystemMiqaat: true,
          miqaatCategory: 'AYYAM',
          miqaatImportance: 'OBSERVANCE',
          colorHex: '#52b788',
        });
      }

      // 2. Personal / Family Events
      for (const ev of personalEvents) {
        const baseParts = parseIsoDate(ev.baseIsoDate);
        let matched = false;
        let suffix = '';

        if (ev.recurrence === CalendarRecurrence.NONE) {
          matched = ev.baseIsoDate === greg.isoDate;
        } else if (ev.recurrence === CalendarRecurrence.YEARLY) {
          const matchesMisri = ev.hijriMonth === misri.month && ev.hijriDay === misri.day;
          const matchesGreg = baseParts.month === greg.month && baseParts.day === greg.day;

          if (ev.anchor === CalendarAnchorType.MISRI && matchesMisri) {
            matched = true;
          } else if (ev.anchor === CalendarAnchorType.GREGORIAN && matchesGreg) {
            matched = true;
          } else if (ev.anchor === CalendarAnchorType.BOTH) {
            if (matchesMisri && matchesGreg) {
              matched = true;
            } else if (matchesMisri) {
              matched = true;
              suffix = ' · Waras (Misri)';
            } else if (matchesGreg) {
              matched = true;
              suffix = ' · Gregorian';
            }
          }
        } else if (ev.recurrence === CalendarRecurrence.MONTHLY) {
          if (ev.anchor === CalendarAnchorType.GREGORIAN) {
            matched = baseParts.day === greg.day;
          } else {
            matched = ev.hijriDay === misri.day;
          }
        }

        if (matched) {
          const originMonth = MISRI_MONTHS[ev.hijriMonth - 1]?.shortName ?? '';
          items.push({
            id: `${ev.id}-${greg.isoDate}`,
            title: `${ev.title}${suffix}`,
            subtitle: ev.location || `${ev.hijriDay} ${originMonth}`,
            location: ev.location ?? undefined,
            notes: ev.notes ?? undefined,
            isoDate: greg.isoDate,
            hijriYear: misri.year,
            hijriMonth: misri.month,
            hijriDay: misri.day,
            hijriFormatted,
            startTime: ev.startTime ?? undefined,
            endTime: ev.endTime ?? undefined,
            isAllDay: ev.isAllDay,
            tag: ev.tag,
            anchor: ev.anchor,
            recurrence: ev.recurrence,
            isSystemMiqaat: false,
            colorHex: ev.colorHex,
          });
        }
      }
    }

    return items;
  }

  async getUpcomingSchedule(fromIso?: string, days = 60): Promise<CalendarEventItem[]> {
    const startIso = fromIso ? fromIso.split('T')[0] : getTodayIsoDate();
    const startParts = parseIsoDate(startIso);
    const endGreg = jdnToGregorian(
      gregorianToJdn(startParts.year, startParts.month, startParts.day) + Math.min(days, 365),
    );
    return this.getEventsInRange(startIso, endGreg.isoDate, false);
  }

  async createEvent(dto: CreateCalendarEventDto): Promise<CalendarEventItem> {
    const misri = gregorianToMisri(dto.isoDate);
    const colorHex = TAG_COLORS[dto.tag] || '#2d6a4f';
    const isAllDay = dto.isAllDay ?? (!dto.startTime && !dto.endTime);

    if (this.prisma.connected) {
      try {
        const created = await this.prisma.client.calendarEvent.create({
          data: {
            userId: dto.userId || null,
            title: dto.title.trim(),
            location: dto.location?.trim() || null,
            notes: dto.notes?.trim() || null,
            baseGregorianDate: new Date(`${dto.isoDate}T00:00:00.000Z`),
            hijriYear: misri.year,
            hijriMonth: misri.month,
            hijriDay: misri.day,
            startTime: isAllDay ? null : dto.startTime || null,
            endTime: isAllDay ? null : dto.endTime || null,
            isAllDay,
            tag: dto.tag,
            anchor: dto.anchor,
            recurrence: dto.recurrence,
            colorHex,
          },
        });

        return {
          id: created.id,
          title: created.title,
          subtitle: created.location || `${misri.day} ${misri.monthShortName}`,
          location: created.location ?? undefined,
          notes: created.notes ?? undefined,
          isoDate: dto.isoDate,
          hijriYear: misri.year,
          hijriMonth: misri.month,
          hijriDay: misri.day,
          hijriFormatted: `${misri.day} ${misri.monthName} ${misri.year}H`,
          startTime: created.startTime ?? undefined,
          endTime: created.endTime ?? undefined,
          isAllDay: created.isAllDay,
          tag: dto.tag,
          anchor: dto.anchor,
          recurrence: dto.recurrence,
          isSystemMiqaat: false,
          colorHex,
        };
      } catch (err) {
        this.logger.warn(`Saving event in fallback memory: ${(err as Error).message}`);
      }
    }

    const fallbackId = `local-${Date.now()}`;
    this.fallbackEvents.push({
      id: fallbackId,
      title: dto.title.trim(),
      location: dto.location?.trim() || null,
      notes: dto.notes?.trim() || null,
      baseIsoDate: dto.isoDate,
      hijriYear: misri.year,
      hijriMonth: misri.month,
      hijriDay: misri.day,
      startTime: isAllDay ? null : dto.startTime || null,
      endTime: isAllDay ? null : dto.endTime || null,
      isAllDay,
      tag: dto.tag,
      anchor: dto.anchor,
      recurrence: dto.recurrence,
      colorHex,
    });
    return {
      id: fallbackId,
      title: dto.title.trim(),
      location: dto.location?.trim(),
      notes: dto.notes?.trim(),
      isoDate: dto.isoDate,
      hijriYear: misri.year,
      hijriMonth: misri.month,
      hijriDay: misri.day,
      hijriFormatted: `${misri.day} ${misri.monthName} ${misri.year}H`,
      startTime: isAllDay ? undefined : dto.startTime,
      endTime: isAllDay ? undefined : dto.endTime,
      isAllDay,
      tag: dto.tag,
      anchor: dto.anchor,
      recurrence: dto.recurrence,
      isSystemMiqaat: false,
      colorHex,
    };
  }

  async deleteEvent(rawId: string): Promise<{ deleted: boolean }> {
    const uuidMatch = rawId.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i,
    );
    const id = uuidMatch ? uuidMatch[1] : rawId.replace(/-\d{4}-\d{2}-\d{2}$/, '');

    if (this.prisma.connected) {
      try {
        await this.prisma.client.calendarEvent.delete({ where: { id } });
        return { deleted: true };
      } catch {
        // fallback below
      }
    }
    this.fallbackEvents = this.fallbackEvents.filter((e) => e.id !== id);
    return { deleted: true };
  }
}
