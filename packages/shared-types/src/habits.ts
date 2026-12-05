import {
  formatIsoDate,
  getTodayIsoDate,
  gregorianToJdn,
  jdnToGregorian,
  parseIsoDate,
} from './misri-calendar.js';

export enum HabitCategory {
  AMAL = 'AMAL',
  HEALTH = 'HEALTH',
  PERSONAL = 'PERSONAL',
}

export interface HabitItem {
  id: string;
  title: string;
  subtitle?: string;
  icon: string;
  colorHex: string;
  category: HabitCategory;
  targetCount: number; // 1 = simple To-Do checkbox; >1 = numeric stepper (e.g. 8 glasses)
  unitLabel?: string; // e.g., "glasses", "rukus", "mins"
  goalPeriod?: string; // e.g., "Daily", "40 Days", "Ramadaan"
  repeatDays: number[]; // 0 (Sun) .. 6 (Sat)
  reminderEnabled: boolean;
  reminderTime?: string; // e.g. "07:00 AM"
  isArchived: boolean;
  logsByDate: Record<string, number>; // YYYY-MM-DD -> count completed
}

export interface CreateHabitPayload {
  title: string;
  subtitle?: string;
  icon?: string;
  colorHex?: string;
  category?: HabitCategory;
  targetCount?: number;
  unitLabel?: string;
  goalPeriod?: string;
  repeatDays?: number[];
  reminderEnabled?: boolean;
  reminderTime?: string;
}

export interface LogHabitPayload {
  isoDate: string; // YYYY-MM-DD
  count: number; // >= 0
}

export interface HabitInsightsStats {
  todayCount: number;
  isCompletedToday: boolean;
  currentStreak: number;
  bestStreak: number;
  thirtyDayRatePercent: number;
  dailyAverage: string;
  totalCompletedDays: number;
}

export function computeHabitInsights(
  habit: HabitItem,
  todayIso: string = getTodayIsoDate(),
): HabitInsightsStats {
  const target = Math.max(1, habit.targetCount || 1);
  const logs = habit.logsByDate || {};
  const todayCount = logs[todayIso] || 0;
  const isCompletedToday = todayCount >= target;

  const tParts = parseIsoDate(todayIso);
  const todayJdn = gregorianToJdn(tParts.year, tParts.month, tParts.day);

  // Current streak (counts today if completed, otherwise checks starting from yesterday)
  let currentStreak = 0;
  let cursorJdn = isCompletedToday ? todayJdn : todayJdn - 1;
  while (cursorJdn >= todayJdn - 365) {
    const iso = jdnToGregorian(cursorJdn).isoDate;
    const val = logs[iso] || 0;
    if (val >= target) {
      currentStreak += 1;
      cursorJdn -= 1;
    } else {
      break;
    }
  }

  // Best streak & total over last 180 days
  let bestStreak = 0;
  let running = 0;
  let totalCompletedDays = 0;
  let last30Completed = 0;
  let last30Sum = 0;

  for (let offset = 179; offset >= 0; offset--) {
    const jdn = todayJdn - offset;
    const iso = jdnToGregorian(jdn).isoDate;
    const val = logs[iso] || 0;
    const met = val >= target;

    if (met) {
      running += 1;
      totalCompletedDays += 1;
      if (running > bestStreak) {
        bestStreak = running;
      }
    } else {
      running = 0;
    }

    if (offset < 30) {
      last30Sum += val;
      if (met) {
        last30Completed += 1;
      }
    }
  }

  if (currentStreak > bestStreak) {
    bestStreak = currentStreak;
  }

  const thirtyDayRatePercent = Math.round((last30Completed / 30) * 100);
  const avgRaw = last30Sum / 30;
  const dailyAverage =
    target === 1
      ? `${thirtyDayRatePercent}%`
      : `${avgRaw.toFixed(1)}${habit.unitLabel ? ` ${habit.unitLabel}` : ''}`;

  return {
    todayCount,
    isCompletedToday,
    currentStreak,
    bestStreak,
    thirtyDayRatePercent,
    dailyAverage,
    totalCompletedDays,
  };
}

/**
 * Generates an N-week (7 rows x numWeeks cols, Mon..Sun) heatmap matrix ending on the current week.
 */
export function buildHabitHeatmapColumns(
  habit: HabitItem,
  numWeeks = 16,
  todayIso: string = getTodayIsoDate(),
): Array<Array<{ isoDate: string; intensity: 0 | 1 | 2 | 3 | 4; isFuture: boolean }>> {
  const target = Math.max(1, habit.targetCount || 1);
  const tParts = parseIsoDate(todayIso);
  const todayJdn = gregorianToJdn(tParts.year, tParts.month, tParts.day);
  // Monday-based row index: Mon=0 .. Sun=6
  const weekdaySun0 = (todayJdn + 1) % 7;
  const mon0Index = (weekdaySun0 + 6) % 7;
  const endOfWeekSundayJdn = todayJdn + (6 - mon0Index);
  const firstMondayJdn = endOfWeekSundayJdn - numWeeks * 7 + 1;

  const columns: Array<
    Array<{ isoDate: string; intensity: 0 | 1 | 2 | 3 | 4; isFuture: boolean }>
  > = [];

  for (let w = 0; w < numWeeks; w++) {
    const col: Array<{ isoDate: string; intensity: 0 | 1 | 2 | 3 | 4; isFuture: boolean }> = [];
    for (let d = 0; d < 7; d++) {
      const jdn = firstMondayJdn + w * 7 + d;
      const g = jdnToGregorian(jdn);
      const isFuture = jdn > todayJdn;
      const count = habit.logsByDate[g.isoDate] || 0;
      const ratio = isFuture ? 0 : Math.min(1, count / target);

      let intensity: 0 | 1 | 2 | 3 | 4 = 0;
      if (ratio >= 1) intensity = 4;
      else if (ratio >= 0.66) intensity = 3;
      else if (ratio >= 0.33) intensity = 2;
      else if (ratio > 0) intensity = 1;

      col.push({
        isoDate: formatIsoDate(g.year, g.month, g.day),
        intensity,
        isFuture,
      });
    }
    columns.push(col);
  }

  return columns;
}
