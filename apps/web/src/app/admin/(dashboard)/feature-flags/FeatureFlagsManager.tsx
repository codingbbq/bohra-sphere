'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ExperienceZone,
  FeatureFlagItem,
  FeatureFlagState,
} from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';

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
    badgeClass: 'badge-green',
  },
  GAME: {
    title: 'Game & Habit Zone Modules',
    subtitle: 'Celebratory streaks, Ziyarat Safar Passport, Dua Dariya, and Quiz.',
    badgeClass: 'badge-amber',
  },
  NEUTRAL: {
    title: 'Neutral Community Zone Modules',
    subtitle: 'Community gatherings, Darees/Majlis RSVP invites, and utilities.',
    badgeClass: 'badge-cyan',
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
        text: `Saved '${updated.label}' (${updated.state}) — mobile & web clients will reflect this immediately.`,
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

      {zones.map((zone) => {
        const zoneFlags = flags.filter((f) => f.zone === zone);
        if (zoneFlags.length === 0) return null;
        const meta = ZONE_META[zone];

        return (
          <section key={zone} className="admin-card" style={{ marginBottom: '1.25rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <h2 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>{meta.title}</h2>
                <span className={`admin-badge ${meta.badgeClass}`}>{zone}</span>
              </div>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.84rem', color: '#64748b' }}>
                {meta.subtitle}
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {zoneFlags.map((flag) => {
                const isBusy = busyKey === flag.key;
                const isBannerOpen = editingBannerKey === flag.key;

                return (
                  <div
                    key={flag.key}
                    style={{
                      border: '1.5px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '1rem 1.15rem',
                      backgroundColor: flag.state === 'DISABLED' ? '#f8fafc' : '#ffffff',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'flex-start',
                        gap: '1rem',
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ flex: '1 1 280px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 800, fontSize: '0.98rem', color: '#0f172a' }}>
                            {flag.label}
                          </span>
                          <code
                            style={{
                              fontSize: '0.73rem',
                              backgroundColor: '#f1f5f9',
                              padding: '0.12rem 0.45rem',
                              borderRadius: '6px',
                              color: '#475569',
                            }}
                          >
                            {flag.key}
                          </code>
                          {flag.hasBottomTab && (
                            <span className="admin-badge badge-purple">Bottom Tab</span>
                          )}
                        </div>
                        <p
                          style={{
                            margin: '0.3rem 0 0',
                            fontSize: '0.85rem',
                            color: '#475569',
                            lineHeight: 1.45,
                          }}
                        >
                          {flag.description}
                        </p>
                        {flag.maintenanceMessage && (
                          <div
                            style={{
                              marginTop: '0.5rem',
                              fontSize: '0.8rem',
                              color: '#92400e',
                              backgroundColor: '#fffbeb',
                              border: '1px solid #fde68a',
                              padding: '0.35rem 0.65rem',
                              borderRadius: '8px',
                              display: 'inline-block',
                            }}
                          >
                            📢 Banner: {flag.maintenanceMessage}
                          </div>
                        )}
                      </div>

                      {/* Controls */}
                      <div
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'flex-end',
                          gap: '0.6rem',
                        }}
                      >
                        {/* 3-State Segmented Control */}
                        <div
                          role="group"
                          aria-label={`Visibility state for ${flag.label}`}
                          style={{
                            display: 'inline-flex',
                            backgroundColor: '#f1f5f9',
                            padding: '3px',
                            borderRadius: '10px',
                            gap: '3px',
                          }}
                        >
                          {(
                            [
                              { state: 'ENABLED', label: 'Enabled' },
                              { state: 'ADMIN_PREVIEW', label: 'Admin Preview' },
                              { state: 'DISABLED', label: 'Hidden / Off' },
                            ] as const
                          ).map((opt) => {
                            const active = flag.state === opt.state;
                            const bg =
                              !active
                                ? 'transparent'
                                : opt.state === 'ENABLED'
                                  ? '#1b4d3e'
                                  : opt.state === 'ADMIN_PREVIEW'
                                    ? '#d97706'
                                    : '#475569';
                            return (
                              <button
                                key={opt.state}
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleStateClick(flag, opt.state)}
                                style={{
                                  border: 'none',
                                  borderRadius: '8px',
                                  padding: '0.4rem 0.72rem',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  cursor: isBusy ? 'wait' : 'pointer',
                                  backgroundColor: bg,
                                  color: active ? '#ffffff' : '#475569',
                                }}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                          <label
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.45rem',
                              fontSize: '0.8rem',
                              fontWeight: 700,
                              color: '#334155',
                              cursor: 'pointer',
                            }}
                          >
                            <span>Show on Home Screen</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={flag.showOnHome}
                              aria-label={`Show ${flag.label} on Home Screen`}
                              disabled={isBusy || flag.state === 'DISABLED'}
                              onClick={() =>
                                void applyPatch(flag.key, { showOnHome: !flag.showOnHome })
                              }
                              className={`admin-switch ${
                                flag.showOnHome && flag.state !== 'DISABLED'
                                  ? 'admin-switch-on'
                                  : 'admin-switch-off'
                              }`}
                            >
                              <span className="admin-switch-knob" />
                            </button>
                          </label>

                          <button
                            type="button"
                            className="admin-btn admin-btn-secondary"
                            style={{ padding: '0.3rem 0.65rem', fontSize: '0.76rem' }}
                            onClick={() => {
                              if (isBannerOpen) {
                                setEditingBannerKey(null);
                              } else {
                                setEditingBannerKey(flag.key);
                                setBannerDraft(flag.maintenanceMessage ?? '');
                              }
                            }}
                          >
                            {flag.maintenanceMessage ? 'Edit Notice' : '+ Notice'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {isBannerOpen && (
                      <div
                        style={{
                          marginTop: '0.85rem',
                          paddingTop: '0.85rem',
                          borderTop: '1px dashed #cbd5e1',
                          display: 'flex',
                          gap: '0.6rem',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                        }}
                      >
                        <input
                          type="text"
                          className="admin-input"
                          style={{ flex: 1, minWidth: '240px' }}
                          placeholder="Optional notice banner shown inside the app (leave empty to clear)"
                          value={bannerDraft}
                          onChange={(e) => setBannerDraft(e.target.value)}
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          className="admin-btn admin-btn-primary"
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
                            className="admin-btn admin-btn-danger"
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

      {/* Confirmation Dialog before hiding a live module */}
      {confirmDisableFlag && (
        <div className="admin-backdrop admin-modal-center" role="dialog" aria-modal="true">
          <div className="admin-dialog">
            <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.15rem', fontWeight: 800 }}>
              Hide “{confirmDisableFlag.label}” for all users?
            </h3>
            <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
              Switching this module to <strong>Hidden / Off</strong> immediately removes its{' '}
              {confirmDisableFlag.hasBottomTab ? 'bottom navigation tab and ' : ''}Home screen entry
              points across the app. (Tip: use <strong>Admin Preview</strong> if you still want
              admins to see it.)
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setConfirmDisableFlag(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="admin-btn admin-btn-danger"
                onClick={() => {
                  const target = confirmDisableFlag;
                  setConfirmDisableFlag(null);
                  void applyPatch(target.key, { state: 'DISABLED' });
                }}
              >
                Yes, Hide Module
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
