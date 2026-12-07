import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { AdminLoginResponse } from '@bohra-sphere/shared-types';
import { ADMIN_COOKIE_NAME, getBackendApiBaseUrl } from '../../../../lib/admin-server';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as { email?: string; password?: string };
    const upstream = await fetch(`${getBackendApiBaseUrl()}/admin/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: body.email ?? '',
        password: body.password ?? '',
      }),
      cache: 'no-store',
    });

    const payload = (await upstream.json().catch(() => ({}))) as Partial<AdminLoginResponse> & {
      message?: string | string[];
    };

    if (!upstream.ok || !payload.accessToken || !payload.admin) {
      const msg = Array.isArray(payload.message)
        ? payload.message.join(', ')
        : payload.message || 'Invalid admin credentials.';
      return NextResponse.json({ error: msg }, { status: upstream.status || 401 });
    }

    const cookieStore = await cookies();
    cookieStore.set(ADMIN_COOKIE_NAME, payload.accessToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return NextResponse.json({ admin: payload.admin });
  } catch {
    return NextResponse.json(
      {
        error:
          'Unable to reach NestJS API server on port 4000. Ensure `pnpm --filter @bohra-sphere/api dev` is running.',
      },
      { status: 502 },
    );
  }
}
