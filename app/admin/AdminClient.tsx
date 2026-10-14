'use client';

import { AdminProvider } from './store';
import Panel from './Panel';

export default function AdminClient() {
  return (
    <div className="sh-admin-root">
      <AdminProvider>
        <Panel />
      </AdminProvider>
    </div>
  );
}
