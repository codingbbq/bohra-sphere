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

// Prayer & Calendar
export enum SalatName {
  FAJR = 'FAJR',
  SUNRISE = 'SUNRISE',
  ZOHR = 'ZOHR',
  ASR = 'ASR',
  MAGHRIB = 'MAGHRIB',
  ISHA = 'ISHA',
  NISF_AL_LAYL = 'NISF_AL_LAYL',
}

export interface PrayerTimeSlot {
  name: SalatName;
  time: string; // ISO or 24h string
  isCompleted?: boolean;
}

export interface DailyPrayerTimesResponse {
  date: string;
  hijriDate: {
    day: number;
    month: number;
    monthName: string;
    year: number;
  };
  gregorianDate: string;
  location: {
    latitude: number;
    longitude: number;
    cityName?: string;
  };
  nextSalat: {
    name: SalatName;
    time: string;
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
  category: 'URUS' | 'MILAD' | 'EID' | 'ASHARA' | 'MIQAAT';
  description?: string;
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
