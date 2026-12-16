import React from 'react';
import { Shield } from 'lucide-react';
import { QaiyaamTrailRecord } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../lib/admin-server';
import { AdminSidebarNav } from './AdminSidebarNav';

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}): Promise<React.JSX.Element> {
  const { admin, token } = await requireAdminSession();
  const qaiyaamRecords = await adminServerFetch<QaiyaamTrailRecord[]>(
    '/admin/qaiyaam',
    token,
    [],
  );
  const pendingQaiyaamCount = qaiyaamRecords.filter(
    (r) => r.status === 'PENDING_APPROVAL',
  ).length;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink lg:flex-row">
      <aside className="flex w-full shrink-0 flex-col border-b border-hairline bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-3 border-b border-hairline px-5 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-xs font-semibold text-white">
            BS
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-ink">Bohra Sphere</div>
            <div className="text-xs font-medium text-muted">Admin Console</div>
          </div>
        </div>
        <AdminSidebarNav role={admin.role} pendingQaiyaamCount={pendingQaiyaamCount} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-surface px-5 py-3.5 lg:px-8">
          <div className="flex items-center gap-2 text-xs font-medium text-muted">
            <Shield size={16} className="shrink-0 text-slate-500" />
            <span>
              Privacy Guard Active: Personal Deedar Journals & Anonymous Duas are strictly isolated.
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                admin.role === 'SUPER_ADMIN'
                  ? 'bg-amber-50 text-amber-800'
                  : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {admin.role}
            </span>
            <div className="text-right">
              <div className="text-sm font-medium text-ink">{admin.displayName}</div>
              <div className="text-xs text-muted">{admin.email}</div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
