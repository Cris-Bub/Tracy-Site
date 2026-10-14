import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { hasAdminAccess } from '@/lib/auth';
import AdminClient from './AdminClient';

export const dynamic = 'force-dynamic';

// Access presents the email sign-in screen before this page is reached. Verify
// its signed token here too; no admin HTML is rendered without authentication.
export default async function AdminPage() {
  if (!(await hasAdminAccess(await headers()))) notFound();
  return <AdminClient />;
}
