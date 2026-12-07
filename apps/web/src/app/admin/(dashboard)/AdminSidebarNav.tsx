'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AdminRole } from '@bohra-sphere/shared-types';

interface Props {
  role: AdminRole;
  pendingQaiyaamCount: number;
}

export function AdminSidebarNav({ role, pendingQaiyaamCount }: Props): React.JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    return pathname.startsWith(href);
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    await fetch('/api/admin/logout', { method: 'POST' });
    router.push('/admin/login');
    router.refresh();
  };

  return (
    <nav aria-label="Admin Portal Navigation" className="admin-nav-list">
      <div className="admin-nav-section-label">Control Plane</div>
      <Link
        href="/admin"
        className={`admin-nav-link ${isActive('/admin') ? 'admin-nav-link-active' : ''}`}
      >
        <span>📊</span>
        <span>Overview Pulse</span>
      </Link>
      <Link
        href="/admin/feature-flags"
        className={`admin-nav-link ${isActive('/admin/feature-flags') ? 'admin-nav-link-active' : ''}`}
      >
        <span>🎛️</span>
        <span>Feature Flags</span>
      </Link>

      <div className="admin-nav-section-label">Sacred & Master Content</div>
      <Link
        href="/admin/calendar"
        className={`admin-nav-link ${isActive('/admin/calendar') ? 'admin-nav-link-active' : ''}`}
      >
        <span>🗓️</span>
        <span>Fatemi Calendar & Miqaats</span>
      </Link>
      <Link
        href="/admin/ziyarat"
        className={`admin-nav-link ${isActive('/admin/ziyarat') ? 'admin-nav-link-active' : ''}`}
      >
        <span>🕌</span>
        <span>Ziyarat Directory CRUD</span>
      </Link>
      <Link
        href="/admin/qaiyaam"
        className={`admin-nav-link ${isActive('/admin/qaiyaam') ? 'admin-nav-link-active' : ''}`}
      >
        <span>🌙</span>
        <span style={{ flex: 1 }}>Qaiyaam Sharif</span>
        {pendingQaiyaamCount > 0 && (
          <span
            style={{
              backgroundColor: '#f59e0b',
              color: '#0f172a',
              borderRadius: '999px',
              padding: '0.1rem 0.45rem',
              fontSize: '0.72rem',
              fontWeight: 900,
            }}
          >
            {pendingQaiyaamCount}
          </span>
        )}
      </Link>
      <Link
        href="/admin/tasbeeh"
        className={`admin-nav-link ${isActive('/admin/tasbeeh') ? 'admin-nav-link-active' : ''}`}
      >
        <span>📿</span>
        <span>Tasbeeh & Amal Catalog</span>
      </Link>

      <div className="admin-nav-section-label">Governance</div>
      {role === 'SUPER_ADMIN' && (
        <Link
          href="/admin/team"
          className={`admin-nav-link ${isActive('/admin/team') ? 'admin-nav-link-active' : ''}`}
        >
          <span>🛡️</span>
          <span>Admin Accounts</span>
        </Link>
      )}
      <Link
        href="/admin/audit-logs"
        className={`admin-nav-link ${isActive('/admin/audit-logs') ? 'admin-nav-link-active' : ''}`}
      >
        <span>📜</span>
        <span>Audit Trail</span>
      </Link>

      <div style={{ marginTop: 'auto', paddingTop: '1.25rem' }}>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="admin-btn"
          style={{
            width: '100%',
            backgroundColor: 'rgba(255, 255, 255, 0.1)',
            color: '#ffffff',
            justifyContent: 'flex-start',
            padding: '0.65rem 0.85rem',
          }}
        >
          <span>🚪</span>
          <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </div>
    </nav>
  );
}
