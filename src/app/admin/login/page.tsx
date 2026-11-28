import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { LoginForm } from '@/components/admin/login-form';
import { settings } from '@/lib/content';
export const dynamic = 'force-dynamic';
export default async function Login() {
  if (await currentUser()) redirect('/admin');
  const s = await settings();
  return <LoginForm logo={s.logo} company={s.company} />;
}
