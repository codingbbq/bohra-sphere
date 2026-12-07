'use client';

import React, { useMemo, useState } from 'react';
import { AdminAuditLogItem, AuditEntityType } from '@bohra-sphere/shared-types';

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
    <div>
      <div
        className="admin-card"
        style={{
          marginBottom: '1.25rem',
          display: 'flex',
          gap: '0.75rem',
          flexWrap: 'wrap',
          alignItems: 'center',
        }}
      >
        <input
          type="search"
          className="admin-input"
          style={{ flex: '1 1 260px' }}
          placeholder="Search summary, admin email, or action code..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          aria-label="Filter audit logs by module"
          className="admin-select"
          style={{ width: 'auto', minWidth: '200px' }}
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

      <section className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Actor</th>
                <th>Module / Action</th>
                <th>Summary</th>
                <th style={{ textAlign: 'right' }}>Snapshot</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748b' }}>
                    No audit trail entries match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id}>
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem', color: '#475569' }}>
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{log.adminEmail}</div>
                      <span
                        className={`admin-badge ${
                          log.adminRole === 'SUPER_ADMIN' ? 'badge-amber' : 'badge-green'
                        }`}
                      >
                        {log.adminRole}
                      </span>
                    </td>
                    <td>
                      <span className="admin-badge badge-cyan">{log.entityType}</span>
                      <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: '0.2rem' }}>
                        {log.action}
                      </div>
                    </td>
                    <td style={{ fontWeight: 600, color: '#0f172a' }}>{log.summary}</td>
                    <td style={{ textAlign: 'right' }}>
                      {(log.beforeSnapshot || log.afterSnapshot) && (
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="admin-btn admin-btn-secondary"
                          style={{ padding: '0.32rem 0.65rem', fontSize: '0.76rem' }}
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
        <div className="admin-backdrop admin-modal-center" role="dialog" aria-modal="true">
          <div className="admin-dialog" style={{ maxWidth: '780px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '0.85rem',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: '1.12rem', fontWeight: 800 }}>
                  {selectedLog.action}
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                  {selectedLog.adminEmail} · {new Date(selectedLog.createdAt).toLocaleString()}
                </div>
              </div>
              <button
                type="button"
                className="admin-btn admin-btn-secondary"
                onClick={() => setSelectedLog(null)}
              >
                ✕ Close
              </button>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '0.85rem',
                maxHeight: '420px',
                overflowY: 'auto',
              }}
            >
              <div>
                <div className="admin-label">Before Snapshot</div>
                <pre
                  style={{
                    backgroundColor: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontSize: '0.75rem',
                    overflowX: 'auto',
                    margin: 0,
                  }}
                >
                  {selectedLog.beforeSnapshot
                    ? JSON.stringify(selectedLog.beforeSnapshot, null, 2)
                    : '(Created new record)'}
                </pre>
              </div>
              <div>
                <div className="admin-label">After Snapshot</div>
                <pre
                  style={{
                    backgroundColor: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    borderRadius: '8px',
                    padding: '0.75rem',
                    fontSize: '0.75rem',
                    overflowX: 'auto',
                    margin: 0,
                  }}
                >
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
