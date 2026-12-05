'use client';

import React, { useState } from 'react';
import { RsvpStatus } from '@bohra-sphere/shared-types';

interface RsvpActionCardProps {
  slug: string;
  inviteToken?: string;
  invitedGuestName?: string;
  initialStatus?: RsvpStatus;
  accentColor: string;
}

function resolveBrowserApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL;
  if (
    configured &&
    !configured.includes('localhost') &&
    !configured.includes('127.0.0.1')
  ) {
    return configured.replace(/\/$/, '');
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    return `${window.location.protocol}//${window.location.hostname}:4000/api/v1`;
  }
  return 'http://localhost:4000/api/v1';
}

export function RsvpActionCard({
  slug,
  inviteToken,
  invitedGuestName,
  initialStatus = RsvpStatus.PENDING,
  accentColor,
}: RsvpActionCardProps): React.JSX.Element {
  const [guestName, setGuestName] = useState(invitedGuestName || '');
  const [guestPhone, setGuestPhone] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<RsvpStatus>(initialStatus);
  const [submittingStatus, setSubmittingStatus] = useState<RsvpStatus | null>(null);
  const [confirmedName, setConfirmedName] = useState<string | null>(
    initialStatus !== RsvpStatus.PENDING && invitedGuestName ? invitedGuestName : null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const isPersonalized = Boolean(inviteToken && invitedGuestName);

  async function handleSubmit(choice: RsvpStatus.YES | RsvpStatus.NO): Promise<void> {
    setErrorMessage(null);

    if (!isPersonalized && !guestName.trim()) {
      setErrorMessage('Please enter your name before selecting Yes or No.');
      return;
    }

    setSubmittingStatus(choice);
    try {
      const apiBase = resolveBrowserApiBaseUrl();
      const res = await fetch(
        `${apiBase}/events/public/${encodeURIComponent(slug)}/rsvp`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: choice,
            ...(inviteToken ? { inviteToken } : {}),
            ...(guestName.trim() ? { guestName: guestName.trim() } : {}),
            ...(guestPhone.trim() ? { guestPhone: guestPhone.trim() } : {}),
          }),
        },
      );

      if (!res.ok) {
        const errBody = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(errBody.message || 'Unable to save your response right now.');
      }

      const result = (await res.json()) as { guestName: string; status: RsvpStatus };
      setSelectedStatus(result.status);
      setConfirmedName(result.guestName);
    } catch (err) {
      setErrorMessage((err as Error).message);
    } finally {
      setSubmittingStatus(null);
    }
  }

  const icsDownloadHref = `${resolveBrowserApiBaseUrl()}/events/public/${encodeURIComponent(slug)}/ics`;

  return (
    <section
      aria-label="RSVP Response"
      style={{
        backgroundColor: '#ffffff',
        borderRadius: '20px',
        padding: '1.5rem',
        border: '2px solid #e5e7eb',
        boxShadow: '0 8px 20px -6px rgba(15, 23, 42, 0.08)',
      }}
    >
      <div style={{ marginBottom: '1rem' }}>
        <div
          style={{
            fontSize: '0.78rem',
            fontWeight: 800,
            letterSpacing: '0.06em',
            textTransform: 'uppercase',
            color: accentColor,
            marginBottom: '0.35rem',
          }}
        >
          Will You Attend?
        </div>

        {isPersonalized ? (
          <p style={{ margin: 0, fontSize: '1.05rem', color: '#111827', fontWeight: 700 }}>
            Salaam {invitedGuestName}, tap below to confirm your RSVP:
          </p>
        ) : (
          <p style={{ margin: 0, fontSize: '0.95rem', color: '#4b5563' }}>
            Enter your name below and tap <strong>Yes</strong> or <strong>No</strong>.
          </p>
        )}
      </div>

      {!isPersonalized && (
        <div
          style={{
            display: 'grid',
            gap: '0.75rem',
            marginBottom: '1.1rem',
          }}
        >
          <div>
            <label
              htmlFor="guest-name-input"
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#374151',
                marginBottom: '0.3rem',
              }}
            >
              Your Name *
            </label>
            <input
              id="guest-name-input"
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Mufaddal Bhai"
              style={{
                width: '100%',
                padding: '0.75rem 0.9rem',
                borderRadius: '12px',
                border: '1.5px solid #d1d5db',
                fontSize: '0.98rem',
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label
              htmlFor="guest-phone-input"
              style={{
                display: 'block',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#374151',
                marginBottom: '0.3rem',
              }}
            >
              Mobile Number (Optional)
            </label>
            <input
              id="guest-phone-input"
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="e.g. +91 98200 12345"
              style={{
                width: '100%',
                padding: '0.75rem 0.9rem',
                borderRadius: '12px',
                border: '1.5px solid #d1d5db',
                fontSize: '0.98rem',
                outline: 'none',
              }}
            />
          </div>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          style={{
            backgroundColor: '#fef2f2',
            border: '1px solid #fecaca',
            color: '#b91c1c',
            padding: '0.7rem 0.9rem',
            borderRadius: '12px',
            fontSize: '0.88rem',
            fontWeight: 600,
            marginBottom: '1rem',
          }}
        >
          {errorMessage}
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '0.85rem',
        }}
      >
        <button
          type="button"
          disabled={submittingStatus !== null}
          onClick={() => handleSubmit(RsvpStatus.YES)}
          style={{
            padding: '1rem',
            borderRadius: '14px',
            border:
              selectedStatus === RsvpStatus.YES
                ? '2.5px solid #15803d'
                : '2px solid #bbf7d0',
            backgroundColor:
              selectedStatus === RsvpStatus.YES ? '#166534' : '#f0fdf4',
            color: selectedStatus === RsvpStatus.YES ? '#ffffff' : '#166534',
            fontSize: '1.08rem',
            fontWeight: 900,
            cursor: submittingStatus ? 'wait' : 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {submittingStatus === RsvpStatus.YES ? 'Saving...' : '✅ Yes'}
        </button>

        <button
          type="button"
          disabled={submittingStatus !== null}
          onClick={() => handleSubmit(RsvpStatus.NO)}
          style={{
            padding: '1rem',
            borderRadius: '14px',
            border:
              selectedStatus === RsvpStatus.NO
                ? '2.5px solid #b91c1c'
                : '2px solid #fecaca',
            backgroundColor:
              selectedStatus === RsvpStatus.NO ? '#991b1b' : '#fef2f2',
            color: selectedStatus === RsvpStatus.NO ? '#ffffff' : '#991b1b',
            fontSize: '1.08rem',
            fontWeight: 900,
            cursor: submittingStatus ? 'wait' : 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          {submittingStatus === RsvpStatus.NO ? 'Saving...' : '✕ No'}
        </button>
      </div>

      {selectedStatus !== RsvpStatus.PENDING && (
        <div
          style={{
            marginTop: '1.1rem',
            padding: '0.95rem 1rem',
            borderRadius: '14px',
            backgroundColor:
              selectedStatus === RsvpStatus.YES ? '#ecfdf5' : '#f9fafb',
            border:
              selectedStatus === RsvpStatus.YES
                ? '1.5px solid #a7f3d0'
                : '1.5px solid #e5e7eb',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontWeight: 800,
              color: selectedStatus === RsvpStatus.YES ? '#065f46' : '#374151',
              fontSize: '0.95rem',
            }}
          >
            {selectedStatus === RsvpStatus.YES
              ? `Shukran${confirmedName ? `, ${confirmedName}` : ''}! Your RSVP is marked YES.`
              : `Thank you${confirmedName ? `, ${confirmedName}` : ''}. Your RSVP is marked NO.`}
          </p>
          <p style={{ margin: '0.3rem 0 0', fontSize: '0.8rem', color: '#6b7280' }}>
            Plans changed? Tap Yes or No anytime to update your response.
          </p>

          {selectedStatus === RsvpStatus.YES && (
            <a
              href={icsDownloadHref}
              style={{
                display: 'inline-block',
                marginTop: '0.75rem',
                padding: '0.5rem 1rem',
                borderRadius: '999px',
                backgroundColor: '#1b4d3e',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: '0.83rem',
                fontWeight: 700,
              }}
            >
              📅 Add to Phone Calendar (.ics)
            </a>
          )}
        </div>
      )}
    </section>
  );
}
