import React from 'react';
import { AdminTasbeehItem } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { TasbeehCatalogManager } from './TasbeehCatalogManager';

export default async function AdminTasbeehPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();
  const catalog = await adminServerFetch<AdminTasbeehItem[]>('/admin/tasbeeh', token, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Tasbeeh & Daily Amal Catalog
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Curate occasion-based dhikr presets, verify RTL Arabic script with diacritics, and
          spotlight Today’s Featured Tasbeeh on user Home screens.
        </p>
      </div>

      <TasbeehCatalogManager initialItems={catalog} />
    </div>
  );
}
