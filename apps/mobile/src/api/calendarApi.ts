import { NativeModules, Platform } from 'react-native';
import {
  CalendarAnchorType,
  CalendarEventItem,
  CalendarEventTag,
  CalendarRecurrence,
  CreateCalendarEventPayload,
  gregorianToJdn,
  gregorianToMisri,
  jdnToGregorian,
  jdnToMisri,
  MISRI_MONTHS,
  parseIsoDate,
  SYSTEM_MIQAATS,
} from '@bohra-sphere/shared-types';

declare const process: { env?: Record<string, string | undefined> };

function resolveApiBaseUrl(): string {
  const configured = process.env?.EXPO_PUBLIC_API_URL;
  // Extract Metro packager LAN host so physical phones on Expo Go reach the PC's port 4000
  const scriptURL: string | undefined = NativeModules?.SourceCode?.scriptURL;
  let metroHost: string | null = null;
  if (scriptURL) {
    const match = scriptURL.match(/^https?:\/\/([^/:]+)(?::\d+)?\//);
    if (match && match[1]) {
      metroHost = match[1];
    }
  }

  if (configured && !configured.includes('localhost') && !configured.includes('127.0.0.1')) {
    return configured.replace(/\/$/, '');
  }

  if (metroHost && metroHost !== 'localhost' && metroHost !== '127.0.0.1') {
    return `http://${metroHost}:4000/api/v1`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:4000/api/v1';
  }

  return 'http://localhost:4000/api/v1';
}

export const API_BASE_URL = resolveApiBaseUrl();

const TAG_COLORS: Record<CalendarEventTag, string> = {
  [CalendarEventTag.WARAS]: '#d97706',
  [CalendarEventTag.BIRTHDAY]: '#2563eb',
  [CalendarEventTag.ANNIVERSARY]: '#7c3aed',
  [CalendarEventTag.MAJLIS]: '#2d6a4f',
  [CalendarEventTag.MIQAAT]: '#b45309',
  [CalendarEventTag.CUSTOM]: '#0f766e',
};

interface OfflineStoredEvent extends CreateCalendarEventPayload {
  id: string;
  hijriYear: number;
  hijriMonth: number;
  hijriDay: number;
  colorHex: string;
}

const offlineCustomEvents: OfflineStoredEvent[] = [];

async function fetchWithTimeout(url: string, options?: RequestInit, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function generateLocalEventsInRange(
  startIso: string,
  endIso: string,
): CalendarEventItem[] {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  const startJdn = gregorianToJdn(s.year, s.month, s.day);
  const endJdn = Math.min(startJdn + 400, gregorianToJdn(e.year, e.month, e.day));

  const results: CalendarEventItem[] = [];
  for (let jdn = startJdn; jdn <= endJdn; jdn++) {
    const greg = jdnToGregorian(jdn);
    const misri = jdnToMisri(jdn);
    const hijriFormatted = `${misri.day} ${misri.monthName} ${misri.year}H`;

    for (const mq of SYSTEM_MIQAATS) {
      if (mq.hijriMonth === misri.month && mq.hijriDay === misri.day) {
        results.push({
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

    for (const ev of offlineCustomEvents) {
      const base = parseIsoDate(ev.isoDate);
      let matched = false;
      let suffix = '';

      if (ev.recurrence === CalendarRecurrence.NONE) {
        matched = ev.isoDate === greg.isoDate;
      } else if (ev.recurrence === CalendarRecurrence.YEARLY) {
        const mMatch = ev.hijriMonth === misri.month && ev.hijriDay === misri.day;
        const gMatch = base.month === greg.month && base.day === greg.day;
        if (ev.anchor === CalendarAnchorType.MISRI && mMatch) matched = true;
        else if (ev.anchor === CalendarAnchorType.GREGORIAN && gMatch) matched = true;
        else if (ev.anchor === CalendarAnchorType.BOTH && (mMatch || gMatch)) {
          matched = true;
          if (mMatch && !gMatch) suffix = ' · Waras (Misri)';
          else if (gMatch && !mMatch) suffix = ' · Gregorian';
        }
      } else if (ev.recurrence === CalendarRecurrence.MONTHLY) {
        matched =
          ev.anchor === CalendarAnchorType.GREGORIAN
            ? base.day === greg.day
            : ev.hijriDay === misri.day;
      }

      if (matched) {
        const mShort = MISRI_MONTHS[ev.hijriMonth - 1]?.shortName ?? '';
        results.push({
          id: `${ev.id}-${greg.isoDate}`,
          title: `${ev.title}${suffix}`,
          subtitle: ev.location || `${ev.hijriDay} ${mShort}`,
          location: ev.location,
          notes: ev.notes,
          isoDate: greg.isoDate,
          hijriYear: misri.year,
          hijriMonth: misri.month,
          hijriDay: misri.day,
          hijriFormatted,
          startTime: ev.startTime,
          endTime: ev.endTime,
          isAllDay: ev.isAllDay ?? true,
          tag: ev.tag,
          anchor: ev.anchor,
          recurrence: ev.recurrence,
          isSystemMiqaat: false,
          colorHex: ev.colorHex,
        });
      }
    }
  }

  return results;
}

export async function fetchEventsForRange(
  startIso: string,
  endIso: string,
): Promise<{ events: CalendarEventItem[]; fromBackend: boolean }> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/calendar/events?start=${encodeURIComponent(startIso)}&end=${encodeURIComponent(endIso)}`,
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = (await res.json()) as CalendarEventItem[];
    return { events: data, fromBackend: true };
  } catch {
    return { events: generateLocalEventsInRange(startIso, endIso), fromBackend: false };
  }
}

export async function createEventRequest(
  payload: CreateCalendarEventPayload,
): Promise<{ item: CalendarEventItem; synced: boolean }> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/calendar/events`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      4000,
    );
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const created = (await res.json()) as CalendarEventItem;
    return { item: created, synced: true };
  } catch {
    const misri = gregorianToMisri(payload.isoDate);
    const colorHex = TAG_COLORS[payload.tag] || '#2d6a4f';
    const localId = `offline-${Date.now()}`;
    offlineCustomEvents.push({
      ...payload,
      id: localId,
      hijriYear: misri.year,
      hijriMonth: misri.month,
      hijriDay: misri.day,
      colorHex,
    });
    return {
      synced: false,
      item: {
        id: localId,
        title: payload.title,
        subtitle: payload.location || `${misri.day} ${misri.monthShortName}`,
        location: payload.location,
        notes: payload.notes,
        isoDate: payload.isoDate,
        hijriYear: misri.year,
        hijriMonth: misri.month,
        hijriDay: misri.day,
        hijriFormatted: `${misri.day} ${misri.monthName} ${misri.year}H`,
        startTime: payload.startTime,
        endTime: payload.endTime,
        isAllDay: payload.isAllDay ?? true,
        tag: payload.tag,
        anchor: payload.anchor,
        recurrence: payload.recurrence,
        isSystemMiqaat: false,
        colorHex,
      },
    };
  }
}

export async function deleteEventRequest(id: string): Promise<void> {
  const cleanId = id.replace(/-\d{4}-\d{2}-\d{2}$/, '');
  const idx = offlineCustomEvents.findIndex((e) => e.id === cleanId);
  if (idx !== -1) {
    offlineCustomEvents.splice(idx, 1);
  }
  try {
    await fetchWithTimeout(`${API_BASE_URL}/calendar/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch {
    // Offline delete already handled locally
  }
}
