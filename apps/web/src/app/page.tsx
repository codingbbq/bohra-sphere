import React from 'react';

export default function HomePage(): React.JSX.Element {
  return (
    <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <header
        style={{
          backgroundColor: '#1b4d3e',
          color: '#ffffff',
          padding: '1.2rem 2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              backgroundColor: '#f4a261',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 'bold',
              color: '#1b4d3e',
            }}
          >
            BS
          </div>
          <span style={{ fontSize: '1.3rem', fontWeight: 800, letterSpacing: '0.5px' }}>
            BOHRA SPHERE
          </span>
        </div>
        <nav style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <a
            href="/admin"
            style={{
              color: '#d8f3dc',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '0.95rem',
            }}
          >
            Admin Portal
          </a>
          <button
            style={{
              backgroundColor: '#f4a261',
              color: '#1b4d3e',
              border: 'none',
              borderRadius: '999px',
              padding: '0.6rem 1.25rem',
              fontWeight: 700,
              cursor: 'pointer',
              boxShadow: '0 3px 0 #b26a29',
            }}
          >
            Download App
          </button>
        </nav>
      </header>

      {/* Hero Section */}
      <section
        style={{
          padding: '5rem 2rem',
          textAlign: 'center',
          maxWidth: '900px',
          margin: '0 auto',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            backgroundColor: '#d8f3dc',
            color: '#1b4d3e',
            padding: '0.35rem 1rem',
            borderRadius: '999px',
            fontWeight: 700,
            fontSize: '0.85rem',
            marginBottom: '1.5rem',
          }}
        >
          THE DAWOODI BOHRA COMMUNITY SUPER-APP
        </div>
        <h1
          style={{
            fontSize: '3.2rem',
            fontWeight: 900,
            color: '#1b4d3e',
            lineHeight: 1.15,
            marginBottom: '1.5rem',
          }}
        >
          Daily Worship, Spiritual Memory & Community in One Place
        </h1>
        <p
          style={{
            fontSize: '1.25rem',
            color: '#4b5563',
            lineHeight: 1.6,
            maxWidth: '720px',
            margin: '0 auto 2.5rem',
          }}
        >
          Accurate Fatemi prayer calculations, browsable tasbeeh catalog with daily streaks,
          Moula Deedar journaling, and Safar Passport for global ziarat pilgrimages.
        </p>

        {/* Feature Cards Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '1.5rem',
            marginTop: '3rem',
            textAlign: 'left',
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '2rem',
              borderRadius: '20px',
              border: '2px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            }}
          >
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>🕌</div>
            <h3 style={{ margin: '0 0 0.5rem', color: '#1b4d3e', fontWeight: 800 }}>
              Fatemi Namaz Times
            </h3>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem', lineHeight: 1.5 }}>
              Dual Hijri & Gregorian calendars pre-loaded with Urus and Milad dates.
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '2rem',
              borderRadius: '20px',
              border: '2px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            }}
          >
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>📿</div>
            <h3 style={{ margin: '0 0 0.5rem', color: '#1b4d3e', fontWeight: 800 }}>
              Tasbeeh & Streaks
            </h3>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem', lineHeight: 1.5 }}>
              Tactile counters with daily habit heatmaps, Noor Points, and occasion recommendations.
            </p>
          </div>

          <div
            style={{
              backgroundColor: '#ffffff',
              padding: '2rem',
              borderRadius: '20px',
              border: '2px solid #e5e7eb',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
            }}
          >
            <div style={{ fontSize: '2rem', marginBottom: '0.75rem' }}>📖</div>
            <h3 style={{ margin: '0 0 0.5rem', color: '#1b4d3e', fontWeight: 800 }}>
              Moula Deedar Journal
            </h3>
            <p style={{ margin: 0, color: '#6b7280', fontSize: '0.95rem', lineHeight: 1.5 }}>
              Private timeline of every blessed Deedar with voice memory notes and anniversary prompts.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          marginTop: 'auto',
          borderTop: '1px solid #e5e7eb',
          padding: '2rem',
          textAlign: 'center',
          color: '#9ca3af',
          fontSize: '0.9rem',
        }}
      >
        © {new Date().getFullYear()} Bohra Sphere. All rights reserved.
      </footer>
    </main>
  );
}
