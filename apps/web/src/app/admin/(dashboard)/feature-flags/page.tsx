import React from 'react';
import { FeatureFlagItem } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { FeatureFlagsManager } from './FeatureFlagsManager';

export default async function AdminFeatureFlagsPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();
  const flags = await adminServerFetch<FeatureFlagItem[]>('/admin/feature-flags', token, []);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">
          Feature Flags & UI Visibility
        </h1>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Show, hide, or stage modules in Admin Preview across Mobile and Web without shipping a
          new app binary.
        </p>
      </div>

      <FeatureFlagsManager initialFlags={flags} />
    </div>
  );
}
