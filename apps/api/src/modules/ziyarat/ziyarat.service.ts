import { Injectable, Logger } from '@nestjs/common';
import {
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
import { CreateZiyaratVisitDto } from './dto/create-ziyarat-visit.dto';

@Injectable()
export class ZiyaratService {
  private readonly logger = new Logger(ZiyaratService.name);
  private fallbackVisits: ZiyaratVisitLog[] = [];

  constructor(private readonly prisma: PrismaService) {}

  getSites(region?: ZiyaratRegion): ZiyaratSite[] {
    if (!region || region === 'ALL') {
      return [...WORLDWIDE_ZIYARATS];
    }
    return WORLDWIDE_ZIYARATS.filter((s) => s.region === region);
  }

  getUpcomingUrus(limit = 5) {
    return getUpcomingZiyaratUrusList(WORLDWIDE_ZIYARATS, limit);
  }

  async getVisits(): Promise<ZiyaratVisitLog[]> {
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
      return this.fallbackVisits;
    }
  }

  async getPassportOverview(): Promise<{
    visits: ZiyaratVisitLog[];
    badges: ZiyaratBadge[];
    uniqueSitesVisited: number;
    totalSitesCount: number;
    totalNoorPointsFromZiyarat: number;
  }> {
    const visits = await this.getVisits();
    const badges = computeZiyaratBadges(visits, WORLDWIDE_ZIYARATS);
    const uniqueSitesVisited = new Set(visits.map((v) => v.siteId)).size;
    const totalNoorPointsFromZiyarat = visits.reduce(
      (sum, v) => sum + v.noorPointsEarned,
      0,
    );

    return {
      visits,
      badges,
      uniqueSitesVisited,
      totalSitesCount: WORLDWIDE_ZIYARATS.length,
      totalNoorPointsFromZiyarat,
    };
  }

  async logVisit(dto: CreateZiyaratVisitDto): Promise<ZiyaratVisitLog> {
    const misri = gregorianToMisri(dto.visitedIsoDate);
    const hijriFormatted = `${misri.day} ${misri.monthName} ${misri.year}H`;
    const matchedSite = WORLDWIDE_ZIYARATS.find((s) => s.id === dto.siteId);
    const baseNp = matchedSite?.noorPointsReward ?? 50;
    const isUrusDay =
      matchedSite &&
      matchedSite.urusHijriMonth === misri.month &&
      matchedSite.urusHijriDay === misri.day;
    const noorPointsEarned = isUrusDay ? baseNp * 2 : baseNp;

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
  }

  async deleteVisit(id: string): Promise<{ deleted: boolean }> {
    try {
      await this.prisma.client.ziyaratVisit.delete({ where: { id } });
      return { deleted: true };
    } catch {
      this.fallbackVisits = this.fallbackVisits.filter((v) => v.id !== id);
      return { deleted: true };
    }
  }
}
