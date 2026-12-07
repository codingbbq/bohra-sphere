import React from 'react';
import { FeatureFlagItem } from '@bohra-sphere/shared-types';
import { adminServerFetch, requireAdminSession } from '../../../../lib/admin-server';
import { FeatureFlagsManager } from './FeatureFlagsManager';

export default async function AdminFeatureFlagsPage(): Promise<React.JSX.Element> {
  const { token } = await requireAdminSession();
  const flags = await adminServerFetch<FeatureFlagItem[]>('/admin/feature-flags', token, []);

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">🎛️ Feature Flags & UI Visibility</h1>
          <p className="admin-page-subtitle">
            Show, hide, or stage modules in <strong>Admin Preview</strong> across Mobile & Web
            without shipping a new app binary. Sign into Admin Mode in the Mobile Account Sheet to
            test preview modules on your device.
          </p>
        </div>
      </div>

      <FeatureFlagsManager initialFlags={flags} />
    </div>
  );
}
