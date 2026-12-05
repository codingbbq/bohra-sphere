import { Injectable, Logger } from '@nestjs/common';
import {
  CalendarAnchorType,
  CalendarEventItem,
  CalendarEventTag,
  CalendarRecurrence,
  getTodayIsoDate,
  gregorianToJdn,
  gregorianToMisri,
  jdnToGregorian,
  jdnToMisri,
  MiqaatImportance,
  MISRI_MONTHS,
  parseIsoDate,
  SYSTEM_MIQAATS,
} from '@bohra-sphere/shared-types';
import { PrismaService } from '../../prisma/prisma.service';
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

const TAG_COLORS: Record<CalendarEventTag, string> = {
  [CalendarEventTag.WARAS]: '#d97706',
  [CalendarEventTag.BIRTHDAY]: '#2563eb',
  [CalendarEventTag.ANNIVERSARY]: '#7c3aed',
  [CalendarEventTag.MAJLIS]: '#2d6a4f',
  [CalendarEventTag.MIQAAT]: '#b45309',
  [CalendarEventTag.CUSTOM]: '#0f766e',
};

@Injectable()
export class CalendarService {
  private readonly logger = new Logger(CalendarService.name);
  private fallbackEvents: StoredPersonalEvent[] = [];

  constructor(private readonly prisma: PrismaService) {}

  private async loadStoredEvents(): Promise<StoredPersonalEvent[]> {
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
      return this.fallbackEvents;
    }
  }

  private async loadMiqaats() {
    try {
      const rows = await this.prisma.client.systemMiqaat.findMany({
        where: { isActive: true },
      });
      if (rows.length > 0) {
        return rows.map((r) => ({
          slug: r.slug,
          hijriMonth: r.hijriMonth,
          hijriDay: r.hijriDay,
          title: r.title,
          subtitle: r.subtitle ?? undefined,
          importance: (r.importance as MiqaatImportance) || 'SIGNIFICANT',
        }));
      }
    } catch {
      // fallback to shared SYSTEM_MIQAATS
    }
    return SYSTEM_MIQAATS.map((m) => ({
      slug: m.slug,
      hijriMonth: m.hijriMonth,
      hijriDay: m.hijriDay,
      title: m.title,
      subtitle: m.subtitle,
      importance: m.importance,
    }));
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
      this.loadMiqaats(),
    ]);

    const items: CalendarEventItem[] = [];

    for (let jdn = startJdn; jdn <= endJdn; jdn++) {
      const greg = jdnToGregorian(jdn);
      const misri = jdnToMisri(jdn);
      const hijriFormatted = `${misri.day} ${misri.monthName} ${misri.year}H`;

      // 1. Official System Miqaats on this Misri day
      for (const mq of miqaats) {
        if (mq.hijriMonth === misri.month && mq.hijriDay === misri.day) {
          items.push({
            id: `miqaat-${mq.slug}-${misri.year}`,
            title: mq.title,
            subtitle: mq.subtitle,
            isoDate: greg.isoDate,
            hijriYear: misri.year,
            hijriMonth: misri.month,
            hijriDay: misri.day,
            hijriFormatted,
            isAllDay: true,
            tag: CalendarEventTag.MIQAAT,
            anchor: CalendarAnchorType.MISRI,
            recurrence: CalendarRecurrence.YEARLY,
            isSystemMiqaat: true,
            miqaatImportance: mq.importance,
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
  }

  async deleteEvent(rawId: string): Promise<{ deleted: boolean }> {
    // Occurrence IDs are suffixed with -YYYY-MM-DD (36-char UUID + '-' + 10-char date)
    const uuidMatch = rawId.match(
      /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i,
    );
    const id = uuidMatch ? uuidMatch[1] : rawId.replace(/-\d{4}-\d{2}-\d{2}$/, '');

    try {
      await this.prisma.client.calendarEvent.delete({ where: { id } });
      return { deleted: true };
    } catch {
      this.fallbackEvents = this.fallbackEvents.filter((e) => e.id !== id);
      return { deleted: true };
    }
  }
}
