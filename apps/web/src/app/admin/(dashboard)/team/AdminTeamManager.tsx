'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, UserPlus } from 'lucide-react';
import { AdminRole, AdminUserProfile } from '@bohra-sphere/shared-types';
import { adminClientRequest } from '../../../../lib/admin-client';
import { cn } from '../../../../lib/cn';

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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Provision New Admin Form */}
        <section className="rounded-xl border border-hairline bg-surface p-5">
          <h2 className="text-lg font-semibold tracking-tight text-ink">
            Provision New Administrator
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Regular ADMIN accounts manage Feature Flags, Calendar, Ziyarat, and Tasbeeh, while
            Qaiyaam Sharif submissions require second-admin approval.
          </p>

          <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                Display Name *
              </label>
              <input
                type="text"
                required
                className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Mufaddal Bhai (Moderator)"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                Email Address *
              </label>
              <input
                type="email"
                required
                className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="moderator@bohrasphere.com"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                Initial Password (min 8 chars) *
              </label>
              <input
                type="password"
                required
                minLength={8}
                className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">
                Role
              </label>
              <select
                className="min-h-touch w-full rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
              >
                <option value="ADMIN">ADMIN (Standard Operations + 2-Admin Qaiyaam Queue)</option>
                <option value="SUPER_ADMIN">SUPER_ADMIN (Full Governance + Direct Publish)</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={creating}
              className="mt-1 inline-flex min-h-touch items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-50"
            >
              <UserPlus size={18} />
              <span>{creating ? 'Creating...' : 'Create Admin Account'}</span>
            </button>
          </form>
        </section>

        {/* Accounts List */}
        <section className="overflow-hidden rounded-xl border border-hairline bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-hairline bg-canvas text-xs font-medium uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Active</th>
                  <th className="px-4 py-3">Last Login</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {accounts.map((acc) => {
                  const isSelf = acc.id === currentAdminId;
                  return (
                    <tr
                      key={acc.id}
                      className={cn('hover:bg-canvas/60', !acc.isActive && 'opacity-55')}
                    >
                      <td className="px-4 py-3.5 align-top">
                        <div className="font-medium text-ink">
                          {acc.displayName} {isSelf ? '(You)' : ''}
                        </div>
                        <div className="mt-0.5 text-xs text-muted">{acc.email}</div>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <select
                          aria-label={`Role for ${acc.email}`}
                          disabled={isSelf || busyId === acc.id}
                          className="min-h-touch rounded-lg border border-hairline bg-surface px-2.5 py-1.5 text-xs font-medium text-ink focus:border-brand focus:outline-none disabled:opacity-50"
                          value={acc.role}
                          onChange={(e) =>
                            void handlePatch(acc, { role: e.target.value as AdminRole })
                          }
                        >
                          <option value="ADMIN">ADMIN</option>
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                        </select>
                      </td>

                      <td className="px-4 py-3.5 align-top">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={acc.isActive}
                          aria-label={`Active status for ${acc.email}`}
                          disabled={isSelf || busyId === acc.id}
                          onClick={() => void handlePatch(acc, { isActive: !acc.isActive })}
                          className={cn(
                            'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors disabled:opacity-40',
                            acc.isActive ? 'bg-brand' : 'bg-slate-300',
                          )}
                        >
                          <span
                            className={cn(
                              'h-5 w-5 rounded-full bg-surface transition-transform',
                              acc.isActive ? 'translate-x-5' : 'translate-x-0',
                            )}
                          />
                        </button>
                      </td>

                      <td className="px-4 py-3.5 align-top text-xs text-muted tabular-nums">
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
