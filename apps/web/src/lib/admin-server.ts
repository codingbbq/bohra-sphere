import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { AdminRole, AdminUserProfile } from '@bohra-sphere/shared-types';

export const ADMIN_COOKIE_NAME = 'bs_admin_token';

export function getBackendApiBaseUrl(): string {
  const raw =
    process.env.INTERNAL_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:4000/api/v1';
  return raw.replace(/\/+$/, '');
}

export async function getAdminTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(ADMIN_COOKIE_NAME)?.value ?? null;
}

export async function requireAdminSession(
  requiredRole?: AdminRole,
): Promise<{ admin: AdminUserProfile; token: string }> {
  const token = await getAdminTokenFromCookies();
  if (!token) {
    redirect('/admin/login');
  }

  let res: Response;
  try {
    res = await fetch(`${getBackendApiBaseUrl()}/admin/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });
  } catch {
    redirect('/admin/login?error=api_unreachable');
  }

  if (!res.ok) {
    redirect('/admin/login?error=session_expired');
  }

  const admin = (await res.json()) as AdminUserProfile;
  if (requiredRole && admin.role !== requiredRole) {
    redirect('/admin?denied=role');
  }

  return { admin, token };
}

export async function adminServerFetch<T>(
  path: string,
  token: string,
  fallback: T,
): Promise<T> {
  try {
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    const res = await fetch(`${getBackendApiBaseUrl()}${cleanPath}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: 'no-store',
    });
    if (!res.ok) {
      return fallback;
    }
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}
