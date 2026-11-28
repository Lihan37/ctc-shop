import { notFound } from 'next/navigation';
import { page, settings, siteUrl } from '@/lib/content';
import { Sections } from '@/components/sections';
export async function generateMetadata() {
  const p = await page('home');
  return {
    title: p?.content.seoTitle,
    description: p?.content.seoDescription,
    alternates: { canonical: siteUrl() },
    openGraph: {
      title: p?.content.seoTitle,
      description: p?.content.seoDescription,
      images: p?.content.socialImage ? [p.content.socialImage] : [],
    },
  };
}
export default async function Home() {
  const [p, s] = await Promise.all([page('home'), settings()]);
  if (!p) notFound();
  return <Sections sections={p.content.sections} settings={s} />;
}
