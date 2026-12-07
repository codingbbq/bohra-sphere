import {
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  AdminZiyaratSiteItem,
  computeZiyaratBadges,
  getUpcomingZiyaratUrusList,
  gregorianToMisri,
  WORLDWIDE_ZIYARATS,
  ZiyaratBadge,
  ZiyaratRegion,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
import { AuthenticatedAdmin } from '../admin-auth/admin-jwt.types';
import { AuditLogService } from '../audit-log/audit-log.service';
import { CalendarService } from '../calendar/calendar.service';
import {
  PatchAdminZiyaratSiteDto,
  UpsertAdminZiyaratSiteDto,
} from './dto/admin-ziyarat-site.dto';
import { CreateZiyaratVisitDto } from './dto/create-ziyarat-visit.dto';

interface StoredZiyaratSite extends Omit<AdminZiyaratSiteItem, 'visitCount'> {}

function slugifySite(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

@Injectable()
export class ZiyaratService {
  private readonly logger = new Logger(ZiyaratService.name);
  private dbSitesSeeded = false;
  private fallbackVisits: ZiyaratVisitLog[] = [];
  private fallbackSites: StoredZiyaratSite[] = WORLDWIDE_ZIYARATS.map((s, idx) => ({
    ...s,
    personalities: [...s.personalities],
    heroImages: [...s.heroImages],
    didYouKnow: [...s.didYouKnow],
    amenities: [...s.amenities],
    isFeatured: Boolean(s.isFeatured),
    isActive: true,
    geofenceRadiusMeters: s.geofenceRadiusMeters ?? 200,
    syncUrusToCalendar: true,
    sortOrder: idx + 1,
    updatedAt: new Date().toISOString(),
  }));

  constructor(
    private readonly prisma: PrismaService,
    private readonly calendarService: CalendarService,
    private readonly auditLog: AuditLogService,
  ) {}

  private async ensureSitesSeeded(): Promise<void> {
    if (!this.prisma.connected || this.dbSitesSeeded) {
      return;
    }
    try {
      const count = await this.prisma.client.ziyaratSiteRecord.count();
      if (count === 0) {
        for (let idx = 0; idx < WORLDWIDE_ZIYARATS.length; idx++) {
          const site = WORLDWIDE_ZIYARATS[idx];
          await this.prisma.client.ziyaratSiteRecord.upsert({
            where: { slug: site.slug },
            update: {},
            create: {
              id: site.id,
              slug: site.slug,
              name: site.name,
              subtitle: site.subtitle,
              personalities: [...site.personalities],
              region: site.region,
              city: site.city,
              stateOrProvince: site.stateOrProvince,
              country: site.country,
              latitude: site.latitude,
              longitude: site.longitude,
              geofenceRadiusMeters: site.geofenceRadiusMeters ?? 200,
              urusHijriMonth: site.urusHijriMonth,
              urusHijriDay: site.urusHijriDay,
              urusTitle: site.urusTitle,
              syncUrusToCalendar: true,
              heroImages: [...site.heroImages],
              accentColor: site.accentColor,
              architecturalNote: site.architecturalNote,
              history: site.history,
              didYouKnow: [...site.didYouKnow],
              amenities: [...site.amenities],
              visitingHours: site.visitingHours,
              noorPointsReward: site.noorPointsReward,
              isFeatured: Boolean(site.isFeatured),
              isActive: true,
              sortOrder: idx + 1,
            },
          });
        }
      }
      this.dbSitesSeeded = true;
    } catch (err) {
      this.logger.warn(`Ziyarat sites DB seed skipped: ${(err as Error).message}`);
    }
  }

  private mapDbSite(row: {
    id: string;
    slug: string;
    name: string;
    subtitle: string;
    personalities: string[];
    region: string;
    city: string;
    stateOrProvince: string;
    country: string;
    latitude: number;
    longitude: number;
    geofenceRadiusMeters: number;
    urusHijriMonth: number;
    urusHijriDay: number;
    urusTitle: string;
    syncUrusToCalendar: boolean;
    heroImages: string[];
    accentColor: string;
    architecturalNote: string;
    history: string;
    didYouKnow: string[];
    amenities: string[];
    visitingHours: string;
    noorPointsReward: number;
    isFeatured: boolean;
    isActive: boolean;
    sortOrder: number;
    updatedAt: Date;
  }): StoredZiyaratSite {
    return {
      id: row.id,
      slug: row.slug,
      name: row.name,
      subtitle: row.subtitle,
      personalities: row.personalities,
      region: row.region as Exclude<ZiyaratRegion, 'ALL'>,
      city: row.city,
      stateOrProvince: row.stateOrProvince,
      country: row.country,
      latitude: row.latitude,
      longitude: row.longitude,
      geofenceRadiusMeters: row.geofenceRadiusMeters,
      urusHijriMonth: row.urusHijriMonth,
      urusHijriDay: row.urusHijriDay,
      urusTitle: row.urusTitle,
      syncUrusToCalendar: row.syncUrusToCalendar,
      heroImages: row.heroImages,
      accentColor: row.accentColor,
      architecturalNote: row.architecturalNote,
      history: row.history,
      didYouKnow: row.didYouKnow,
      amenities: row.amenities,
      visitingHours: row.visitingHours,
      noorPointsReward: row.noorPointsReward,
      isFeatured: row.isFeatured,
      isActive: row.isActive,
      sortOrder: row.sortOrder,
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async loadAllSites(): Promise<StoredZiyaratSite[]> {
    await this.ensureSitesSeeded();

    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.ziyaratSiteRecord.findMany({
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        });
        if (rows.length > 0) {
          return rows.map((r) => this.mapDbSite(r));
        }
      } catch (err) {
        this.logger.warn(`Ziyarat sites fallback read: ${(err as Error).message}`);
      }
    }

    return [...this.fallbackSites].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async getSites(region?: ZiyaratRegion): Promise<ZiyaratSite[]> {
    const all = await this.loadAllSites();
    const active = all.filter((s) => s.isActive);
    if (!region || region === 'ALL') {
      return active;
    }
    return active.filter((s) => s.region === region);
  }

  async getUpcomingUrus(limit = 5) {
    const activeSites = await this.getSites();
    return getUpcomingZiyaratUrusList(activeSites, limit);
  }

  private async getVisitCountsBySiteId(): Promise<Map<string, number>> {
    const counts = new Map<string, number>();

    if (this.prisma.connected) {
      try {
        const grouped = await this.prisma.client.ziyaratVisit.groupBy({
          by: ['siteId'],
          _count: { _all: true },
        });
        for (const row of grouped) {
          counts.set(row.siteId, row._count._all);
        }
        return counts;
      } catch {
        // fallback below
      }
    }

    for (const v of this.fallbackVisits) {
      counts.set(v.siteId, (counts.get(v.siteId) ?? 0) + 1);
    }
    return counts;
  }

  async listAdminSites(): Promise<AdminZiyaratSiteItem[]> {
    const [sites, visitCounts] = await Promise.all([
      this.loadAllSites(),
      this.getVisitCountsBySiteId(),
    ]);

    return sites.map((site) => ({
      ...site,
      visitCount: visitCounts.get(site.id) ?? 0,
    }));
  }

  async createAdminSite(
    actor: AuthenticatedAdmin,
    dto: UpsertAdminZiyaratSiteDto,
  ): Promise<AdminZiyaratSiteItem> {
    await this.ensureSitesSeeded();
    const slug = dto.slug?.trim()
      ? slugifySite(dto.slug.trim())
      : slugifySite(`${dto.name}-${dto.city}`);

    const geofenceRadiusMeters = dto.geofenceRadiusMeters ?? 200;
    const syncUrusToCalendar = dto.syncUrusToCalendar ?? true;
    const accentColor = dto.accentColor?.trim() || '#1b4d3e';
    const noorPointsReward = dto.noorPointsReward ?? 50;
    const isFeatured = dto.isFeatured ?? false;
    const isActive = dto.isActive ?? true;
    const sortOrder = dto.sortOrder ?? this.fallbackSites.length + 1;

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.ziyaratSiteRecord.findUnique({
          where: { slug },
        });
        if (existing) {
          throw new ConflictException(`A Ziyarat site with slug '${slug}' already exists.`);
        }

        const created = await this.prisma.client.ziyaratSiteRecord.create({
          data: {
            slug,
            name: dto.name.trim(),
            subtitle: dto.subtitle.trim(),
            personalities: dto.personalities.map((p) => p.trim()).filter(Boolean),
            region: dto.region,
            city: dto.city.trim(),
            stateOrProvince: dto.stateOrProvince.trim(),
            country: dto.country.trim(),
            latitude: dto.latitude,
            longitude: dto.longitude,
            geofenceRadiusMeters,
            urusHijriMonth: dto.urusHijriMonth,
            urusHijriDay: dto.urusHijriDay,
            urusTitle: dto.urusTitle.trim(),
            syncUrusToCalendar,
            heroImages: dto.heroImages.map((u) => u.trim()).filter(Boolean),
            accentColor,
            architecturalNote: dto.architecturalNote.trim(),
            history: dto.history.trim(),
            didYouKnow: (dto.didYouKnow ?? []).map((x) => x.trim()).filter(Boolean),
            amenities: (dto.amenities ?? []).map((x) => x.trim()).filter(Boolean),
            visitingHours: dto.visitingHours.trim(),
            noorPointsReward,
            isFeatured,
            isActive,
            sortOrder,
          },
        });

        const mapped: AdminZiyaratSiteItem = {
          ...this.mapDbSite(created),
          visitCount: 0,
        };

        await this.calendarService.syncUrusFromZiyarat(mapped);
        await this.auditLog.record({
          actor,
          action: 'ZIYARAT_SITE_CREATED',
          entityType: 'ZIYARAT_SITE',
          entityId: mapped.id,
          summary: `Created Ziyarat site '${mapped.name}' (${mapped.city}, ${mapped.country})`,
          afterSnapshot: { ...mapped },
        });
        return mapped;
      } catch (err) {
        if (err instanceof ConflictException) throw err;
        this.logger.warn(`Ziyarat create fallback: ${(err as Error).message}`);
      }
    }

    if (this.fallbackSites.some((s) => s.slug === slug)) {
      throw new ConflictException(`A Ziyarat site with slug '${slug}' already exists.`);
    }
    const fb: StoredZiyaratSite = {
      id: `ziyarat-${Date.now()}`,
      slug,
      name: dto.name.trim(),
      subtitle: dto.subtitle.trim(),
      personalities: dto.personalities.map((p) => p.trim()).filter(Boolean),
      region: dto.region,
      city: dto.city.trim(),
      stateOrProvince: dto.stateOrProvince.trim(),
      country: dto.country.trim(),
      latitude: dto.latitude,
      longitude: dto.longitude,
      geofenceRadiusMeters,
      urusHijriMonth: dto.urusHijriMonth,
      urusHijriDay: dto.urusHijriDay,
      urusTitle: dto.urusTitle.trim(),
      syncUrusToCalendar,
      heroImages: dto.heroImages.map((u) => u.trim()).filter(Boolean),
      accentColor,
      architecturalNote: dto.architecturalNote.trim(),
      history: dto.history.trim(),
      didYouKnow: (dto.didYouKnow ?? []).map((x) => x.trim()).filter(Boolean),
      amenities: (dto.amenities ?? []).map((x) => x.trim()).filter(Boolean),
      visitingHours: dto.visitingHours.trim(),
      noorPointsReward,
      isFeatured,
      isActive,
      sortOrder,
      updatedAt: new Date().toISOString(),
    };
    this.fallbackSites.push(fb);
    const mapped: AdminZiyaratSiteItem = { ...fb, visitCount: 0 };
    await this.calendarService.syncUrusFromZiyarat(mapped);
    await this.auditLog.record({
      actor,
      action: 'ZIYARAT_SITE_CREATED',
      entityType: 'ZIYARAT_SITE',
      entityId: mapped.id,
      summary: `Created Ziyarat site '${mapped.name}' (${mapped.city}, ${mapped.country})`,
      afterSnapshot: { ...mapped },
    });
    return mapped;
  }

  async updateAdminSite(
    actor: AuthenticatedAdmin,
    id: string,
    dto: PatchAdminZiyaratSiteDto,
  ): Promise<AdminZiyaratSiteItem> {
    await this.ensureSitesSeeded();
    const visitCounts = await this.getVisitCountsBySiteId();

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.ziyaratSiteRecord.findUnique({
          where: { id },
        });
        if (!existing) {
          throw new NotFoundException('Ziyarat site not found.');
        }
        const before = this.mapDbSite(existing);

        const updated = await this.prisma.client.ziyaratSiteRecord.update({
          where: { id },
          data: {
            ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
            ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle.trim() } : {}),
            ...(dto.personalities !== undefined
              ? { personalities: dto.personalities.map((p) => p.trim()).filter(Boolean) }
              : {}),
            ...(dto.region !== undefined ? { region: dto.region } : {}),
            ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
            ...(dto.stateOrProvince !== undefined
              ? { stateOrProvince: dto.stateOrProvince.trim() }
              : {}),
            ...(dto.country !== undefined ? { country: dto.country.trim() } : {}),
            ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
            ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
            ...(dto.geofenceRadiusMeters !== undefined
              ? { geofenceRadiusMeters: dto.geofenceRadiusMeters }
              : {}),
            ...(dto.urusHijriMonth !== undefined
              ? { urusHijriMonth: dto.urusHijriMonth }
              : {}),
            ...(dto.urusHijriDay !== undefined ? { urusHijriDay: dto.urusHijriDay } : {}),
            ...(dto.urusTitle !== undefined ? { urusTitle: dto.urusTitle.trim() } : {}),
            ...(dto.syncUrusToCalendar !== undefined
              ? { syncUrusToCalendar: dto.syncUrusToCalendar }
              : {}),
            ...(dto.heroImages !== undefined
              ? { heroImages: dto.heroImages.map((u) => u.trim()).filter(Boolean) }
              : {}),
            ...(dto.accentColor !== undefined
              ? { accentColor: dto.accentColor.trim() }
              : {}),
            ...(dto.architecturalNote !== undefined
              ? { architecturalNote: dto.architecturalNote.trim() }
              : {}),
            ...(dto.history !== undefined ? { history: dto.history.trim() } : {}),
            ...(dto.didYouKnow !== undefined
              ? { didYouKnow: dto.didYouKnow.map((x) => x.trim()).filter(Boolean) }
              : {}),
            ...(dto.amenities !== undefined
              ? { amenities: dto.amenities.map((x) => x.trim()).filter(Boolean) }
              : {}),
            ...(dto.visitingHours !== undefined
              ? { visitingHours: dto.visitingHours.trim() }
              : {}),
            ...(dto.noorPointsReward !== undefined
              ? { noorPointsReward: dto.noorPointsReward }
              : {}),
            ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
            ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
            ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
          },
        });
        const after: AdminZiyaratSiteItem = {
          ...this.mapDbSite(updated),
          visitCount: visitCounts.get(id) ?? 0,
        };

        await this.calendarService.syncUrusFromZiyarat(after);
        await this.auditLog.record({
          actor,
          action: 'ZIYARAT_SITE_UPDATED',
          entityType: 'ZIYARAT_SITE',
          entityId: id,
          summary: `Updated Ziyarat site '${after.name}' (active=${after.isActive}, featured=${after.isFeatured})`,
          beforeSnapshot: { ...before },
          afterSnapshot: { ...after },
        });
        return after;
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
        this.logger.warn(`Ziyarat update fallback: ${(err as Error).message}`);
      }
    }

    const idx = this.fallbackSites.findIndex((s) => s.id === id);
    if (idx === -1) {
      throw new NotFoundException('Ziyarat site not found.');
    }
    const before = { ...this.fallbackSites[idx] };
    const next: StoredZiyaratSite = {
      ...before,
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.subtitle !== undefined ? { subtitle: dto.subtitle.trim() } : {}),
      ...(dto.personalities !== undefined
        ? { personalities: dto.personalities.map((p) => p.trim()).filter(Boolean) }
        : {}),
      ...(dto.region !== undefined ? { region: dto.region } : {}),
      ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
      ...(dto.stateOrProvince !== undefined
        ? { stateOrProvince: dto.stateOrProvince.trim() }
        : {}),
      ...(dto.country !== undefined ? { country: dto.country.trim() } : {}),
      ...(dto.latitude !== undefined ? { latitude: dto.latitude } : {}),
      ...(dto.longitude !== undefined ? { longitude: dto.longitude } : {}),
      ...(dto.geofenceRadiusMeters !== undefined
        ? { geofenceRadiusMeters: dto.geofenceRadiusMeters }
        : {}),
      ...(dto.urusHijriMonth !== undefined
        ? { urusHijriMonth: dto.urusHijriMonth }
        : {}),
      ...(dto.urusHijriDay !== undefined ? { urusHijriDay: dto.urusHijriDay } : {}),
      ...(dto.urusTitle !== undefined ? { urusTitle: dto.urusTitle.trim() } : {}),
      ...(dto.syncUrusToCalendar !== undefined
        ? { syncUrusToCalendar: dto.syncUrusToCalendar }
        : {}),
      ...(dto.heroImages !== undefined
        ? { heroImages: dto.heroImages.map((u) => u.trim()).filter(Boolean) }
        : {}),
      ...(dto.accentColor !== undefined ? { accentColor: dto.accentColor.trim() } : {}),
      ...(dto.architecturalNote !== undefined
        ? { architecturalNote: dto.architecturalNote.trim() }
        : {}),
      ...(dto.history !== undefined ? { history: dto.history.trim() } : {}),
      ...(dto.didYouKnow !== undefined
        ? { didYouKnow: dto.didYouKnow.map((x) => x.trim()).filter(Boolean) }
        : {}),
      ...(dto.amenities !== undefined
        ? { amenities: dto.amenities.map((x) => x.trim()).filter(Boolean) }
        : {}),
      ...(dto.visitingHours !== undefined
        ? { visitingHours: dto.visitingHours.trim() }
        : {}),
      ...(dto.noorPointsReward !== undefined
        ? { noorPointsReward: dto.noorPointsReward }
        : {}),
      ...(dto.isFeatured !== undefined ? { isFeatured: dto.isFeatured } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
      updatedAt: new Date().toISOString(),
    };
    this.fallbackSites[idx] = next;
    const after: AdminZiyaratSiteItem = { ...next, visitCount: visitCounts.get(id) ?? 0 };
    await this.calendarService.syncUrusFromZiyarat(after);
    await this.auditLog.record({
      actor,
      action: 'ZIYARAT_SITE_UPDATED',
      entityType: 'ZIYARAT_SITE',
      entityId: id,
      summary: `Updated Ziyarat site '${after.name}' (active=${after.isActive})`,
      beforeSnapshot: { ...before },
      afterSnapshot: { ...after },
    });
    return after;
  }

  async deleteAdminSite(
    actor: AuthenticatedAdmin,
    id: string,
  ): Promise<{ deleted: boolean }> {
    await this.ensureSitesSeeded();
    const visitCounts = await this.getVisitCountsBySiteId();
    const visitCount = visitCounts.get(id) ?? 0;

    if (visitCount > 0) {
      throw new ConflictException(
        `Cannot permanently delete this Ziyarat site because ${visitCount} pilgrim visit(s) exist. Hide/Archive it instead so Safar Passport stamps remain preserved.`,
      );
    }

    if (this.prisma.connected) {
      try {
        const existing = await this.prisma.client.ziyaratSiteRecord.findUnique({
          where: { id },
        });
        if (!existing) {
          throw new NotFoundException('Ziyarat site not found.');
        }
        const before = this.mapDbSite(existing);
        await this.prisma.client.ziyaratSiteRecord.delete({ where: { id } });

        await this.auditLog.record({
          actor,
          action: 'ZIYARAT_SITE_DELETED',
          entityType: 'ZIYARAT_SITE',
          entityId: id,
          summary: `Deleted unvisited Ziyarat site '${before.name}'`,
          beforeSnapshot: { ...before },
        });
        return { deleted: true };
      } catch (err) {
        if (err instanceof NotFoundException) throw err;
      }
    }

    const idx = this.fallbackSites.findIndex((s) => s.id === id);
    if (idx === -1) {
      throw new NotFoundException('Ziyarat site not found.');
    }
    const [removed] = this.fallbackSites.splice(idx, 1);
    await this.auditLog.record({
      actor,
      action: 'ZIYARAT_SITE_DELETED',
      entityType: 'ZIYARAT_SITE',
      entityId: id,
      summary: `Deleted unvisited Ziyarat site '${removed.name}'`,
      beforeSnapshot: { ...removed },
    });
    return { deleted: true };
  }

  async getVisits(): Promise<ZiyaratVisitLog[]> {
    if (this.prisma.connected) {
      try {
        const rows = await this.prisma.client.ziyaratVisit.findMany({
          orderBy: { visitedDate: 'desc' },
        });
        return rows.map((r) => ({
          id: r.id,
          siteId: r.siteId,
          siteSlug: r.siteSlug,
          visitedIsoDate: r.visitedDate.toISOString().split('T')[0],
          hijriFormatted: r.hijriFormatted,
          notes: r.notes ?? undefined,
          accompaniedBy: r.accompaniedBy ?? undefined,
          noorPointsEarned: r.noorPointsEarned,
        }));
      } catch (err) {
        this.logger.warn(`Ziyarat visits fallback mode: ${(err as Error).message}`);
      }
    }
    return this.fallbackVisits;
  }

  async getPassportOverview(): Promise<{
    visits: ZiyaratVisitLog[];
    badges: ZiyaratBadge[];
    uniqueSitesVisited: number;
    totalSitesCount: number;
    totalNoorPointsFromZiyarat: number;
  }> {
    const [visits, allSites] = await Promise.all([this.getVisits(), this.loadAllSites()]);
    const activeSites = allSites.filter((s) => s.isActive);
    const badges = computeZiyaratBadges(visits, allSites);
    const uniqueSitesVisited = new Set(visits.map((v) => v.siteId)).size;
    const totalNoorPointsFromZiyarat = visits.reduce(
      (sum, v) => sum + v.noorPointsEarned,
      0,
    );

    return {
      visits,
      badges,
      uniqueSitesVisited,
      totalSitesCount: activeSites.length,
      totalNoorPointsFromZiyarat,
    };
  }

  async logVisit(dto: CreateZiyaratVisitDto): Promise<ZiyaratVisitLog> {
    const misri = gregorianToMisri(dto.visitedIsoDate);
    const hijriFormatted = `${misri.day} ${misri.monthName} ${misri.year}H`;
    const allSites = await this.loadAllSites();
    const matchedSite = allSites.find((s) => s.id === dto.siteId || s.slug === dto.siteSlug);
    const baseNp = matchedSite?.noorPointsReward ?? 50;
    const isUrusDay =
      matchedSite &&
      matchedSite.urusHijriMonth === misri.month &&
      matchedSite.urusHijriDay === misri.day;
    const noorPointsEarned = isUrusDay ? baseNp * 2 : baseNp;

    if (this.prisma.connected) {
      try {
        const created = await this.prisma.client.ziyaratVisit.create({
          data: {
            siteId: dto.siteId,
            siteSlug: dto.siteSlug,
            visitedDate: new Date(`${dto.visitedIsoDate}T00:00:00.000Z`),
            hijriFormatted,
            notes: dto.notes?.trim() || null,
            accompaniedBy: dto.accompaniedBy?.trim() || null,
            noorPointsEarned,
          },
        });

        return {
          id: created.id,
          siteId: created.siteId,
          siteSlug: created.siteSlug,
          visitedIsoDate: dto.visitedIsoDate,
          hijriFormatted,
          notes: created.notes ?? undefined,
          accompaniedBy: created.accompaniedBy ?? undefined,
          noorPointsEarned: created.noorPointsEarned,
        };
      } catch {
        // fallback below
      }
    }

    const fallback: ZiyaratVisitLog = {
      id: `visit-${Date.now()}`,
      siteId: dto.siteId,
      siteSlug: dto.siteSlug,
      visitedIsoDate: dto.visitedIsoDate,
      hijriFormatted,
      notes: dto.notes?.trim(),
      accompaniedBy: dto.accompaniedBy?.trim(),
      noorPointsEarned,
    };
    this.fallbackVisits.unshift(fallback);
    return fallback;
  }

  async deleteVisit(id: string): Promise<{ deleted: boolean }> {
    if (this.prisma.connected) {
      try {
        await this.prisma.client.ziyaratVisit.delete({ where: { id } });
        return { deleted: true };
      } catch {
        // fallback below
      }
    }
    this.fallbackVisits = this.fallbackVisits.filter((v) => v.id !== id);
    return { deleted: true };
  }
}
