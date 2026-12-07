import React from 'react';
import { AdminAuditLogItem } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { AuditLogsViewer } from './AuditLogsViewer';

export default async function AdminAuditLogsPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();
  const logs = await adminServerFetch<AdminAuditLogItem[]>(
    '/admin/audit-logs?limit=100',
    token,
    [],
  );

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">📜 Immutable Admin Audit Trail</h1>
          <p className="admin-page-subtitle">
            Complete chronological history of every administrative login, feature flag flip,
            calendar change, Ziyarat edit, and Qaiyaam Sharif verification.
          </p>
        </div>
      </div>

      <AuditLogsViewer initialLogs={logs} />
    </div>
  );
}
