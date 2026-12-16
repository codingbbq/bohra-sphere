import React from 'react';
import { AdminUserProfile } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { AdminTeamManager } from './AdminTeamManager';

export default async function AdminTeamPage(): Promise<React.JSX.Element> {
  const { admin, token } = await requireAdminSession('SUPER_ADMIN');
  const accounts = await adminServerFetch<AdminUserProfile[]>('/admin/accounts', token, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Admin Accounts & Role Governance
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Restricted to SUPER_ADMIN. Manage administrator access and enforce two-admin approval
          workflows as your operations team grows.
        </p>
      </div>

      <AdminTeamManager initialAccounts={accounts} currentAdminId={admin.id} />
    </div>
  );
}
