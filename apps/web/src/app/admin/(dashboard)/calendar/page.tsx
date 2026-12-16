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
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Fatemi Calendar & Miqaats
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Track upcoming Misri observances in advance, enrich days with public historical and Amal
          guidance, attach private admin notes, and show or hide any day live.
        </p>
      </div>

      <CalendarMiqaatsManager
        initialMiqaats={miqaats}
        tasbeehOptions={tasbeehs}
        ziyaratOptions={ziyarats}
      />
    </div>
  );
}
