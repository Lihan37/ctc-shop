import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { AdminApp } from '@/components/admin/admin-app';
export const dynamic = 'force-dynamic';
export default async function AdminPage() {
  const user = await currentUser();
  if (!user) redirect('/admin/login');
  return <AdminApp user={{ id: user.id, name: user.name, role: user.role }} />;
}
