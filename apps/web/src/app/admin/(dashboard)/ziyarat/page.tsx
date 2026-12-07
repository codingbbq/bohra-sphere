import React from 'react';
import { AdminZiyaratSiteItem } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { ZiyaratSitesManager } from './ZiyaratSitesManager';

export default async function AdminZiyaratPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();
  const sites = await adminServerFetch<AdminZiyaratSiteItem[]>('/admin/ziyarat-sites', token, []);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">🕌 Ziyarat Directory & Safar Passport CRUD</h1>
          <p className="admin-page-subtitle">
            Manage global Dawoodi Bohra Ziyarat locations, interactive GPS geofences, Noor Points
            rewards, and automatic Urus synchronization with user Safar Passport protection.
          </p>
        </div>
      </div>

      <ZiyaratSitesManager initialSites={sites} />
    </div>
  );
}
