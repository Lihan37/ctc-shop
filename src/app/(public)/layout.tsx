import { Header } from '@/components/header';
import { Footer } from '@/components/footer';
import { settings, categories as readCategories } from '@/lib/content';
import { ReadingProgress } from '@/components/site-motion';
export const dynamic = 'force-dynamic';
export async function generateMetadata() {
  const s = await settings();
  return {
    title: { default: s.company, template: '%s | CTC' },
    description: s.description,
    icons: s.favicon ? { icon: s.favicon } : undefined,
  };
}
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [s, categories] = await Promise.all([settings(), readCategories()]);
  return (
    <>
      <ReadingProgress />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Header settings={s} />
      <main id="main">{children}</main>
      <Footer settings={s} categories={categories} />
    </>
  );
}
