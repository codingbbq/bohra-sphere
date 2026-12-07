import React from 'react';
import '../admin.css';
import { LoginForm } from './LoginForm';

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}): Promise<React.JSX.Element> {
  const params = await searchParams;
  const nextPath = params.next || '/admin';

  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem 1.25rem',
        background: 'linear-gradient(155deg, #1b4d3e 0%, #0f172a 100%)',
      }}
    >
      <section
        className="admin-card"
        style={{
          width: '100%',
          maxWidth: '430px',
          padding: '2.25rem 2rem',
          borderRadius: '18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.25rem' }}>
          <div className="admin-brand-mark">BS</div>
          <div>
            <div style={{ fontWeight: 900, fontSize: '1.1rem', color: '#1b4d3e' }}>
              BOHRA SPHERE
            </div>
            <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748b' }}>
              Dawat Operations & Governance Portal
            </div>
          </div>
        </div>

        <h1 style={{ margin: '0 0 0.4rem', fontSize: '1.45rem', fontWeight: 800, color: '#0f172a' }}>
          Administrator Sign In
        </h1>
        <p style={{ margin: '0 0 1.5rem', fontSize: '0.9rem', color: '#475569', lineHeight: 1.5 }}>
          Restricted to authorized community administrators. Every session and configuration change
          is recorded in the audit log.
        </p>

        <LoginForm nextPath={nextPath} initialError={params.error} />

        <div
          style={{
            marginTop: '1.5rem',
            paddingTop: '1rem',
            borderTop: '1px solid #e2e8f0',
            fontSize: '0.78rem',
            color: '#64748b',
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>Default dev seed: admin@bohrasphere.com</span>
          <a href="/" style={{ color: '#1b4d3e', fontWeight: 700, textDecoration: 'none' }}>
            Public Site →
          </a>
        </div>
      </section>
    </main>
  );
}
