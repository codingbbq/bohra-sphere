import React from 'react';
import { AdminZiyaratSiteItem } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { ZiyaratSitesManager } from './ZiyaratSitesManager';

export default async function AdminZiyaratPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();
  const sites = await adminServerFetch<AdminZiyaratSiteItem[]>('/admin/ziyarat-sites', token, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Ziyarat Directory & Safar Passport
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Manage global Dawoodi Bohra Ziyarat locations, interactive GPS geofences, Noor Points
          rewards, and automatic Urus synchronization with Safar Passport protection.
        </p>
      </div>

      <ZiyaratSitesManager initialSites={sites} />
    </div>
  );
}
