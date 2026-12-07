import {
  CreateZiyaratVisitPayload,
  gregorianToMisri,
  WORLDWIDE_ZIYARATS,
  ZiyaratSite,
  ZiyaratVisitLog,
} from '@bohra-sphere/shared-types';
import { API_BASE_URL } from './calendarApi';

export function getInitialOfflineZiyaratVisits(): ZiyaratVisitLog[] {
  return [
    {
      id: 'offline-visit-1',
      siteId: 'ziyarat-raudat-tahera',
      siteSlug: 'raudat-tahera-mumbai',
      visitedIsoDate: '2026-11-18',
      hijriFormatted: '9 Jumada al-Ukhra 1448H',
      notes:
        'Blessed Maghrib & Isha Namaaz at Saifee Masjid followed by Raudat Tahera Ziyarat.',
      accompaniedBy: 'With Family',
      noorPointsEarned: 50,
    },
    {
      id: 'offline-visit-2',
      siteId: 'ziyarat-mazar-e-qutbi',
      siteSlug: 'mazar-e-qutbi-ahmedabad',
      visitedIsoDate: '2026-09-14',
      hijriFormatted: '3 Rabi al-Akhar 1448H',
      notes: 'Peaceful morning Ziyarat of Syedna Qutubkhan Qutbuddin Shaheed RA.',
      accompaniedBy: 'Safar Group',
      noorPointsEarned: 50,
    },
    {
      id: 'offline-visit-3',
      siteId: 'ziyarat-mazar-e-hakimi',
      siteSlug: 'mazar-e-hakimi-burhanpur',
      visitedIsoDate: '2026-05-20',
      hijriFormatted: '4 Zilhajj 1447H',
      notes: '3-day peaceful family stay at Dargah-e-Hakimi.',
      accompaniedBy: 'Parents & Family',
      noorPointsEarned: 50,
    },
  ];
}

async function fetchWithTimeout(url: string, options?: RequestInit, timeoutMs = 3500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchZiyaratSitesRequest(): Promise<{
  sites: ZiyaratSite[];
  fromBackend: boolean;
}> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/ziyarat/sites`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as ZiyaratSite[];
    if (Array.isArray(data)) {
      return { sites: data, fromBackend: true };
    }
    return { sites: [...WORLDWIDE_ZIYARATS], fromBackend: false };
  } catch {
    return { sites: [...WORLDWIDE_ZIYARATS], fromBackend: false };
  }
}

export async function fetchZiyaratVisitsRequest(): Promise<{
  visits: ZiyaratVisitLog[];
  fromBackend: boolean;
}> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/ziyarat/passport`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { visits?: ZiyaratVisitLog[] };
    if (Array.isArray(data.visits) && data.visits.length > 0) {
      return { visits: data.visits, fromBackend: true };
    }
    return { visits: getInitialOfflineZiyaratVisits(), fromBackend: false };
  } catch {
    return { visits: getInitialOfflineZiyaratVisits(), fromBackend: false };
  }
}

export async function createZiyaratVisitRequest(
  payload: CreateZiyaratVisitPayload,
): Promise<ZiyaratVisitLog> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/ziyarat/visits`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      4000,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as ZiyaratVisitLog;
  } catch {
    const misri = gregorianToMisri(payload.visitedIsoDate);
    const site = WORLDWIDE_ZIYARATS.find((s) => s.id === payload.siteId);
    return {
      id: `local-visit-${Date.now()}`,
      siteId: payload.siteId,
      siteSlug: payload.siteSlug,
      visitedIsoDate: payload.visitedIsoDate,
      hijriFormatted: `${misri.day} ${misri.monthName} ${misri.year}H`,
      notes: payload.notes,
      accompaniedBy: payload.accompaniedBy,
      noorPointsEarned: site?.noorPointsReward ?? 50,
    };
  }
}

export async function deleteZiyaratVisitRequest(visitId: string): Promise<void> {
  try {
    await fetchWithTimeout(
      `${API_BASE_URL}/ziyarat/visits/${encodeURIComponent(visitId)}`,
      { method: 'DELETE' },
    );
  } catch {
    // Already removed optimistically
  }
}
