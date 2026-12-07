import React from 'react';
import Link from 'next/link';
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
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Assalam Walekum, {admin.displayName}</h1>
          <p className="admin-page-subtitle">
            Today is <strong>{todayMisri.day} {todayMisri.monthName} {todayMisri.year}H</strong> ({todayIso}) · Live operational pulse across mobile & web surfaces.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          <Link href="/admin/feature-flags" className="admin-btn admin-btn-secondary">
            🎛️ Toggle UI Modules
          </Link>
          <Link href="/admin/calendar" className="admin-btn admin-btn-primary">
            🗓️ Manage Upcoming Miqaats
          </Link>
        </div>
      </div>

      {pendingQaiyaam.length > 0 && (
        <div
          className="admin-card"
          style={{
            backgroundColor: '#fffbeb',
            borderColor: '#f59e0b',
            marginBottom: '1.5rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '1rem',
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontWeight: 800, color: '#92400e', fontSize: '0.98rem' }}>
              ⚠️ {pendingQaiyaam.length} Qaiyaam Sharif Update Awaiting Verification
            </div>
            <div style={{ fontSize: '0.86rem', color: '#b45309', marginTop: '0.2rem' }}>
              Submitted for {pendingQaiyaam[0].currentCity}, {pendingQaiyaam[0].country} by{' '}
              {pendingQaiyaam[0].submittedByEmail || 'Admin'}.
            </div>
          </div>
          <Link href="/admin/qaiyaam" className="admin-btn admin-btn-amber">
            Review Queue →
          </Link>
        </div>
      )}

      {/* KPI Cards */}
      <section className="admin-kpi-grid" aria-label="Operational Summary">
        <div className="admin-card">
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748b' }}>
            UI FEATURE MODULES
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#1b4d3e', margin: '0.35rem 0' }}>
            {enabledFlags} Live
          </div>
          <div style={{ fontSize: '0.82rem', color: '#475569' }}>
            {previewFlags} Admin Preview · {disabledFlags} Hidden
          </div>
        </div>

        <div className="admin-card">
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748b' }}>
            NEXT 30 DAYS MIQAATS
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#b45309', margin: '0.35rem 0' }}>
            {upcoming30Days.length} Days
          </div>
          <div style={{ fontSize: '0.82rem', color: '#475569' }}>
            {miqaats.filter((m) => m.isActive).length} visible ·{' '}
            {miqaats.filter((m) => !m.isActive).length} hidden
          </div>
        </div>

        <div className="admin-card">
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748b' }}>
            ZIYARAT DIRECTORY
          </div>
          <div style={{ fontSize: '1.85rem', fontWeight: 900, color: '#0f172a', margin: '0.35rem 0' }}>
            {activeZiyaratCount} Mazars
          </div>
          <div style={{ fontSize: '0.82rem', color: '#475569' }}>
            {ziyaratSites.reduce((s, x) => s + x.visitCount, 0)} Safar Passport check-ins
          </div>
        </div>

        <div className="admin-card">
          <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#64748b' }}>
            QAIYAAM SHARIF
          </div>
          <div style={{ fontSize: '1.35rem', fontWeight: 900, color: '#1b4d3e', margin: '0.45rem 0' }}>
            {currentQaiyaam
              ? `${currentQaiyaam.currentCity}, ${currentQaiyaam.country}`
              : 'Not Configured'}
          </div>
          <div style={{ fontSize: '0.82rem', color: '#475569' }}>
            Featured Tasbeeh: {featuredTasbeeh?.title.slice(0, 26) || 'Default'}
          </div>
        </div>
      </section>

      {/* Two-column main overview */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
          gap: '1.25rem',
        }}
      >
        {/* Upcoming 30-Day Miqaat Radar */}
        <section className="admin-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                🗓️ Approaching Calendar Days (Next 30 Days)
              </h2>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
                Prepare public Amal guidance & internal admin notes in advance
              </div>
            </div>
            <Link href="/admin/calendar" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1b4d3e' }}>
              Open Calendar →
            </Link>
          </div>

          {upcoming30Days.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              No Miqaats scheduled within the next 30 days.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {upcoming30Days.slice(0, 7).map((item) => {
                const hasDetails = Boolean(item.description || item.recommendedAmal);
                return (
                  <div
                    key={item.id}
                    style={{
                      padding: '0.75rem 0.9rem',
                      borderRadius: '10px',
                      border: '1px solid #e2e8f0',
                      backgroundColor: item.isActive ? '#ffffff' : '#f8fafc',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: '0.9rem', color: '#0f172a' }}>
                        {item.title}
                        {!item.isActive && (
                          <span className="admin-badge badge-slate" style={{ marginLeft: '0.45rem' }}>
                            HIDDEN
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.15rem' }}>
                        {item.nextOccurrenceHijriFormatted} · {item.nextOccurrenceIso}
                      </div>
                      {!hasDetails && (
                        <div style={{ fontSize: '0.74rem', color: '#b45309', fontWeight: 700, marginTop: '0.2rem' }}>
                          • Public details / Amal notes not added yet
                        </div>
                      )}
                    </div>
                    <span
                      className={`admin-badge ${
                        item.daysUntilNext === 0
                          ? 'badge-green'
                          : item.daysUntilNext <= 7
                            ? 'badge-amber'
                            : 'badge-slate'
                      }`}
                    >
                      {item.daysUntilNext === 0 ? 'TODAY' : `In ${item.daysUntilNext}d`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Immutable Audit Logs */}
        <section className="admin-card">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '1rem',
            }}
          >
            <div>
              <h2 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>
                📜 Latest Admin Audit Trail
              </h2>
              <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '0.15rem' }}>
                Every toggle, edit, and approval across the platform
              </div>
            </div>
            <Link href="/admin/audit-logs" style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1b4d3e' }}>
              Full Audit Log →
            </Link>
          </div>

          {auditLogs.length === 0 ? (
            <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
              No administrative mutations recorded yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  style={{
                    padding: '0.7rem 0.85rem',
                    borderRadius: '10px',
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <span className="admin-badge badge-cyan">{log.entityType}</span>
                    <span style={{ fontSize: '0.74rem', color: '#64748b' }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0f172a', marginTop: '0.35rem' }}>
                    {log.summary}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.15rem' }}>
                    Actor: {log.adminEmail} ({log.adminRole})
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
