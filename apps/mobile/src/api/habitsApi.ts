import {
  CreateHabitPayload,
  getTodayIsoDate,
  gregorianToJdn,
  HabitCategory,
  HabitItem,
  jdnToGregorian,
  parseIsoDate,
} from '@bohra-sphere/shared-types';
import { API_BASE_URL } from './calendarApi';

function buildSeededLogs(
  seedIndex: number,
  targetCount: number,
  completionRate: number,
  todayCount: number,
): Record<string, number> {
  const todayIso = getTodayIsoDate();
  const p = parseIsoDate(todayIso);
  const todayJdn = gregorianToJdn(p.year, p.month, p.day);
  const logs: Record<string, number> = {};

  for (let daysAgo = 110; daysAgo >= 0; daysAgo--) {
    const iso = jdnToGregorian(todayJdn - daysAgo).isoDate;
    if (daysAgo === 0) {
      if (todayCount > 0) logs[iso] = todayCount;
      continue;
    }
    const pseudo = ((daysAgo * 17 + seedIndex * 31) % 100) / 100;
    if (daysAgo <= 6 || pseudo < completionRate) {
      logs[iso] = targetCount;
    } else if (targetCount > 1 && pseudo < completionRate + 0.14) {
      logs[iso] = Math.max(1, Math.floor(targetCount * 0.6));
    }
  }
  return logs;
}

export function getInitialOfflineHabits(): HabitItem[] {
  return [
    {
      id: 'offline-habit-1',
      title: 'Read Quran',
      subtitle: 'Surah Yasin · 15 mins daily',
      icon: '📖',
      colorHex: '#10b981',
      category: HabitCategory.AMAL,
      targetCount: 1,
      unitLabel: 'session',
      goalPeriod: 'Daily',
      repeatDays: [0, 1, 2, 3, 4, 5, 6],
      reminderEnabled: true,
      reminderTime: '06:15 AM',
      isArchived: false,
      logsByDate: buildSeededLogs(0, 1, 0.86, 1),
    },
    {
      id: 'offline-habit-2',
      title: 'Pray all 5 Faraz Namaaz',
      subtitle: 'Fajr · Zohr · Asr · Maghrib · Isha',
      icon: '🕌',
      colorHex: '#f59e0b',
      category: HabitCategory.AMAL,
      targetCount: 5,
      unitLabel: 'salat',
      goalPeriod: 'Daily',
      repeatDays: [0, 1, 2, 3, 4, 5, 6],
      reminderEnabled: true,
      reminderTime: 'At Salat Times',
      isArchived: false,
      logsByDate: buildSeededLogs(1, 5, 0.82, 3),
    },
    {
      id: 'offline-habit-3',
      title: 'Drink water',
      subtitle: '8 glasses a day',
      icon: '💧',
      colorHex: '#38bdf8',
      category: HabitCategory.HEALTH,
      targetCount: 8,
      unitLabel: 'glasses',
      goalPeriod: 'Daily',
      repeatDays: [0, 1, 2, 3, 4, 5, 6],
      reminderEnabled: true,
      reminderTime: 'Every 2 hrs',
      isArchived: false,
      logsByDate: buildSeededLogs(2, 8, 0.78, 5),
    },
    {
      id: 'offline-habit-4',
      title: 'Exercise',
      subtitle: '5km outdoor walk / workout',
      icon: '🏃',
      colorHex: '#f43f5e',
      category: HabitCategory.HEALTH,
      targetCount: 1,
      unitLabel: 'workout',
      goalPeriod: 'Daily',
      repeatDays: [0, 1, 2, 3, 4, 5, 6],
      reminderEnabled: false,
      isArchived: false,
      logsByDate: buildSeededLogs(3, 1, 0.72, 0),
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

export async function fetchHabitsRequest(): Promise<{
  habits: HabitItem[];
  fromBackend: boolean;
}> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/habits`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as HabitItem[];
    if (Array.isArray(data) && data.length > 0) {
      return { habits: data, fromBackend: true };
    }
    return { habits: getInitialOfflineHabits(), fromBackend: false };
  } catch {
    return { habits: getInitialOfflineHabits(), fromBackend: false };
  }
}

export async function createHabitRequest(
  payload: CreateHabitPayload,
): Promise<HabitItem> {
  try {
    const res = await fetchWithTimeout(
      `${API_BASE_URL}/habits`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      },
      4000,
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as HabitItem;
  } catch {
    return {
      id: `local-habit-${Date.now()}`,
      title: payload.title.trim(),
      subtitle: payload.subtitle?.trim(),
      icon: payload.icon || '✅',
      colorHex: payload.colorHex || '#10b981',
      category: payload.category || HabitCategory.AMAL,
      targetCount: payload.targetCount || 1,
      unitLabel: payload.unitLabel,
      goalPeriod: payload.goalPeriod || 'Daily',
      repeatDays: payload.repeatDays || [0, 1, 2, 3, 4, 5, 6],
      reminderEnabled: payload.reminderEnabled ?? false,
      reminderTime: payload.reminderTime,
      isArchived: false,
      logsByDate: {},
    };
  }
}

export async function logHabitDateRequest(
  habitId: string,
  isoDate: string,
  count: number,
): Promise<void> {
  try {
    await fetchWithTimeout(`${API_BASE_URL}/habits/${encodeURIComponent(habitId)}/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isoDate, count }),
    });
  } catch {
    // Optimistically updated in client state already
  }
}

export async function deleteHabitRequest(habitId: string): Promise<void> {
  try {
    await fetchWithTimeout(`${API_BASE_URL}/habits/${encodeURIComponent(habitId)}`, {
      method: 'DELETE',
    });
  } catch {
    // Optimistically removed in client state already
  }
}
