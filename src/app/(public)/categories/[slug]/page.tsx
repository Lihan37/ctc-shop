import { notFound } from 'next/navigation';
import Link from 'next/link';
import { categoryBySlug, catalogProducts, siteUrl } from '@/lib/content';
import { PageHero } from '@/components/page-hero';
import { ProductCard } from '@/components/product-card';
type Props = { params: Promise<{ slug: string }> };
async function category(slug: string) {
  return categoryBySlug(slug);
}
export async function generateMetadata({ params }: Props) {
  const c = await category((await params).slug);
  return {
    title: c?.seoTitle || c?.name,
    description: c?.seoDescription || c?.description,
    alternates: { canonical: siteUrl() + '/categories/' + c?.slug },
  };
}
export default async function CategoryPage({ params }: Props) {
  const c = await category((await params).slug);
  if (!c) notFound();
  const { products } = await catalogProducts({ categoryId: c.id, take: 100 });
  return (
    <>
      <PageHero title={c.name} subtitle={c.description} image={c.image} breadcrumb={c.name} />
      <section className="section">
        {products.length ? (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="collection-empty">
            <h2>Let’s discuss {c.name.toLowerCase()}.</h2>
            <p>Ask our team about the current range and your wholesale requirements.</p>
            <Link className="button dark" href={'/contact?interest=' + encodeURIComponent(c.name)}>
              Enquire about this category
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
