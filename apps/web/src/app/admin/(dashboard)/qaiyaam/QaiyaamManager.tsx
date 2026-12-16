'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Moon,
  Trash2,
} from 'lucide-react';
import {
  AdminRole,
  getTodayIsoDate,
  QaiyaamTrailRecord,
} from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';
import { cn } from '../../../../lib/cn';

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
        setRecords((prev) => [created, ...prev.map((r) => ({ ...r, isCurrent: false }))]);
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
        prev.map((r) => (r.id === approved.id ? approved : { ...r, isCurrent: false })),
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
    <div className="flex flex-col gap-5">
      {feedback && (
        <div
          role="status"
          className={cn(
            'flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-medium',
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-800',
          )}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 size={20} className="shrink-0 text-emerald-700" />
          ) : (
            <AlertCircle size={20} className="shrink-0 text-red-700" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Current Live Card */}
      <section className="rounded-xl border border-hairline bg-surface p-6">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted">
          <Moon size={16} className="text-slate-500" />
          <span>Live on Home Screen · Verified Qaiyaam Sharif</span>
        </div>
        {currentPublished ? (
          <div className="mt-2">
            <h2 className="text-xl font-semibold tracking-tight text-ink">
              Aqa Moula TUS is currently in {currentPublished.currentCity},{' '}
              {currentPublished.country}
            </h2>
            <p className="mt-1 text-sm text-muted tabular-nums">
              Arrived {currentPublished.arrivedIsoDate}
              {currentPublished.programSubtitle ? ` · ${currentPublished.programSubtitle}` : ''}
            </p>
            {currentPublished.upcomingSchedule && (
              <p className="mt-2 text-sm font-medium text-ink">
                {currentPublished.upcomingSchedule}
              </p>
            )}
          </div>
        ) : (
          <p className="mt-2 text-base font-medium text-muted">No current Qaiyaam published</p>
        )}
      </section>

      {/* Pending Dual-Admin Verification Queue */}
      {pendingQueue.length > 0 && (
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-amber-900">
            <Clock size={18} className="text-amber-700" />
            <span className="tabular-nums">
              Pending Verification Queue ({pendingQueue.length})
            </span>
          </div>
          <div className="flex flex-col gap-3">
            {pendingQueue.map((item) => {
              const cannotSelfApprove =
                item.submittedByAdminId === actorId && actorRole !== 'SUPER_ADMIN';

              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-200 bg-surface p-4"
                >
                  <div>
                    <div className="text-base font-medium text-ink tabular-nums">
                      {item.currentCity}, {item.country} · Arrived {item.arrivedIsoDate}
                    </div>
                    <div className="mt-0.5 text-sm text-muted">
                      {item.programSubtitle || 'No programme subtitle'} · Submitted by{' '}
                      <span className="font-medium text-ink">
                        {item.submittedByEmail || 'Admin'}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={busyId === item.id || cannotSelfApprove}
                      title={
                        cannotSelfApprove
                          ? 'A second administrator must approve your submission'
                          : 'Approve and publish live'
                      }
                      onClick={() => void handleApprove(item)}
                      className="inline-flex min-h-touch items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-40"
                    >
                      <Check size={16} />
                      <span>Approve & Publish</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleReject(item)}
                      className="min-h-touch rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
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

      {/* Submit Form + Noor Trail History */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-hairline bg-surface p-5">
          <h3 className="text-lg font-semibold tracking-tight text-ink">
            {actorRole === 'SUPER_ADMIN'
              ? 'Publish New Qaiyaam Sharif Location'
              : 'Submit Qaiyaam Update for Verification'}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            {actorRole === 'SUPER_ADMIN'
              ? 'As SUPER_ADMIN, your update publishes immediately and archives the previous location into the Noor Trail.'
              : 'As ADMIN, your submission enters the two-admin verification queue before going live.'}
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setConfirmSubmitOpen(true);
            }}
            className="mt-4 flex flex-col gap-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Current City *
                </label>
                <input
                  type="text"
                  required
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Surat"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                  Country *
                </label>
                <input
                  type="text"
                  required
                  className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="e.g. India"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                Arrival Date *
              </label>
              <input
                type="date"
                required
                className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink tabular-nums focus:border-brand focus:outline-none"
                value={arrivedIsoDate}
                onChange={(e) => setArrivedIsoDate(e.target.value)}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                Noor Trail Subtitle / Occasion
              </label>
              <input
                type="text"
                className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                value={programSubtitle}
                onChange={(e) => setProgramSubtitle(e.target.value)}
                placeholder="e.g. Aljamea-tus-Saifiyah Imtihaan & Deedar Mubarak"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                Home Card Upcoming Schedule Line
              </label>
              <input
                type="text"
                className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                value={upcomingSchedule}
                onChange={(e) => setUpcomingSchedule(e.target.value)}
                placeholder="e.g. Next: Waaz Mubarak · Zampa Masjid, 6:00 PM"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-1 min-h-touch rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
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
        <section className="rounded-xl border border-hairline bg-surface p-5">
          <h3 className="text-lg font-semibold tracking-tight text-ink tabular-nums">
            Noor Trail History ({historyList.length} Stops)
          </h3>
          <p className="mt-1 text-sm text-muted">
            Up to the 30 most recent published stops appear inside the mobile Noor Trail modal.
          </p>

          <div className="mt-4 flex flex-col gap-2.5">
            {historyList.map((entry) => (
              <div
                key={entry.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-lg border border-hairline p-3.5',
                  entry.isCurrent ? 'bg-canvas' : 'bg-surface',
                )}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-medium text-ink">
                      {entry.currentCity}, {entry.country}
                    </span>
                    {entry.isCurrent && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                        Current
                      </span>
                    )}
                    {entry.status === 'REJECTED' && (
                      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-800">
                        Rejected
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-muted tabular-nums">
                    {entry.arrivedIsoDate}
                    {entry.programSubtitle ? ` · ${entry.programSubtitle}` : ''}
                  </div>
                </div>

                {!entry.isCurrent && (
                  <button
                    type="button"
                    aria-label={`Remove ${entry.currentCity}`}
                    disabled={busyId === entry.id}
                    onClick={() => void handleDeleteHistory(entry)}
                    className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg border border-red-200 bg-red-50 p-2 text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>

      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-6">
            <h3 className="text-lg font-semibold tracking-tight text-ink">
              Confirm Qaiyaam Sharif Update
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted tabular-nums">
              You are setting Qaiyaam Sharif to {city}, {country} (arrived {arrivedIsoDate}). Please
              verify the authorised Dawat announcement source before confirming.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                className="min-h-touch rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
                onClick={() => setConfirmSubmitOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="min-h-touch rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                onClick={() => void handleConfirmPublish()}
              >
                Confirm & Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
