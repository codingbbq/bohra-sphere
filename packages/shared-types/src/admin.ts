import { MiqaatCategory, MiqaatImportance } from './miqaats.js';
import { ZiyaratRegion, ZiyaratSite } from './ziyarat.js';

export type AdminRole = 'ADMIN' | 'SUPER_ADMIN';

export type ExperienceZone = 'SACRED' | 'GAME' | 'NEUTRAL';

export type FeatureFlagState = 'ENABLED' | 'ADMIN_PREVIEW' | 'DISABLED';

export type FeatureModuleKey =
  | 'qaiyaam_sharif'
  | 'prayer_times'
  | 'calendar'
  | 'tasbeeh'
  | 'habits'
  | 'ziyarat'
  | 'events_invites'
  | 'dua_adrift'
  | 'quiz'
  | 'deedar_journal';

export interface AdminUserProfile {
  id: string;
  email: string;
  displayName: string;
  role: AdminRole;
  isActive: boolean;
  lastLoginAt?: string | null;
  createdAt: string;
}

export interface AdminLoginPayload {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  accessToken: string;
  admin: AdminUserProfile;
}

export interface CreateAdminAccountPayload {
  email: string;
  password: string;
  displayName: string;
  role: AdminRole;
}

export interface UpdateAdminAccountPayload {
  displayName?: string;
  role?: AdminRole;
  isActive?: boolean;
  password?: string;
}

export interface FeatureFlagItem {
  id: string;
  key: FeatureModuleKey;
  label: string;
  description: string;
  zone: ExperienceZone;
  state: FeatureFlagState;
  showOnHome: boolean;
  hasBottomTab: boolean;
  maintenanceMessage?: string | null;
  sortOrder: number;
  updatedAt: string;
}

export interface UpdateFeatureFlagPayload {
  state?: FeatureFlagState;
  showOnHome?: boolean;
  maintenanceMessage?: string | null;
}

export interface ClientResolvedModuleFlag {
  key: FeatureModuleKey;
  label: string;
  visible: boolean;
  showTab: boolean;
  showOnHome: boolean;
  isPreview: boolean;
  maintenanceMessage?: string | null;
}

export interface ResolvedClientFeatureFlagsResponse {
  isAdminSession: boolean;
  evaluatedAt: string;
  modules: Record<FeatureModuleKey, ClientResolvedModuleFlag>;
}

export const DEFAULT_FEATURE_FLAGS: ReadonlyArray<Omit<FeatureFlagItem, 'id' | 'updatedAt'>> = [
  {
    key: 'qaiyaam_sharif',
    label: 'Qaiyaam Sharif & Noor Trail',
    description: 'Live location card of Aqa Moula TUS and chronological 30-stop Noor Trail modal.',
    zone: 'SACRED',
    state: 'ENABLED',
    showOnHome: true,
    hasBottomTab: false,
    maintenanceMessage: null,
    sortOrder: 1,
  },
  {
    key: 'prayer_times',
    label: 'Fatemi Namaaz Countdown Banner',
    description: 'Home screen live prayer countdown banner with sunrise-to-night timing slots.',
    zone: 'SACRED',
    state: 'ENABLED',
    showOnHome: true,
    hasBottomTab: false,
    maintenanceMessage: null,
    sortOrder: 2,
  },
  {
    key: 'calendar',
    label: 'Fatemi Misri & Gregorian Calendar',
    description: 'Dual Hijri-Gregorian calendar tab, Miqaats, Waras reminders, and daily Salat log.',
    zone: 'SACRED',
    state: 'ENABLED',
    showOnHome: true,
    hasBottomTab: true,
    maintenanceMessage: null,
    sortOrder: 3,
  },
  {
    key: 'tasbeeh',
    label: 'Tasbeeh Counter & Amal Library',
    description: 'Tactile dhikr counter, occasion presets, streak tracking, and Home progress widget.',
    zone: 'SACRED',
    state: 'ENABLED',
    showOnHome: true,
    hasBottomTab: true,
    maintenanceMessage: null,
    sortOrder: 4,
  },
  {
    key: 'habits',
    label: 'Daily Habits & Streaks Tracker',
    description: 'Spiritual & personal habit tracker tab, 6-month heatmaps, and Home checklist card.',
    zone: 'GAME',
    state: 'ENABLED',
    showOnHome: true,
    hasBottomTab: true,
    maintenanceMessage: null,
    sortOrder: 5,
  },
  {
    key: 'ziyarat',
    label: 'Ziyarat Map & Safar Passport',
    description: 'Interactive global Mazar map, Urus countdowns, and collectible Safar Passport stamps.',
    zone: 'GAME',
    state: 'ENABLED',
    showOnHome: true,
    hasBottomTab: true,
    maintenanceMessage: null,
    sortOrder: 6,
  },
  {
    key: 'events_invites',
    label: 'Community Events & RSVP Invites',
    description: 'Host Darees, Majlis, or Weddings with SMS/WhatsApp guest invites and live RSVP links.',
    zone: 'NEUTRAL',
    state: 'ENABLED',
    showOnHome: true,
    hasBottomTab: false,
    maintenanceMessage: null,
    sortOrder: 7,
  },
  {
    key: 'dua_adrift',
    label: 'Dua Dariya (Message in a Bottle)',
    description: 'Anonymous global duas drifting across regions with strict privacy safeguards.',
    zone: 'GAME',
    state: 'ADMIN_PREVIEW',
    showOnHome: true,
    hasBottomTab: false,
    maintenanceMessage: null,
    sortOrder: 8,
  },
  {
    key: 'deedar_journal',
    label: 'Moula Deedar Private Journal',
    description: 'Private personal timeline of blessed Deedar memories, reflections, and anniversaries.',
    zone: 'SACRED',
    state: 'ADMIN_PREVIEW',
    showOnHome: true,
    hasBottomTab: false,
    maintenanceMessage: null,
    sortOrder: 9,
  },
  {
    key: 'quiz',
    label: 'Daily Deeni & Duniya Quiz',
    description: '5-question daily community quiz with speed scoring, Kids Mode, and Jamaat leagues.',
    zone: 'GAME',
    state: 'DISABLED',
    showOnHome: false,
    hasBottomTab: false,
    maintenanceMessage: null,
    sortOrder: 10,
  },
];

export function resolveClientFeatureFlags(
  items: ReadonlyArray<Pick<FeatureFlagItem, 'key' | 'label' | 'state' | 'showOnHome' | 'hasBottomTab' | 'maintenanceMessage'>>,
  isAdminSession: boolean,
): ResolvedClientFeatureFlagsResponse {
  const byKey = new Map(items.map((item) => [item.key, item]));
  const modules = {} as Record<FeatureModuleKey, ClientResolvedModuleFlag>;

  for (const def of DEFAULT_FEATURE_FLAGS) {
    const current = byKey.get(def.key) ?? def;
    const visible =
      current.state === 'ENABLED' || (current.state === 'ADMIN_PREVIEW' && isAdminSession);
    const isPreview = current.state === 'ADMIN_PREVIEW' && isAdminSession;

    modules[def.key] = {
      key: def.key,
      label: current.label,
      visible,
      showTab: visible && current.hasBottomTab,
      showOnHome: visible && current.showOnHome,
      isPreview,
      maintenanceMessage: current.maintenanceMessage ?? null,
    };
  }

  return {
    isAdminSession,
    evaluatedAt: new Date().toISOString(),
    modules,
  };
}

// ── Admin Calendar / Miqaat Management ─────────────────────────────
export interface PublicMiqaatDetail {
  slug: string;
  hijriYear?: number | null;
  hijriMonth: number;
  hijriDay: number;
  overrideGregorianIso?: string | null;
  title: string;
  subtitle?: string;
  category: MiqaatCategory;
  importance: MiqaatImportance;
  description?: string;
  recommendedAmal?: string;
  linkedTasbeehId?: string;
  linkedZiyaratSlug?: string;
}

export interface AdminMiqaatItem extends PublicMiqaatDetail {
  id: string;
  isActive: boolean;
  adminPrepNotes?: string | null;
  sourceZiyaratSlug?: string | null;
  nextOccurrenceIso: string;
  nextOccurrenceHijriFormatted: string;
  daysUntilNext: number;
  updatedAt: string;
}

export interface UpsertAdminMiqaatPayload {
  slug?: string;
  title: string;
  subtitle?: string;
  hijriYear?: number | null;
  hijriMonth: number;
  hijriDay: number;
  overrideGregorianIso?: string | null;
  category: MiqaatCategory;
  importance: MiqaatImportance;
  isActive?: boolean;
  description?: string;
  recommendedAmal?: string;
  linkedTasbeehId?: string;
  linkedZiyaratSlug?: string;
  adminPrepNotes?: string;
}

// ── Admin Ziyarat CRUD ─────────────────────────────────────────────
export interface AdminZiyaratSiteItem extends ZiyaratSite {
  isActive: boolean;
  geofenceRadiusMeters: number;
  syncUrusToCalendar: boolean;
  sortOrder: number;
  visitCount: number;
  updatedAt: string;
}

export interface UpsertAdminZiyaratSitePayload {
  slug?: string;
  name: string;
  subtitle: string;
  personalities: string[];
  region: Exclude<ZiyaratRegion, 'ALL'>;
  city: string;
  stateOrProvince: string;
  country: string;
  latitude: number;
  longitude: number;
  geofenceRadiusMeters?: number;
  urusHijriMonth: number;
  urusHijriDay: number;
  urusTitle: string;
  syncUrusToCalendar?: boolean;
  heroImages: string[];
  accentColor?: string;
  architecturalNote: string;
  history: string;
  didYouKnow?: string[];
  amenities?: string[];
  visitingHours: string;
  noorPointsReward?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

// ── Qaiyaam Sharif & Noor Trail ────────────────────────────────────
export type QaiyaamApprovalStatus = 'PUBLISHED' | 'PENDING_APPROVAL' | 'REJECTED';

export interface QaiyaamTrailRecord {
  id: string;
  currentCity: string;
  country: string;
  arrivedIsoDate: string;
  programSubtitle?: string | null;
  upcomingSchedule?: string | null;
  isCurrent: boolean;
  status: QaiyaamApprovalStatus;
  verifiedByAdmin: boolean;
  submittedByAdminId?: string | null;
  submittedByEmail?: string | null;
  approvedByAdminId?: string | null;
  approvedByEmail?: string | null;
  updatedAt: string;
}

export interface PublicQaiyaamOverview {
  current: {
    id: string;
    currentCity: string;
    country: string;
    arrivedIsoDate: string;
    programSubtitle?: string | null;
    upcomingSchedule?: string | null;
    verifiedByAdmin: boolean;
    updatedAt: string;
  };
  trail: Array<{
    id: string;
    city: string;
    country: string;
    arrivedIsoDate: string;
    programSubtitle?: string | null;
  }>;
}

export interface CreateQaiyaamUpdatePayload {
  currentCity: string;
  country: string;
  arrivedIsoDate: string;
  programSubtitle?: string;
  upcomingSchedule?: string;
  makeCurrent?: boolean;
}

export interface UpdateQaiyaamRecordPayload {
  currentCity?: string;
  country?: string;
  arrivedIsoDate?: string;
  programSubtitle?: string | null;
  upcomingSchedule?: string | null;
}

// ── Admin Tasbeeh CRUD ─────────────────────────────────────────────
export interface AdminTasbeehItem {
  id: string;
  title: string;
  transliteration: string;
  arabicText?: string | null;
  meaning: string;
  recommendedCount: number;
  occasion: 'DAILY' | 'MUHARRAM' | 'RAMADAN' | 'FRIDAY' | 'GENERAL';
  estimatedSeconds: number;
  isFeatured: boolean;
  isActive: boolean;
  sortOrder: number;
  updatedAt: string;
}

export interface UpsertAdminTasbeehPayload {
  title: string;
  transliteration: string;
  arabicText?: string;
  meaning: string;
  recommendedCount: number;
  occasion: 'DAILY' | 'MUHARRAM' | 'RAMADAN' | 'FRIDAY' | 'GENERAL';
  estimatedSeconds?: number;
  isFeatured?: boolean;
  isActive?: boolean;
  sortOrder?: number;
}

// ── Immutable Admin Audit Log ──────────────────────────────────────
export type AuditEntityType =
  | 'ADMIN_AUTH'
  | 'ADMIN_ACCOUNT'
  | 'FEATURE_FLAG'
  | 'MIQAAT'
  | 'ZIYARAT_SITE'
  | 'QAIYAAM'
  | 'TASBEEH';

export interface AdminAuditLogItem {
  id: string;
  adminId?: string | null;
  adminEmail: string;
  adminRole: AdminRole;
  action: string;
  entityType: AuditEntityType;
  entityId?: string | null;
  summary: string;
  beforeSnapshot?: Record<string, unknown> | null;
  afterSnapshot?: Record<string, unknown> | null;
  createdAt: string;
}
