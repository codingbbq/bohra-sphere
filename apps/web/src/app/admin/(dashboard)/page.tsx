import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  FileText,
  MapPin,
  Moon,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AdminAuditLogItem,
  AdminMiqaatItem,
  AdminTasbeehItem,
  AdminZiyaratSiteItem,
  FeatureFlagItem,
  getTodayIsoDate,
  gregorianToMisri,
  QaiyaamTrailRecord,
} from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../lib/admin-server';

export default async function AdminOverviewPage(): Promise<React.JSX.Element> {
  const { admin, token } = await requireAdminSession();

  const [flags, miqaats, ziyaratSites, qaiyaamRecords, tasbeehs, auditLogs] =
    await Promise.all([
      adminServerFetch<FeatureFlagItem[]>('/admin/feature-flags', token, []),
      adminServerFetch<AdminMiqaatItem[]>('/admin/miqaats', token, []),
      adminServerFetch<AdminZiyaratSiteItem[]>('/admin/ziyarat-sites', token, []),
      adminServerFetch<QaiyaamTrailRecord[]>('/admin/qaiyaam', token, []),
      adminServerFetch<AdminTasbeehItem[]>('/admin/tasbeeh', token, []),
      adminServerFetch<AdminAuditLogItem[]>('/admin/audit-logs?limit=8', token, []),
    ]);

  const todayIso = getTodayIsoDate();
  const todayMisri = gregorianToMisri(todayIso);

  const enabledFlags = flags.filter((f) => f.state === 'ENABLED').length;
  const previewFlags = flags.filter((f) => f.state === 'ADMIN_PREVIEW').length;
  const disabledFlags = flags.filter((f) => f.state === 'DISABLED').length;

  const upcoming30Days = miqaats.filter(
    (m) => m.daysUntilNext >= 0 && m.daysUntilNext <= 30,
  );
  const activeZiyaratCount = ziyaratSites.filter((s) => s.isActive).length;
  const currentQaiyaam = qaiyaamRecords.find((q) => q.isCurrent && q.status === 'PUBLISHED');
  const pendingQaiyaam = qaiyaamRecords.filter((q) => q.status === 'PENDING_APPROVAL');
  const featuredTasbeeh = tasbeehs.find((t) => t.isFeatured && t.isActive);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">
            Assalam Walekum, {admin.displayName}
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-muted tabular-nums">
            Today is {todayMisri.day} {todayMisri.monthName} {todayMisri.year}H ({todayIso})
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/feature-flags"
            className="inline-flex min-h-touch items-center gap-2 rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink transition-colors hover:bg-canvas"
          >
            <SlidersHorizontal size={18} className="text-slate-500" />
            <span>Toggle UI Modules</span>
          </Link>
          <Link
            href="/admin/calendar"
            className="inline-flex min-h-touch items-center gap-2 rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
          >
            <Calendar size={18} className="text-white" />
            <span>Manage Miqaats</span>
          </Link>
        </div>
      </div>

      {pendingQaiyaam.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-700" />
            <div>
              <div className="text-sm font-semibold text-amber-900 tabular-nums">
                {pendingQaiyaam.length} Qaiyaam Sharif Update Awaiting Verification
              </div>
              <div className="mt-0.5 text-sm text-amber-800">
                Submitted for {pendingQaiyaam[0].currentCity}, {pendingQaiyaam[0].country} by{' '}
                {pendingQaiyaam[0].submittedByEmail || 'Admin'}.
              </div>
            </div>
          </div>
          <Link
            href="/admin/qaiyaam"
            className="inline-flex min-h-touch items-center gap-1.5 rounded-lg border border-amber-300 bg-surface px-3.5 py-2 text-sm font-medium text-amber-900 hover:bg-amber-100"
          >
            <span>Review Queue</span>
            <ArrowRight size={16} />
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Operational Summary">
        <div className="rounded-xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              UI Feature Modules
            </span>
            <SlidersHorizontal size={20} className="text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {enabledFlags} Live
          </div>
          <div className="mt-1 text-sm text-muted tabular-nums">
            {previewFlags} Preview · {disabledFlags} Hidden
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Next 30 Days Miqaats
            </span>
            <Calendar size={20} className="text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {upcoming30Days.length} Days
          </div>
          <div className="mt-1 text-sm text-muted tabular-nums">
            {miqaats.filter((m) => m.isActive).length} visible ·{' '}
            {miqaats.filter((m) => !m.isActive).length} hidden
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Ziyarat Directory
            </span>
            <MapPin size={20} className="text-slate-500" />
          </div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-ink tabular-nums">
            {activeZiyaratCount} Mazars
          </div>
          <div className="mt-1 text-sm text-muted tabular-nums">
            {ziyaratSites.reduce((s, x) => s + x.visitCount, 0)} Safar Passport check-ins
          </div>
        </div>

        <div className="rounded-xl border border-hairline bg-surface p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-muted">
              Qaiyaam Sharif
            </span>
            <Moon size={20} className="text-slate-500" />
          </div>
          <div className="mt-2 truncate text-xl font-semibold tracking-tight text-ink">
            {currentQaiyaam
              ? `${currentQaiyaam.currentCity}, ${currentQaiyaam.country}`
              : 'Not Configured'}
          </div>
          <div className="mt-1 truncate text-sm text-muted">
            Featured: {featuredTasbeeh?.title || 'Default'}
          </div>
        </div>
      </section>

      {/* Two-Column Overview */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Approaching Calendar Days */}
        <section className="rounded-xl border border-hairline bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                Approaching Calendar Days
              </h2>
              <p className="text-sm text-muted">Next 30 days · Public & prep status</p>
            </div>
            <Link
              href="/admin/calendar"
              className="inline-flex min-h-touch items-center gap-1 text-sm font-medium text-ink hover:underline"
            >
              <span>Open Calendar</span>
              <ArrowRight size={16} className="text-slate-500" />
            </Link>
          </div>

          {upcoming30Days.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No Miqaats scheduled within the next 30 days.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {upcoming30Days.slice(0, 7).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-hairline bg-surface p-3.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-base font-medium text-ink">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-sm text-muted tabular-nums">
                      {item.nextOccurrenceHijriFormatted} · {item.nextOccurrenceIso}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums ${
                      !item.isActive
                        ? 'bg-slate-100 text-slate-700'
                        : item.daysUntilNext === 0
                          ? 'bg-emerald-50 text-emerald-800'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {!item.isActive
                      ? 'Hidden'
                      : item.daysUntilNext === 0
                        ? 'Today'
                        : `In ${item.daysUntilNext}d`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Latest Admin Audit Trail */}
        <section className="rounded-xl border border-hairline bg-surface p-5">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-ink">
                Latest Audit Activity
              </h2>
              <p className="text-sm text-muted">Immutable administrative change log</p>
            </div>
            <Link
              href="/admin/audit-logs"
              className="inline-flex min-h-touch items-center gap-1 text-sm font-medium text-ink hover:underline"
            >
              <span>Full Audit Log</span>
              <ArrowRight size={16} className="text-slate-500" />
            </Link>
          </div>

          {auditLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              No administrative mutations recorded yet.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-hairline bg-surface p-3.5"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-ink">{log.summary}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted tabular-nums">
                      <span>{log.adminEmail}</span>
                      <span>·</span>
                      <span>{new Date(log.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    <FileText size={12} className="text-slate-500" />
                    <span>{log.entityType}</span>
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
