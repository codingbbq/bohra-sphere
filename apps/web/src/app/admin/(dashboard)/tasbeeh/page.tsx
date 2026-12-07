import React from 'react';
import { AdminTasbeehItem } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { TasbeehCatalogManager } from './TasbeehCatalogManager';

export default async function AdminTasbeehPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();
  const catalog = await adminServerFetch<AdminTasbeehItem[]>('/admin/tasbeeh', token, []);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">📿 Tasbeeh & Daily Amal Catalog</h1>
          <p className="admin-page-subtitle">
            Curate occasion-based dhikr presets, verify RTL Arabic script with diacritics, and
            spotlight Today’s Featured Tasbeeh on user Home screens.
          </p>
        </div>
      </div>

      <TasbeehCatalogManager initialItems={catalog} />
    </div>
  );
}
