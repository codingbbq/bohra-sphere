import React from 'react';
import {
  AdminMiqaatItem,
  AdminTasbeehItem,
  AdminZiyaratSiteItem,
} from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { CalendarMiqaatsManager } from './CalendarMiqaatsManager';

export default async function AdminCalendarPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();

  const [miqaats, tasbeehs, ziyarats] = await Promise.all([
    adminServerFetch<AdminMiqaatItem[]>('/admin/miqaats', token, []),
    adminServerFetch<AdminTasbeehItem[]>('/admin/tasbeeh', token, []),
    adminServerFetch<AdminZiyaratSiteItem[]>('/admin/ziyarat-sites', token, []),
  ]);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">🗓️ Fatemi Calendar & Miqaats Manager</h1>
          <p className="admin-page-subtitle">
            Track upcoming Misri observances in advance, enrich days with public historical & Amal
            guidance, attach private admin preparation notes, and show or hide any day live.
          </p>
        </div>
      </div>

      <CalendarMiqaatsManager
        initialMiqaats={miqaats}
        tasbeehOptions={tasbeehs}
        ziyaratOptions={ziyarats}
      />
    </div>
  );
}
