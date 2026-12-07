'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AdminRole,
  getTodayIsoDate,
  QaiyaamTrailRecord,
} from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';

interface Props {
  initialRecords: QaiyaamTrailRecord[];
  actorRole: AdminRole;
  actorId: string;
}

export function QaiyaamManager({ initialRecords, actorRole, actorId }: Props): React.JSX.Element {
  const router = useRouter();
  const [records, setRecords] = useState<QaiyaamTrailRecord[]>(initialRecords);
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [arrivedIsoDate, setArrivedIsoDate] = useState(() => getTodayIsoDate());
  const [programSubtitle, setProgramSubtitle] = useState('');
  const [upcomingSchedule, setUpcomingSchedule] = useState('');

  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const currentPublished = records.find((r) => r.isCurrent && r.status === 'PUBLISHED');
  const pendingQueue = records.filter((r) => r.status === 'PENDING_APPROVAL');
  const historyList = records.filter((r) => r.status !== 'PENDING_APPROVAL');

  const handleConfirmPublish = async () => {
    setConfirmSubmitOpen(false);
    setSubmitting(true);
    setFeedback(null);

    try {
      const created = await adminClientRequest<QaiyaamTrailRecord>('admin/qaiyaam', {
        method: 'POST',
        body: {
          currentCity: city.trim(),
          country: country.trim(),
          arrivedIsoDate,
          programSubtitle: programSubtitle.trim() || undefined,
          upcomingSchedule: upcomingSchedule.trim() || undefined,
          makeCurrent: true,
        },
      });

      if (created.status === 'PUBLISHED' && created.isCurrent) {
        setRecords((prev) => [
          created,
          ...prev.map((r) => ({ ...r, isCurrent: false })),
        ]);
        setFeedback({
          type: 'success',
          text: `Published live Qaiyaam Sharif: ${created.currentCity}, ${created.country}.`,
        });
      } else {
        setRecords((prev) => [created, ...prev]);
        setFeedback({
          type: 'success',
          text: `Submitted Qaiyaam update (${created.currentCity}) to the two-admin verification queue.`,
        });
      }

      setCity('');
      setCountry('');
      setProgramSubtitle('');
      setUpcomingSchedule('');
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async (item: QaiyaamTrailRecord) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const approved = await adminClientRequest<QaiyaamTrailRecord>(
        `admin/qaiyaam/${item.id}/approve`,
        { method: 'POST' },
      );
      setRecords((prev) =>
        prev.map((r) =>
          r.id === approved.id ? approved : { ...r, isCurrent: false },
        ),
      );
      setFeedback({
        type: 'success',
        text: `Approved & published Qaiyaam Sharif: ${approved.currentCity}, ${approved.country}.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (item: QaiyaamTrailRecord) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      const rejected = await adminClientRequest<QaiyaamTrailRecord>(
        `admin/qaiyaam/${item.id}/reject`,
        { method: 'POST' },
      );
      setRecords((prev) => prev.map((r) => (r.id === rejected.id ? rejected : r)));
      setFeedback({ type: 'success', text: `Rejected pending entry for ${rejected.currentCity}.` });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteHistory = async (item: QaiyaamTrailRecord) => {
    setBusyId(item.id);
    setFeedback(null);
    try {
      await adminClientRequest(`admin/qaiyaam/${item.id}`, { method: 'DELETE' });
      setRecords((prev) => prev.filter((r) => r.id !== item.id));
      setFeedback({ type: 'success', text: `Removed Noor Trail entry (${item.currentCity}).` });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      {feedback && (
        <div
          role="status"
          className={`admin-alert ${
            feedback.type === 'success' ? 'admin-alert-success' : 'admin-alert-error'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Current Live Card */}
      <section
        className="admin-card"
        style={{
          background: 'linear-gradient(135deg, #1b4d3e 0%, #0f172a 100%)',
          color: '#ffffff',
          marginBottom: '1.25rem',
          padding: '1.5rem',
        }}
      >
        <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#f59e0b', letterSpacing: '0.06em' }}>
          🌙 LIVE ON HOME SCREEN · VERIFIED QAIYAAM SHARIF
        </div>
        {currentPublished ? (
          <>
            <h2 style={{ margin: '0.4rem 0 0.25rem', fontSize: '1.65rem', fontWeight: 900 }}>
              Aqa Moula TUS is currently in {currentPublished.currentCity},{' '}
              {currentPublished.country}
            </h2>
            <div style={{ fontSize: '0.92rem', color: '#d8f3dc' }}>
              Arrived {currentPublished.arrivedIsoDate}
              {currentPublished.programSubtitle ? ` · ${currentPublished.programSubtitle}` : ''}
            </div>
            {currentPublished.upcomingSchedule && (
              <div style={{ fontSize: '0.88rem', color: '#fde68a', marginTop: '0.4rem', fontWeight: 700 }}>
                {currentPublished.upcomingSchedule}
              </div>
            )}
          </>
        ) : (
          <h2 style={{ margin: '0.4rem 0', fontSize: '1.3rem' }}>No current Qaiyaam published</h2>
        )}
      </section>

      {/* Pending Dual-Admin Verification Queue */}
      {pendingQueue.length > 0 && (
        <section
          className="admin-card"
          style={{
            borderColor: '#f59e0b',
            backgroundColor: '#fffbeb',
            marginBottom: '1.25rem',
          }}
        >
          <h3 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem', fontWeight: 800, color: '#92400e' }}>
            ⏳ Pending Verification Queue ({pendingQueue.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {pendingQueue.map((item) => {
              const cannotSelfApprove =
                item.submittedByAdminId === actorId && actorRole !== 'SUPER_ADMIN';

              return (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #fde68a',
                    borderRadius: '10px',
                    padding: '0.85rem 1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '1rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>
                      {item.currentCity}, {item.country} · Arrived {item.arrivedIsoDate}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '0.15rem' }}>
                      {item.programSubtitle || 'No programme subtitle'} · Submitted by{' '}
                      <strong>{item.submittedByEmail || 'Admin'}</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      disabled={busyId === item.id || cannotSelfApprove}
                      title={
                        cannotSelfApprove
                          ? 'A second administrator must approve your submission'
                          : 'Approve and publish live'
                      }
                      onClick={() => void handleApprove(item)}
                      className="admin-btn admin-btn-primary"
                    >
                      ✓ Approve & Publish
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleReject(item)}
                      className="admin-btn admin-btn-danger"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Submit New Qaiyaam Update Form + Noor Trail History */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))',
          gap: '1.25rem',
        }}
      >
        <section className="admin-card">
          <h3 style={{ margin: '0 0 0.3rem', fontSize: '1.08rem', fontWeight: 800 }}>
            {actorRole === 'SUPER_ADMIN'
              ? 'Publish New Qaiyaam Sharif Location'
              : 'Submit Qaiyaam Update for Verification'}
          </h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.83rem', color: '#64748b' }}>
            {actorRole === 'SUPER_ADMIN'
              ? 'As SUPER_ADMIN, your update publishes immediately and archives the previous location into the Noor Trail.'
              : 'As ADMIN, your submission enters the two-admin verification queue before going live.'}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmSubmitOpen(true);
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="admin-label">Current City *</label>
                <input
                  type="text"
                  required
                  className="admin-input"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Surat"
                />
              </div>
              <div>
                <label className="admin-label">Country *</label>
                <input
                  type="text"
                  required
                  className="admin-input"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. India"
                />
              </div>
            </div>

            <div>
              <label className="admin-label">Arrival Date *</label>
              <input
                type="date"
                required
                className="admin-input"
                value={arrivedIsoDate}
                onChange={(e) => setArrivedIsoDate(e.target.value)}
              />
            </div>

            <div>
              <label className="admin-label">Noor Trail Subtitle / Occasion</label>
              <input
                type="text"
                className="admin-input"
                value={programSubtitle}
                onChange={(e) => setProgramSubtitle(e.target.value)}
                placeholder="e.g. Aljamea-tus-Saifiyah Imtihaan & Deedar Mubarak"
              />
            </div>

            <div>
              <label className="admin-label">Home Card Upcoming Schedule Line</label>
              <input
                type="text"
                className="admin-input"
                value={upcomingSchedule}
                onChange={(e) => setUpcomingSchedule(e.target.value)}
                placeholder="e.g. Next: Waaz Mubarak · Zampa Masjid, 6:00 PM"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="admin-btn admin-btn-primary"
              style={{ marginTop: '0.25rem' }}
            >
              {submitting
                ? 'Submitting...'
                : actorRole === 'SUPER_ADMIN'
                  ? 'Publish Qaiyaam Sharif Update'
                  : 'Submit for Dual-Admin Approval'}
            </button>
          </form>
        </section>

        {/* Noor Trail History */}
        <section className="admin-card">
          <h3 style={{ margin: '0 0 0.3rem', fontSize: '1.08rem', fontWeight: 800 }}>
            🧭 Noor Trail History ({historyList.length} Stops)
          </h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.83rem', color: '#64748b' }}>
            Up to the 30 most recent published stops appear inside the mobile Noor Trail modal.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {historyList.map((entry) => (
              <div
                key={entry.id}
                style={{
                  padding: '0.75rem 0.9rem',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  backgroundColor: entry.isCurrent ? '#f0fdf4' : '#ffffff',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '0.75rem',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>
                    {entry.currentCity}, {entry.country}
                    {entry.isCurrent && (
                      <span className="admin-badge badge-green" style={{ marginLeft: '0.45rem' }}>
                        CURRENT
                      </span>
                    )}
                    {entry.status === 'REJECTED' && (
                      <span className="admin-badge badge-red" style={{ marginLeft: '0.45rem' }}>
                        REJECTED
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', marginTop: '0.12rem' }}>
                    {entry.arrivedIsoDate}
                    {entry.programSubtitle ? ` · ${entry.programSubtitle}` : ''}
                  </div>
                </div>

                {!entry.isCurrent && (
                  <button
                    type="button"
                    disabled={busyId === entry.id}
                    onClick={() => void handleDeleteHistory(entry)}
                    className="admin-btn admin-btn-danger"
                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.76rem' }}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {confirmSubmitOpen && (
        <div className="admin-backdrop admin-modal-center" role="dialog" aria-modal="true">
          <div className="admin-dialog">
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: 800 }}>
              Confirm Qaiyaam Sharif Update
            </h3>
            <p style={{ margin: '0 0 1.2rem', fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
              You are setting Qaiyaam Sharif to{' '}
              <strong>
                {city}, {country}
              </strong>{' '}
              (arrived {arrivedIsoDate}). Please verify the authorised Dawat announcement source
              before confirming.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setConfirmSubmitOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-primary"
                onClick={() => void handleConfirmPublish()}
              >
                Confirm & Record in Audit Log
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
