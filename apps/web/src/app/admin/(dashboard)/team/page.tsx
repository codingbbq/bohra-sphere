import React from 'react';
import { AdminUserProfile } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { AdminTeamManager } from './AdminTeamManager';

export default async function AdminTeamPage(): Promise<React.JSX.Element> {
  const { admin, token } = await requireAdminSession('SUPER_ADMIN');
  const accounts = await adminServerFetch<AdminUserProfile[]>('/admin/accounts', token, []);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">🛡️ Admin Accounts & Role Governance</h1>
          <p className="admin-page-subtitle">
            Restricted to <strong>SUPER_ADMIN</strong>. Manage administrator access and enforce
            two-admin approval workflows as your operations team grows.
          </p>
        </div>
      </div>

      <AdminTeamManager initialAccounts={accounts} currentAdminId={admin.id} />
    </div>
  );
}
