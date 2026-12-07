export * from './misri-calendar.js';
export * from './miqaats.js';
export * from './fatemi-prayer.js';
export * from './habits.js';
export * from './ziyarat.js';
export * from './events.js';
export * from './admin.js';

import { SalatName, PrayerTimeSlot } from './fatemi-prayer.js';
import { MiqaatCategory, MiqaatImportance } from './miqaats.js';

// User & Identity
export enum UserRole {
  GUEST = 'GUEST',
  REGISTERED = 'REGISTERED',
  COMMUNITY_VERIFIED = 'COMMUNITY_VERIFIED',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export interface UserProfile {
  id: string;
  phoneNumber: string;
  displayName: string;
  avatarUrl?: string;
  role: UserRole;
  jamaat?: string;
  city?: string;
  isVerified: boolean;
  noorPoints: number;
  currentStreak: number;
  highestStreak: number;
  createdAt: string;
}

export interface FamilyProfile {
  id: string;
  userId: string;
  name: string;
  avatarUrl?: string;
  dateOfBirth?: string;
  isChild: boolean;
}

export interface DailyPrayerTimesResponse {
  date: string;
  hijriDate: {
    day: number;
    arabicDay: string;
    month: number;
    monthName: string;
    monthShortName: string;
    year: number;
    arabicYear: string;
  };
  gregorianDate: string;
  location: {
    latitude: number;
    longitude: number;
    cityName?: string;
  };
  nextSalat: {
    name: SalatName;
    label?: string;
    time: string;
    time12h?: string;
    countdownMinutes: number;
  };
  timings: PrayerTimeSlot[];
  upcomingEvents?: BohraEvent[];
}

export interface BohraEvent {
  id: string;
  title: string;
  dateHijri: string;
  dateGregorian: string;
  category: MiqaatCategory;
  importance?: MiqaatImportance;
  description?: string;
}

// Calendar Module DTOs
export enum CalendarEventTag {
  WARAS = 'WARAS',
  BIRTHDAY = 'BIRTHDAY',
  ANNIVERSARY = 'ANNIVERSARY',
  MAJLIS = 'MAJLIS',
  MIQAAT = 'MIQAAT',
  CUSTOM = 'CUSTOM',
}

export enum CalendarAnchorType {
  MISRI = 'MISRI',
  GREGORIAN = 'GREGORIAN',
  BOTH = 'BOTH',
}

export enum CalendarRecurrence {
  NONE = 'NONE',
  YEARLY = 'YEARLY',
  MONTHLY = 'MONTHLY',
}

export interface CalendarEventItem {
  id: string;
  title: string;
  subtitle?: string;
  location?: string;
  notes?: string;
  isoDate: string; // Resolved YYYY-MM-DD occurrence date
  hijriYear: number;
  hijriMonth: number;
  hijriDay: number;
  hijriFormatted: string; // e.g. "20 Jumada al-Ula 1448H"
  startTime?: string; // e.g. "10:00 AM"
  endTime?: string; // e.g. "11:30 AM"
  isAllDay: boolean;
  tag: CalendarEventTag;
  anchor: CalendarAnchorType;
  recurrence: CalendarRecurrence;
  isSystemMiqaat: boolean;
  miqaatSlug?: string;
  miqaatCategory?: MiqaatCategory;
  miqaatImportance?: MiqaatImportance;
  description?: string;
  recommendedAmal?: string;
  linkedTasbeehId?: string;
  linkedZiyaratSlug?: string;
  colorHex: string;
}

export interface CreateCalendarEventPayload {
  userId?: string;
  title: string;
  location?: string;
  notes?: string;
  isoDate: string; // YYYY-MM-DD selected date
  startTime?: string;
  endTime?: string;
  isAllDay?: boolean;
  tag: CalendarEventTag;
  anchor: CalendarAnchorType;
  recurrence: CalendarRecurrence;
}

// Tasbeeh
export enum TasbeehOccasion {
  DAILY = 'DAILY',
  MUHARRAM = 'MUHARRAM',
  RAMADAN = 'RAMADAN',
  FRIDAY = 'FRIDAY',
  GENERAL = 'GENERAL',
}

export interface TasbeehCatalogItem {
  id: string;
  title: string;
  transliteration: string;
  arabicText?: string;
  meaning: string;
  recommendedCount: number;
  occasion: TasbeehOccasion;
  estimatedSeconds: number;
  isFeatured?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

export interface TasbeehCompletionPayload {
  tasbeehId: string;
  count: number;
  durationSeconds: number;
  dedicatedToMarhumId?: string;
}

export interface TasbeehHeatmapPoint {
  date: string; // YYYY-MM-DD
  count: number;
  intensity: 0 | 1 | 2 | 3 | 4;
}

// Gamification & Noor Points
export interface NoorPointsTransaction {
  id: string;
  userId: string;
  amount: number;
  reason: string;
  timestamp: string;
}

export interface GamificationStatus {
  totalPoints: number;
  currentLevel: number;
  levelName: string;
  nextLevelPoints: number;
  currentStreakDays: number;
  freezeCount: number;
}

// Deedar Log
export interface DeedarEntry {
  id: string;
  userId: string;
  date: string;
  location: string;
  occasion?: string;
  notes?: string;
  audioRecordingUrl?: string;
  photoUrl?: string;
  createdAt: string;
}

// Qaiyaam Sharif
export interface QaiyaamStatus {
  currentCity: string;
  country: string;
  arrivedDate: string;
  verifiedByAdmin: boolean;
  upcomingSchedule?: string;
  noorTrail: Array<{
    city: string;
    date: string;
  }>;
}
