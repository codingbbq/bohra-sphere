'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  CheckCircle2,
  Megaphone,
  Plus,
} from 'lucide-react';
import {
  ExperienceZone,
  FeatureFlagItem,
  FeatureFlagState,
} from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';
import { cn } from '../../../../lib/cn';

interface Props {
  initialFlags: FeatureFlagItem[];
}

const ZONE_META: Record<
  ExperienceZone,
  { title: string; subtitle: string; badgeClass: string }
> = {
  SACRED: {
    title: 'Sacred Zone Modules',
    subtitle: 'Reverent worship, Fatemi prayer timings, Qaiyaam Sharif, and Deedar journal.',
    badgeClass: 'bg-emerald-50 text-emerald-800',
  },
  GAME: {
    title: 'Game & Habit Zone Modules',
    subtitle: 'Celebratory streaks, Ziyarat Safar Passport, Dua Dariya, and Quiz.',
    badgeClass: 'bg-amber-50 text-amber-800',
  },
  NEUTRAL: {
    title: 'Neutral Community Zone Modules',
    subtitle: 'Community gatherings, Darees/Majlis RSVP invites, and utilities.',
    badgeClass: 'bg-slate-100 text-slate-700',
  },
};

export function FeatureFlagsManager({ initialFlags }: Props): React.JSX.Element {
  const router = useRouter();
  const [flags, setFlags] = useState<FeatureFlagItem[]>(initialFlags);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [editingBannerKey, setEditingBannerKey] = useState<string | null>(null);
  const [bannerDraft, setBannerDraft] = useState<string>('');
  const [confirmDisableFlag, setConfirmDisableFlag] = useState<FeatureFlagItem | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const applyPatch = async (
    key: string,
    body: {
      state?: FeatureFlagState;
      showOnHome?: boolean;
      maintenanceMessage?: string | null;
    },
  ) => {
    setBusyKey(key);
    setFeedback(null);
    try {
      const updated = await adminClientRequest<FeatureFlagItem>(
        `admin/feature-flags/${key}`,
        {
          method: 'PATCH',
          body,
        },
      );
      setFlags((prev) => prev.map((f) => (f.key === key ? updated : f)));
      setFeedback({
        type: 'success',
        text: `Saved '${updated.label}' (${updated.state}) — mobile and web clients will reflect this immediately.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setBusyKey(null);
    }
  };

  const handleStateClick = (flag: FeatureFlagItem, nextState: FeatureFlagState) => {
    if (flag.state === nextState) return;
    if (nextState === 'DISABLED' && flag.state === 'ENABLED') {
      setConfirmDisableFlag(flag);
      return;
    }
    void applyPatch(flag.key, { state: nextState });
  };

  const zones: ExperienceZone[] = ['SACRED', 'GAME', 'NEUTRAL'];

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

      {zones.map((zone) => {
        const zoneFlags = flags.filter((f) => f.zone === zone);
        if (zoneFlags.length === 0) return null;
        const meta = ZONE_META[zone];

        return (
          <section
            key={zone}
            className="rounded-xl border border-hairline bg-surface p-5"
          >
            <div className="mb-4">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-semibold tracking-tight text-ink">
                  {meta.title}
                </h2>
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-medium',
                    meta.badgeClass,
                  )}
                >
                  {zone}
                </span>
              </div>
              <p className="mt-1 text-sm text-muted">{meta.subtitle}</p>
            </div>

            <div className="flex flex-col gap-3">
              {zoneFlags.map((flag) => {
                const isBusy = busyKey === flag.key;
                const isBannerOpen = editingBannerKey === flag.key;

                return (
                  <div
                    key={flag.key}
                    className={cn(
                      'rounded-xl border border-hairline p-4 transition-colors',
                      flag.state === 'DISABLED' ? 'bg-canvas' : 'bg-surface',
                    )}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-medium text-ink">
                            {flag.label}
                          </span>
                          <code className="rounded-md bg-canvas px-2 py-0.5 text-xs text-muted">
                            {flag.key}
                          </code>
                          {flag.hasBottomTab && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                              Bottom Tab
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-sm leading-relaxed text-muted">
                          {flag.description}
                        </p>
                        {flag.maintenanceMessage && (
                          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
                            <Megaphone size={14} className="shrink-0 text-amber-700" />
                            <span>Banner: {flag.maintenanceMessage}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-col items-end gap-3">
                        {/* 3-State Segmented Control */}
                        <div
                          role="group"
                          aria-label={`Visibility state for ${flag.label}`}
                          className="inline-flex rounded-lg border border-hairline bg-canvas p-1"
                        >
                          {(
                            [
                              { state: 'ENABLED', label: 'Enabled' },
                              { state: 'ADMIN_PREVIEW', label: 'Admin Preview' },
                              { state: 'DISABLED', label: 'Hidden / Off' },
                            ] as const
                          ).map((opt) => {
                            const active = flag.state === opt.state;
                            return (
                              <button
                                key={opt.state}
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStateClick(flag, opt.state)}
                                className={cn(
                                  'min-h-touch rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50',
                                  active
                                    ? opt.state === 'ENABLED'
                                      ? 'bg-brand text-white'
                                      : opt.state === 'ADMIN_PREVIEW'
                                        ? 'bg-cobalt text-white'
                                        : 'bg-slate-700 text-white'
                                    : 'text-muted hover:text-ink',
                                )}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-4">
                          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
                            <span>Show on Home</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={flag.showOnHome}
                              aria-label={`Show ${flag.label} on Home Screen`}
                              disabled={isBusy || flag.state === 'DISABLED'}
                              onClick={() =>
                                void applyPatch(flag.key, { showOnHome: !flag.showOnHome })
                              }
                              className={cn(
                                'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-50',
                                flag.showOnHome && flag.state !== 'DISABLED'
                                  ? 'bg-brand'
                                  : 'bg-slate-300',
                              )}
                            >
                              <span
                                className={cn(
                                  'h-5 w-5 rounded-full bg-surface transition-transform',
                                  flag.showOnHome && flag.state !== 'DISABLED'
                                    ? 'translate-x-5'
                                    : 'translate-x-0',
                                )}
                              />
                            </button>
                          </label>

                          <button
                            type="button"
                            className="inline-flex min-h-touch items-center gap-1 rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
                            onClick={() => {
                              if (isBannerOpen) {
                                setEditingBannerKey(null);
                              } else {
                                setEditingBannerKey(flag.key);
                                setBannerDraft(flag.maintenanceMessage ?? '');
                              }
                            }}
                          >
                            <Plus size={14} className="text-slate-500" />
                            <span>{flag.maintenanceMessage ? 'Edit Notice' : 'Notice'}</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {isBannerOpen && (
                      <div className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-hairline pt-3">
                        <input
                          type="text"
                          className="min-h-touch min-w-60 flex-1 rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                          placeholder="Optional notice banner shown inside the app (leave empty to clear)"
                          value={bannerDraft}
                          onChange={(e) => setBannerDraft(e.target.value)}
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          className="min-h-touch rounded-lg bg-brand px-4 py-2 text-xs font-medium text-white hover:opacity-90 disabled:opacity-50"
                          onClick={async () => {
                            await applyPatch(flag.key, {
                              maintenanceMessage: bannerDraft.trim() || null,
                            });
                            setEditingBannerKey(null);
                          }}
                        >
                          Save Notice
                        </button>
                        {flag.maintenanceMessage && (
                          <button
                            type="button"
                            disabled={isBusy}
                            className="min-h-touch rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
                            onClick={async () => {
                              await applyPatch(flag.key, { maintenanceMessage: null });
                              setEditingBannerKey(null);
                            }}
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}

      {/* Confirmation Dialog */}
      {confirmDisableFlag && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-hairline bg-surface p-6">
            <h3 className="text-lg font-semibold tracking-tight text-ink">
              Hide “{confirmDisableFlag.label}” for all users?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Switching this module to Hidden / Off immediately removes its{' '}
              {confirmDisableFlag.hasBottomTab ? 'bottom navigation tab and ' : ''}Home screen
              entry points across the app. Use Admin Preview if you still want admins to see it.
            </p>
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                className="min-h-touch rounded-lg border border-hairline bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-canvas"
                onClick={() => setConfirmDisableFlag(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="min-h-touch rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-800 hover:bg-red-100"
                onClick={() => {
                  const target = confirmDisableFlag;
                  setConfirmDisableFlag(null);
                  void applyPatch(target.key, { state: 'DISABLED' });
                }}
              >
                Hide Module
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
