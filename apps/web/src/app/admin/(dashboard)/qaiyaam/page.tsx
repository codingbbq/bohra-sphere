import React from 'react';
import { QaiyaamTrailRecord } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { QaiyaamManager } from './QaiyaamManager';

export default async function AdminQaiyaamPage(): Promise<React.JSX.Element> {
  const { admin, token } = await requireAdminSession();
  const records = await adminServerFetch<QaiyaamTrailRecord[]>('/admin/qaiyaam', token, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Qaiyaam Sharif & Noor Trail
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Maintain the verified current Qaiyaam Sharif card and chronological Noor Trail history
          with role-enforced verification and full audit tracking.
        </p>
      </div>

      <QaiyaamManager initialRecords={records} actorRole={admin.role} actorId={admin.id} />
    </div>
  );
}
