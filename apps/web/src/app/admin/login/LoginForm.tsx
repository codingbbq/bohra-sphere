'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Props {
  nextPath: string;
  initialError?: string;
}

export function LoginForm({ nextPath, initialError }: Props): React.JSX.Element {
  const router = useRouter();
  const [email, setEmail] = useState('admin@bohrasphere.com');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError === 'session_expired'
      ? 'Your admin session expired. Please sign in again.'
      : initialError === 'api_unreachable'
        ? 'Could not reach the Bohra Sphere API server on port 4000.'
        : null,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(data.error || 'Authentication failed.');
        setLoading(false);
        return;
      }

      router.push(nextPath.startsWith('/admin') ? nextPath : '/admin');
      router.refresh();
    } catch {
      setError('Network error while signing in.');
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {error && (
        <div role="alert" className="admin-alert admin-alert-error" style={{ marginBottom: 0 }}>
          {error}
        </div>
      )}

      <div>
        <label htmlFor="admin-email" className="admin-label">
          Admin Email
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          className="admin-input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@bohrasphere.com"
        />
      </div>

      <div>
        <label htmlFor="admin-password" className="admin-label">
          Password
        </label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          className="admin-input"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Enter your admin password"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="admin-btn admin-btn-primary"
        style={{ padding: '0.75rem 1.2rem', fontSize: '0.95rem', marginTop: '0.35rem' }}
      >
        {loading ? 'Signing in...' : 'Sign In to Admin Portal'}
      </button>
    </form>
  );
}
