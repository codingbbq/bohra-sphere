import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import {
  AdminLoginResponse,
  AdminUserProfile,
  DEFAULT_FEATURE_FLAGS,
  PublicQaiyaamOverview,
  resolveClientFeatureFlags,
  ResolvedClientFeatureFlagsResponse,
  TasbeehCatalogItem,
} from '@bohra-sphere/shared-types';
import {
  STARTER_TASBEEH_PRESETS,
  TasbeehPreset,
} from '../components/home/TasbeehCounterModal';
import { API_BASE_URL } from './calendarApi';

const ADMIN_TOKEN_SECURE_KEY = 'bs_mobile_admin_jwt';
let memoryFallbackToken: string | null = null;

export async function saveMobileAdminToken(token: string): Promise<void> {
  memoryFallbackToken = token;
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await SecureStore.setItemAsync(ADMIN_TOKEN_SECURE_KEY, token);
  } catch {
    // Simulator / unsupported environment fallback kept in memory
  }
}

export async function getMobileAdminToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return memoryFallbackToken;
  }
  try {
    const stored = await SecureStore.getItemAsync(ADMIN_TOKEN_SECURE_KEY);
    return stored ?? memoryFallbackToken;
  } catch {
    return memoryFallbackToken;
  }
}

export async function clearMobileAdminToken(): Promise<void> {
  memoryFallbackToken = null;
  if (Platform.OS !== 'web') {
    try {
      await SecureStore.deleteItemAsync(ADMIN_TOKEN_SECURE_KEY);
    } catch {
      // Ignore cleanup errors
    }
  }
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

export function getInitialOfflineFeatureFlags(
  isAdminSession = false,
): ResolvedClientFeatureFlagsResponse {
  return resolveClientFeatureFlags(DEFAULT_FEATURE_FLAGS, isAdminSession);
}

export function getInitialOfflineQaiyaam(): PublicQaiyaamOverview {
  return {
    current: {
      id: 'offline-qaiyaam-mumbai',
      currentCity: 'Mumbai',
      country: 'India',
      arrivedIsoDate: '2026-11-28',
      programSubtitle: 'Saifee Masjid Waaz Mubarak programme',
      upcomingSchedule: 'Next: Waaz Mubarak · Saifee Masjid, 6:00 PM',
      verifiedByAdmin: true,
      updatedAt: new Date().toISOString(),
    },
    trail: [
      {
        id: 'trail-1',
        city: 'Karachi',
        country: 'Pakistan',
        arrivedIsoDate: '2026-11-03',
        programSubtitle: '3 Nov – 18 Nov 2026 · Milad Mehfil',
      },
      {
        id: 'trail-2',
        city: 'Colombo',
        country: 'Sri Lanka',
        arrivedIsoDate: '2026-10-19',
        programSubtitle: '19 Oct – 1 Nov 2026 · Community visit',
      },
      {
        id: 'trail-3',
        city: 'Dar es Salaam',
        country: 'Tanzania',
        arrivedIsoDate: '2026-09-28',
        programSubtitle: '28 Sep – 17 Oct 2026 · Waaz Mubarak programme',
      },
      {
        id: 'trail-4',
        city: 'Surat',
        country: 'India',
        arrivedIsoDate: '2026-09-05',
        programSubtitle: '5 Sep – 26 Sep 2026 · Aljamea-tus-Saifiyah',
      },
    ],
  };
}

export async function adminMobileLoginRequest(
  email: string,
  password: string,
): Promise<{ admin: AdminUserProfile; token: string }> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/admin/auth/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim(), password }),
    },
    5000,
  );

  const payload = (await res.json().catch(() => ({}))) as Partial<AdminLoginResponse> & {
    message?: string | string[];
  };

  if (!res.ok || !payload.accessToken || !payload.admin) {
    const msg = Array.isArray(payload.message)
      ? payload.message.join(', ')
      : payload.message || 'Invalid admin email or password.';
    throw new Error(msg);
  }

  await saveMobileAdminToken(payload.accessToken);
  return { admin: payload.admin, token: payload.accessToken };
}

export async function restoreMobileAdminSession(): Promise<{
  admin: AdminUserProfile;
  token: string;
} | null> {
  const token = await getMobileAdminToken();
  if (!token) return null;

  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/admin/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      await clearMobileAdminToken();
      return null;
    }
    const admin = (await res.json()) as AdminUserProfile;
    return { admin, token };
  } catch {
    return null;
  }
}

export async function fetchResolvedFeatureFlagsRequest(
  adminToken?: string | null,
): Promise<ResolvedClientFeatureFlagsResponse> {
  try {
    const headers: Record<string, string> = {};
    if (adminToken) {
      headers.Authorization = `Bearer ${adminToken}`;
    }
    const res = await fetchWithTimeout(`${API_BASE_URL}/feature-flags`, { headers });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as ResolvedClientFeatureFlagsResponse;
  } catch {
    return getInitialOfflineFeatureFlags(Boolean(adminToken));
  }
}

export async function fetchPublicQaiyaamRequest(): Promise<PublicQaiyaamOverview> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/qaiyaam`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (await res.json()) as PublicQaiyaamOverview;
  } catch {
    return getInitialOfflineQaiyaam();
  }
}

function mapOccasionLabel(raw: string): TasbeehPreset['occasion'] {
  switch (raw) {
    case 'MUHARRAM':
      return 'Muharram';
    case 'RAMADAN':
      return 'Ramadan';
    case 'FRIDAY':
      return 'Friday';
    default:
      return 'Daily';
  }
}

export async function fetchTasbeehPresetsRequest(): Promise<{
  presets: TasbeehPreset[];
  featuredPreset: TasbeehPreset;
}> {
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/tasbeeh/catalog`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = (await res.json()) as TasbeehCatalogItem[];
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Empty catalog');
    }

    const mapped: Array<TasbeehPreset & { isFeatured?: boolean }> = items.map((item) => ({
      id: item.id,
      title: item.title,
      subtitle: `${item.meaning} · ${item.transliteration}`,
      arabic: item.arabicText || item.transliteration,
      goal: item.recommendedCount,
      occasion: mapOccasionLabel(item.occasion),
      isFeatured: item.isFeatured,
    }));

    const featuredPreset = mapped.find((p) => p.isFeatured) ?? mapped[0];
    return { presets: mapped, featuredPreset };
  } catch {
    return {
      presets: STARTER_TASBEEH_PRESETS,
      featuredPreset: STARTER_TASBEEH_PRESETS[0],
    };
  }
}
