import React from 'react';
import { QaiyaamTrailRecord } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { QaiyaamManager } from './QaiyaamManager';

export default async function AdminQaiyaamPage(): Promise<React.JSX.Element> {
  const { admin, token } = await requireAdminSession();
  const records = await adminServerFetch<QaiyaamTrailRecord[]>('/admin/qaiyaam', token, []);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">🌙 Qaiyaam Sharif & Noor Trail</h1>
          <p className="admin-page-subtitle">
            Maintain the verified current Qaiyaam Sharif card and chronological Noor Trail history
            with role-enforced verification and full audit tracking.
          </p>
        </div>
      </div>

      <QaiyaamManager initialRecords={records} actorRole={admin.role} actorId={admin.id} />
    </div>
  );
}
