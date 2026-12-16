'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  Calendar,
  Compass,
  FileText,
  LogOut,
  MapPin,
  Moon,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { AdminRole } from '@bohra-sphere/shared-types';
import { cn } from '../../../lib/cn';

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

  const navLinkClass = (href: string) =>
    cn(
      'flex min-h-touch items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
      isActive(href)
        ? 'bg-brand text-white'
        : 'text-ink hover:bg-canvas',
    );

  const iconClass = (href: string) =>
    cn('shrink-0', isActive(href) ? 'text-white' : 'text-slate-500');

  return (
    <nav aria-label="Admin Portal Navigation" className="flex flex-1 flex-col gap-1 p-3">
      <div className="px-3 pb-1 pt-2 text-xs font-medium uppercase tracking-wider text-muted">
        Control Plane
      </div>
      <Link href="/admin" className={navLinkClass('/admin')}>
        <Activity size={20} className={iconClass('/admin')} />
        <span>Overview Pulse</span>
      </Link>
      <Link href="/admin/feature-flags" className={navLinkClass('/admin/feature-flags')}>
        <SlidersHorizontal size={20} className={iconClass('/admin/feature-flags')} />
        <span>Feature Flags</span>
      </Link>

      <div className="px-3 pb-1 pt-4 text-xs font-medium uppercase tracking-wider text-muted">
        Sacred & Master Content
      </div>
      <Link href="/admin/calendar" className={navLinkClass('/admin/calendar')}>
        <Calendar size={20} className={iconClass('/admin/calendar')} />
        <span>Fatemi Calendar</span>
      </Link>
      <Link href="/admin/ziyarat" className={navLinkClass('/admin/ziyarat')}>
        <MapPin size={20} className={iconClass('/admin/ziyarat')} />
        <span>Ziyarat Directory</span>
      </Link>
      <Link href="/admin/qaiyaam" className={navLinkClass('/admin/qaiyaam')}>
        <Moon size={20} className={iconClass('/admin/qaiyaam')} />
        <span className="flex-1">Qaiyaam Sharif</span>
        {pendingQaiyaamCount > 0 && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium tabular-nums text-amber-800">
            {pendingQaiyaamCount}
          </span>
        )}
      </Link>
      <Link href="/admin/tasbeeh" className={navLinkClass('/admin/tasbeeh')}>
        <Compass size={20} className={iconClass('/admin/tasbeeh')} />
        <span>Tasbeeh Catalog</span>
      </Link>

      <div className="px-3 pb-1 pt-4 text-xs font-medium uppercase tracking-wider text-muted">
        Governance
      </div>
      {role === 'SUPER_ADMIN' && (
        <Link href="/admin/team" className={navLinkClass('/admin/team')}>
          <Users size={20} className={iconClass('/admin/team')} />
          <span>Admin Accounts</span>
        </Link>
      )}
      <Link href="/admin/audit-logs" className={navLinkClass('/admin/audit-logs')}>
        <FileText size={20} className={iconClass('/admin/audit-logs')} />
        <span>Audit Trail</span>
      </Link>

      <div className="mt-auto border-t border-hairline pt-3">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="flex min-h-touch w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-canvas hover:text-ink disabled:opacity-50"
        >
          <LogOut size={20} className="shrink-0 text-slate-500" />
          <span>{signingOut ? 'Signing out...' : 'Sign Out'}</span>
        </button>
      </div>
    </nav>
  );
}
