import React from 'react';
import type { Metadata } from 'next';
import {
  EVENT_OCCASION_META,
  EventOccasionType,
  PublicEventCardResponse,
} from '@bohra-sphere/shared-types';
import { RsvpActionCard } from './RsvpActionCard';

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}

function getServerApiBaseUrl(): string {
  return (
    process.env.API_INTERNAL_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    'http://localhost:4000/api/v1'
  ).replace(/\/$/, '');
}

async function fetchPublicEvent(
  slug: string,
  inviteToken?: string,
): Promise<PublicEventCardResponse | null> {
  const apiBase = getServerApiBaseUrl();
  const query = inviteToken ? `?t=${encodeURIComponent(inviteToken)}` : '';
  try {
    const res = await fetch(
      `${apiBase}/events/public/${encodeURIComponent(slug)}${query}`,
      { cache: 'no-store' },
    );
    if (!res.ok) return null;
    return (await res.json()) as PublicEventCardResponse;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const event = await fetchPublicEvent(slug);

  if (!event) {
    return {
      title: 'Event Invitation · Bohra Sphere',
      robots: { index: false, follow: false },
    };
  }

  const meta =
    EVENT_OCCASION_META[event.occasionType] ||
    EVENT_OCCASION_META[EventOccasionType.GATHERING];
  const description = `${event.hostName} invites you on ${event.gregorianFormatted} (${event.hijriFormatted}) at ${event.startTime} · ${event.venueAddress}. Tap to view map & RSVP Yes/No.`;

  return {
    title: `${meta.icon} ${event.title} — RSVP`,
    description,
    robots: { index: false, follow: false },
    openGraph: {
      title: `${meta.icon} ${event.title}`,
      description,
      type: 'website',
      siteName: 'Bohra Sphere Invitations',
    },
  };
}

export default async function PublicEventRsvpPage({
  params,
  searchParams,
}: PageProps): Promise<React.JSX.Element> {
  const { slug } = await params;
  const { t: inviteToken } = await searchParams;
  const event = await fetchPublicEvent(slug, inviteToken);

  if (!event) {
    return (
      <main
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '1.5rem',
          backgroundColor: '#f6f7f6',
        }}
      >
        <section
          style={{
            maxWidth: '440px',
            width: '100%',
            backgroundColor: '#ffffff',
            padding: '2rem',
            borderRadius: '22px',
            border: '2px solid #e5e7eb',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>✉️</div>
          <h1 style={{ margin: '0 0 0.5rem', color: '#1b4d3e', fontSize: '1.4rem' }}>
            Invitation Unavailable
          </h1>
          <p style={{ margin: 0, color: '#6b7280', lineHeight: 1.5, fontSize: '0.95rem' }}>
            This event link could not be found, or the Bohra Sphere API server is offline.
          </p>
        </section>
      </main>
    );
  }

  const occasionMeta =
    EVENT_OCCASION_META[event.occasionType] ||
    EVENT_OCCASION_META[EventOccasionType.GATHERING];
  const embedMapSrc = `https://maps.google.com/maps?q=${encodeURIComponent(event.venueAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`;

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#f6f7f6',
        padding: '1.25rem 1rem 3rem',
      }}
    >
      <div style={{ maxWidth: '540px', margin: '0 auto', display: 'grid', gap: '1rem' }}>
        {/* Brand Bar */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.25rem 0.25rem',
          }}
        >
          <a
            href="/"
            style={{
              textDecoration: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <span
              style={{
                width: '30px',
                height: '30px',
                borderRadius: '50%',
                backgroundColor: '#1b4d3e',
                color: '#f4a261',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 900,
                fontSize: '0.78rem',
              }}
            >
              BS
            </span>
            <span
              style={{
                fontWeight: 800,
                fontSize: '0.92rem',
                color: '#1b4d3e',
                letterSpacing: '0.03em',
              }}
            >
              BOHRA SPHERE
            </span>
          </a>

          <span
            style={{
              backgroundColor: occasionMeta.accentBg,
              color: occasionMeta.colorHex,
              padding: '0.3rem 0.75rem',
              borderRadius: '999px',
              fontSize: '0.76rem',
              fontWeight: 800,
            }}
          >
            {occasionMeta.icon} {occasionMeta.label}
          </span>
        </header>

        {/* Hero Invitation Card */}
        <section
          style={{
            backgroundColor: '#ffffff',
            borderRadius: '24px',
            overflow: 'hidden',
            border: `2px solid ${occasionMeta.borderHex}`,
            boxShadow: '0 10px 25px -8px rgba(15, 23, 42, 0.1)',
          }}
        >
          <div
            style={{
              backgroundColor: occasionMeta.colorHex,
              color: '#ffffff',
              padding: '1.75rem 1.5rem',
            }}
          >
            <div
              style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                opacity: 0.88,
                marginBottom: '0.45rem',
              }}
            >
              Hosted by {event.hostName}
            </div>
            <h1
              style={{
                margin: 0,
                fontSize: '1.65rem',
                fontWeight: 900,
                lineHeight: 1.22,
              }}
            >
              {event.title}
            </h1>
          </div>

          <div style={{ padding: '1.4rem 1.5rem', display: 'grid', gap: '1rem' }}>
            {/* Date & Time Row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.85rem',
                padding: '0.9rem 1rem',
                backgroundColor: '#f8fafc',
                borderRadius: '14px',
                border: '1px solid #e2e8f0',
              }}
            >
              <span style={{ fontSize: '1.4rem' }} aria-hidden="true">
                🗓️
              </span>
              <div>
                <div style={{ fontWeight: 800, color: '#0f172a', fontSize: '0.98rem' }}>
                  {event.gregorianFormatted}
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    color: occasionMeta.colorHex,
                    fontSize: '0.86rem',
                    marginTop: '0.15rem',
                  }}
                >
                  {event.hijriFormatted}
                </div>
                <div
                  style={{
                    color: '#475569',
                    fontSize: '0.88rem',
                    fontWeight: 600,
                    marginTop: '0.25rem',
                  }}
                >
                  🕖{' '}
                  {event.endTime
                    ? `${event.startTime} – ${event.endTime}`
                    : event.startTime}
                </div>
              </div>
            </div>

            {event.notes && (
              <div
                style={{
                  padding: '0.9rem 1rem',
                  backgroundColor: '#fffbeb',
                  borderRadius: '14px',
                  border: '1px solid #fde68a',
                  color: '#78350f',
                  fontSize: '0.92rem',
                  lineHeight: 1.5,
                }}
              >
                <strong style={{ display: 'block', marginBottom: '0.2rem' }}>
                  Host Note
                </strong>
                {event.notes}
              </div>
            )}

            {/* Venue & Map Section */}
            <div
              style={{
                borderRadius: '16px',
                border: '1.5px solid #e5e7eb',
                overflow: 'hidden',
              }}
            >
              <div style={{ padding: '1rem' }}>
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: '#6b7280',
                    marginBottom: '0.25rem',
                  }}
                >
                  📍 Venue Location
                </div>
                <div
                  style={{
                    fontWeight: 700,
                    color: '#111827',
                    fontSize: '0.96rem',
                    lineHeight: 1.45,
                  }}
                >
                  {event.venueAddress}
                </div>
                <a
                  href={event.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.4rem',
                    marginTop: '0.7rem',
                    padding: '0.55rem 1rem',
                    borderRadius: '10px',
                    backgroundColor: '#0f172a',
                    color: '#ffffff',
                    textDecoration: 'none',
                    fontSize: '0.85rem',
                    fontWeight: 700,
                  }}
                >
                  🗺️ Open in Google Maps ↗
                </a>
              </div>

              <div style={{ height: '190px', width: '100%', backgroundColor: '#e5e7eb' }}>
                <iframe
                  title={`Map for ${event.venueAddress}`}
                  src={embedMapSrc}
                  width="100%"
                  height="190"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  style={{ border: 0, display: 'block' }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Yes / No RSVP Card */}
        <RsvpActionCard
          slug={event.slug}
          inviteToken={inviteToken}
          invitedGuestName={event.invitedGuest?.name}
          initialStatus={event.invitedGuest?.rsvpStatus}
          accentColor={occasionMeta.colorHex}
        />

        <footer
          style={{
            textAlign: 'center',
            fontSize: '0.8rem',
            color: '#9ca3af',
            paddingTop: '0.5rem',
          }}
        >
          Sent with Bohra Sphere · Community Events & Invitations
        </footer>
      </div>
    </main>
  );
}
