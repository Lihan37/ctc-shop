import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { page, settings } from '@/lib/content';
import { Sections } from '@/components/sections';
import { PageHero } from '@/components/page-hero';
export const dynamic = 'force-dynamic';
export const metadata = { robots: { index: false, follow: false }, title: 'Draft preview | CTC' };
export default async function Preview({ params }: { params: Promise<{ slug: string }> }) {
  if (!(await currentUser())) redirect('/admin/login');
  const { slug } = await params;
  const [p, s] = await Promise.all([page(slug, true), settings()]);
  if (!p) notFound();
  return (
    <>
      <div className="preview-bar">
        Draft preview · not publicly visible <Link href="/admin">Return to CMS</Link>
      </div>
      {slug !== 'home' && (
        <PageHero
          title={p.content.heroTitle || p.title}
          subtitle={p.content.subtitle}
          image={p.content.bannerImage}
          breadcrumb={p.title}
        />
      )}
      <Sections sections={p.content.sections} settings={s} />
    </>
  );
}
