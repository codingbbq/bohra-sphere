'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminRole, AdminUserProfile } from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';

interface Props {
  initialAccounts: AdminUserProfile[];
  currentAdminId: string;
}

export function AdminTeamManager({ initialAccounts, currentAdminId }: Props): React.JSX.Element {
  const router = useRouter();
  const [accounts, setAccounts] = useState<AdminUserProfile[]>(initialAccounts);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminRole>('ADMIN');
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null,
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const created = await adminClientRequest<AdminUserProfile>('admin/accounts', {
        method: 'POST',
        body: {
          email: email.trim(),
          displayName: displayName.trim(),
          password,
          role,
        },
      });
      setAccounts((prev) => [...prev, created]);
      setEmail('');
      setDisplayName('');
      setPassword('');
      setRole('ADMIN');
      setFeedback({
        type: 'success',
        text: `Created ${created.role} account for ${created.email}.`,
      });
      router.refresh();
    } catch (err) {
      setFeedback({ type: 'error', text: (err as Error).message });
    } finally {
      setCreating(false);
    }
  };

  const handlePatch = async (
    account: AdminUserProfile,
    body: { isActive?: boolean; role?: AdminRole },
  ) => {
    setBusyId(account.id);
    setFeedback(null);
    try {
      const updated = await adminClientRequest<AdminUserProfile>(`admin/accounts/${account.id}`, {
        method: 'PATCH',
        body,
      });
      setAccounts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setFeedback({
        type: 'success',
        text: `Updated ${updated.email} (${updated.role} · ${updated.isActive ? 'Active' : 'Deactivated'}).`,
      });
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '1.25rem',
        }}
      >
        {/* Create New Admin Form */}
        <section className="admin-card">
          <h3 style={{ margin: '0 0 0.3rem', fontSize: '1.08rem', fontWeight: 800 }}>
            Provision New Administrator
          </h3>
          <p style={{ margin: '0 0 1rem', fontSize: '0.82rem', color: '#64748b' }}>
            Regular <strong>ADMIN</strong> accounts can manage Feature Flags, Calendar, Ziyarat, and
            Tasbeeh, while Qaiyaam Sharif submissions require second-admin approval.
          </p>

          <form
            onSubmit={handleCreate}
            style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}
          >
            <div>
              <label className="admin-label">Display Name *</label>
              <input
                type="text"
                required
                className="admin-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Mufaddal Bhai (Moderator)"
              />
            </div>

            <div>
              <label className="admin-label">Email Address *</label>
              <input
                type="email"
                required
                className="admin-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="moderator@bohrasphere.com"
              />
            </div>

            <div>
              <label className="admin-label">Initial Password (min 8 chars) *</label>
              <input
                type="password"
                required
                minLength={8}
                className="admin-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              <label className="admin-label">Role</label>
              <select
                className="admin-select"
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
              >
                <option value="ADMIN">ADMIN (Standard Operations + 2-Admin Qaiyaam Queue)</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN (Full Governance + Direct Publish)</option>
              </select>
            </div>

            <button type="submit" disabled={creating} className="admin-btn admin-btn-primary">
              {creating ? 'Creating...' : 'Create Admin Account'}
            </button>
          </form>
        </section>

        {/* Accounts List */}
        <section className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Administrator</th>
                  <th>Role</th>
                  <th>Active</th>
                  <th>Last Login</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((acc) => {
                  const isSelf = acc.id === currentAdminId;
                  return (
                    <tr key={acc.id} style={{ opacity: acc.isActive ? 1 : 0.55 }}>
                      <td>
                        <div style={{ fontWeight: 800 }}>
                          {acc.displayName} {isSelf ? '(You)' : ''}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#64748b' }}>{acc.email}</div>
                      </td>

                      <td>
                        <select
                          aria-label={`Role for ${acc.email}`}
                          disabled={isSelf || busyId === acc.id}
                          className="admin-select"
                          style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem', width: 'auto' }}
                          value={acc.role}
                          onChange={(e) =>
                            void handlePatch(acc, { role: e.target.value as AdminRole })
                          }
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        </select>
                      </td>

                      <td>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={acc.isActive}
                          aria-label={`Active status for ${acc.email}`}
                          disabled={isSelf || busyId === acc.id}
                          onClick={() => void handlePatch(acc, { isActive: !acc.isActive })}
                          className={`admin-switch ${
                            acc.isActive ? 'admin-switch-on' : 'admin-switch-off'
                          }`}
                        >
                          <span className="admin-switch-knob" />
                        </button>
                      </td>

                      <td style={{ fontSize: '0.78rem', color: '#64748b' }}>
                        {acc.lastLoginAt ? new Date(acc.lastLoginAt).toLocaleString() : 'Never'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
