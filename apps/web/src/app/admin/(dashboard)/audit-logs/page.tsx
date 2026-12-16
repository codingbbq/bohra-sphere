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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Immutable Admin Audit Trail
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Complete chronological history of every administrative login, feature flag flip,
          calendar change, Ziyarat edit, and Qaiyaam Sharif verification.
        </p>
      </div>

      <AuditLogsViewer initialLogs={logs} />
    </div>
  );
}
