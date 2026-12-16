import { RAW_MIQAAT_SOURCE, RawMiqaatEntry } from './miqaats-source.js';

export type MiqaatCategory = 'MILAD' | 'URUS' | 'EID' | 'ASHARA' | 'MIQAAT' | 'AYYAM';
export type MiqaatImportance = 'MAJOR' | 'SIGNIFICANT' | 'OBSERVANCE';

export interface SystemMiqaatDefinition {
  slug: string;
  hijriYear?: number | null;
  hijriMonth: number; // 1..12 (0 = every month)
  hijriDay: number; // 1..30
  title: string;
  subtitle?: string;
  category: MiqaatCategory;
  importance: MiqaatImportance;
  description?: string;
  recommendedAmal?: string;
  linkedTasbeehId?: string;
  linkedZiyaratSlug?: string;
}

function inferCategory(title: string): MiqaatCategory {
  const t = title.toLowerCase();
  if (t.includes('urus')) return 'URUS';
  if (t.includes('milad')) return 'MILAD';
  if (t.includes('eid')) return 'EID';
  if (t.includes('ashura') || t.includes('chelum') || t.includes('suyum')) return 'ASHARA';
  if (t.includes('ayyam')) return 'AYYAM';
  return 'MIQAAT';
}

function inferImportance(priority: 1 | 2 | 3): MiqaatImportance {
  if (priority === 1) return 'MAJOR';
  if (priority === 2) return 'SIGNIFICANT';
  return 'OBSERVANCE';
}

function buildSlug(hijriMonth: number, hijriDay: number, title: string, idx: number): string {
  const clean = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return `${hijriMonth}-${hijriDay}-${clean}-${idx}`;
}

function formatSubtitle(entry: RawMiqaatEntry): string | undefined {
  const parts: string[] = [];
  if (entry.description) {
    parts.push(entry.description);
  }
  if (entry.phase === 'night') {
    parts.push('Night (Washeq / Eve)');
  }
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

export const SYSTEM_MIQAATS: ReadonlyArray<SystemMiqaatDefinition> = RAW_MIQAAT_SOURCE.flatMap(
  (group) => {
    const hijriMonth = group.month + 1; // 0-indexed (0..11) -> 1-indexed (1..12)
    const hijriDay = group.date;

    return group.miqaats.map((entry, idx) => ({
      slug: buildSlug(hijriMonth, hijriDay, entry.title, idx + 1),
      hijriYear: null, // Repeat annually on Misri calendar
      hijriMonth,
      hijriDay,
      title: entry.title,
      subtitle: formatSubtitle(entry),
      category: inferCategory(entry.title),
      importance: inferImportance(entry.priority),
    }));
  },
);

export function getSystemMiqaatsForMisriDay(
  hijriMonth: number,
  hijriDay: number,
  includeAyyamAlBeedh = true,
): SystemMiqaatDefinition[] {
  const matches = SYSTEM_MIQAATS.filter(
    (m) => m.hijriMonth === hijriMonth && m.hijriDay === hijriDay,
  );

  if (includeAyyamAlBeedh && (hijriDay === 13 || hijriDay === 14 || hijriDay === 15)) {
    if (!(hijriMonth === 12 && hijriDay === 13) && hijriMonth !== 9) {
      matches.push({
        slug: `ayyam-beedh-${hijriMonth}-${hijriDay}`,
        hijriMonth,
        hijriDay,
        title: `Ayyam al-Beedh (${hijriDay}th)`,
        subtitle: 'Recommended white-moon fasting day',
        category: 'AYYAM',
        importance: 'OBSERVANCE',
      });
    }
  }

  return matches;
}
