'use client';

import React, { useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import { AdminAuditLogItem, AuditEntityType } from '@bohra-sphere/shared-types';
import { cn } from '../../../../lib/cn';

interface Props {
  initialLogs: AdminAuditLogItem[];
}

const ENTITY_TYPES: Array<'ALL' | AuditEntityType> = [
  'ALL',
  'FEATURE_FLAG',
  'MIQAAT',
  'ZIYARAT_SITE',
  'QAIYAAM',
  'TASBEEH',
  'ADMIN_ACCOUNT',
  'ADMIN_AUTH',
];

export function AuditLogsViewer({ initialLogs }: Props): React.JSX.Element {
  const [entityFilter, setEntityFilter] = useState<'ALL' | AuditEntityType>('ALL');
  const [search, setSearch] = useState('');
  const [selectedLog, setSelectedLog] = useState<AdminAuditLogItem | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return initialLogs.filter((log) => {
      if (entityFilter !== 'ALL' && log.entityType !== entityFilter) return false;
      if (q) {
        const hay = `${log.summary} ${log.adminEmail} ${log.action} ${log.entityId ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [initialLogs, entityFilter, search]);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-hairline bg-surface p-4">
        <div className="relative min-w-60 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
          />
          <input
            type="search"
            className="min-h-touch w-full rounded-lg border border-hairline bg-surface py-2 pl-9 pr-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
            placeholder="Search summary, admin email, or action code..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter audit logs by module"
          className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value as 'ALL' | AuditEntityType)}
        >
          {ENTITY_TYPES.map((et) => (
            <option key={et} value={et}>
              {et === 'ALL' ? 'All Entity Types' : et}
            </option>
          ))}
        </select>
      </div>

      <section className="overflow-hidden rounded-xl border border-hairline bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-hairline bg-canvas text-xs font-medium uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Actor</th>
                <th className="px-4 py-3">Module / Action</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3 text-right">Snapshot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-muted">
                    No audit trail entries match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-canvas/60">
                    <td className="whitespace-nowrap px-4 py-3.5 align-top text-xs text-muted tabular-nums">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-medium text-ink">{log.adminEmail}</div>
                      <span
                        className={cn(
                          'mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-medium',
                          log.adminRole === 'SUPER_ADMIN'
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-800',
                        )}
                      >
                        {log.adminRole}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {log.entityType}
                      </span>
                      <div className="mt-1 text-xs text-muted">{log.action}</div>
                    </td>
                    <td className="px-4 py-3.5 align-top font-medium text-ink">{log.summary}</td>
                    <td className="px-4 py-3.5 text-right align-top">
                      {(log.beforeSnapshot || log.afterSnapshot) && (
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="min-h-touch rounded-lg border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-canvas"
                        >
                          Inspect Diff
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedLog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl rounded-xl border border-hairline bg-surface p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold tracking-tight text-ink">
                  {selectedLog.action}
                </h3>
                <p className="text-xs text-muted tabular-nums">
                  {selectedLog.adminEmail} · {new Date(selectedLog.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-lg border border-hairline bg-surface text-muted hover:bg-canvas hover:text-ink"
                onClick={() => setSelectedLog(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid max-h-96 grid-cols-1 gap-4 overflow-y-auto sm:grid-cols-2">
              <div>
                <div className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted">
                  Before Snapshot
                </div>
                <pre className="overflow-x-auto rounded-lg border border-hairline bg-canvas p-3 text-xs text-ink">
                  {selectedLog.beforeSnapshot
                    ? JSON.stringify(selectedLog.beforeSnapshot, null, 2)
                    : '(Created new record)'}
                </pre>
              </div>
              <div>
                <div className="mb-1.5 text-xs font-medium uppercase tracking-wider text-muted">
                  After Snapshot
                </div>
                <pre className="overflow-x-auto rounded-lg border border-hairline bg-canvas p-3 text-xs text-ink">
                  {selectedLog.afterSnapshot
                    ? JSON.stringify(selectedLog.afterSnapshot, null, 2)
                    : '(Deleted record)'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
