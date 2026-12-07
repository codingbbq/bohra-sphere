import React from 'react';
import { QaiyaamTrailRecord } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../lib/admin-server';
import '../admin.css';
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
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-mark">BS</div>
          <div>
            <div style={{ fontWeight: 900, fontSize: '0.98rem', letterSpacing: '0.03em' }}>
              BOHRA SPHERE
            </div>
            <div style={{ fontSize: '0.73rem', color: '#a7f3d0', fontWeight: 600 }}>
              Admin Control Center
            </div>
          </div>
        </div>
        <AdminSidebarNav role={admin.role} pendingQaiyaamCount={pendingQaiyaamCount} />
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ fontSize: '0.86rem', color: '#475569', fontWeight: 600 }}>
            Privacy Guard Active: Personal Deedar Journals & Anonymous Duas are strictly isolated.
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span
              className={`admin-badge ${
                admin.role === 'SUPER_ADMIN' ? 'badge-amber' : 'badge-green'
              }`}
            >
              {admin.role}
            </span>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#0f172a' }}>
                {admin.displayName}
              </div>
              <div style={{ fontSize: '0.74rem', color: '#64748b' }}>{admin.email}</div>
            </div>
          </div>
        </header>

        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}
