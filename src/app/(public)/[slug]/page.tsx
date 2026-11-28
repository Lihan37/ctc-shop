import { notFound } from 'next/navigation';
import {
  page,
  settings,
  siteUrl,
  categories as readCategories,
  catalogProducts,
  galleryItems,
} from '@/lib/content';
import { Sections } from '@/components/sections';
import { PageHero } from '@/components/page-hero';
import { EnquiryForm } from '@/components/enquiry-form';
import { Gallery } from '@/components/gallery';
import { ProductCard } from '@/components/product-card';
import { normalizePhone, whatsappUrl } from '@/lib/validation';
import { MapPin, MessageCircle } from 'lucide-react';
import Link from 'next/link';
type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
};
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = await page(slug);
  return {
    title: p?.content.seoTitle || p?.title,
    description: p?.content.seoDescription,
    alternates: { canonical: siteUrl() + '/' + slug },
    openGraph: {
      title: p?.content.seoTitle,
      description: p?.content.seoDescription,
      images: p?.content.socialImage ? [p.content.socialImage] : [],
    },
  };
}
export default async function ContentPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const [p, s, query] = await Promise.all([page(slug), settings(), searchParams]);
  if (!p || slug === 'home') notFound();
  let extra: React.ReactNode = null;
  if (slug === 'contact') {
    const categories = await readCategories();
    const phone = normalizePhone(s.phone),
      wa = whatsappUrl(s.whatsapp);
    extra = (
      <section className="section contact-layout">
        <aside className="contact-details">
          <p className="eyebrow">LET’S CONNECT</p>
          <h2>{p.content.template.contactTitle}</h2>
          <div className="contact-info-block">
            <MapPin size={24} />
            <h3>Visit our office</h3>
            <p>{s.address}</p>
            {s.mapUrl && (
              <a className="text-link" href={s.mapUrl} target="_blank" rel="noreferrer">
                View map location
              </a>
            )}
          </div>
          {phone && (
            <div className="contact-info-block">
              <h3>Call our team</h3>
              <a href={'tel:' + phone}>{s.phone}</a>
            </div>
          )}
          {wa && (
            <a className="button dark" href={wa}>
              <MessageCircle size={18} /> Contact on WhatsApp
            </a>
          )}
          <a className="text-link" href={s.facebook} target="_blank" rel="noreferrer">
            Find us on Facebook
          </a>
        </aside>
        <EnquiryForm
          title={p.content.template.formTitle}
          interest={query.interest || ''}
          categories={categories.map((c) => c.name)}
        />
      </section>
    );
  }
  if (slug === 'gallery') {
    const items = await galleryItems({ take: 100 });
    extra = (
      <section className="section">
        <Gallery items={items} />
      </section>
    );
  }
  if (slug === 'products') {
    const q = query.q?.slice(0, 120) || '',
      category = query.category || '';
    const current = Math.max(1, Number(query.page) || 1);
    const [categories, { products, total }] = await Promise.all([
      readCategories(),
      catalogProducts({
        q,
        category,
        sort: query.sort === 'name' ? 'name' : 'latest',
        take: 12,
        skip: (current - 1) * 12,
      }),
    ]);
    const pageLink = (n: number) =>
      '/products?' +
      new URLSearchParams({
        q,
        category,
        sort: query.sort || 'latest',
        page: String(n),
      }).toString();
    extra = (
      <section className="section catalog-section" id="categories">
        <form className="catalog-filters" action="/products">
          <label className="search-field">
            Find your collection
            <input
              name="q"
              defaultValue={q}
              placeholder="Search products, styles or codes…"
              type="search"
            />
          </label>
          <label>
            Category
            <select name="category" defaultValue={category}>
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Sort by
            <select name="sort" defaultValue={query.sort || 'latest'}>
              <option value="latest">Latest additions</option>
              <option value="name">Name, A–Z</option>
            </select>
          </label>
          <button className="button dark">Apply filters</button>
        </form>
        <div className="filter-tabs">
          <Link href="/products" className={!category ? 'selected' : ''}>
            All footwear
          </Link>
          {categories.map((c) => (
            <Link
              key={c.id}
              href={'/products?category=' + c.slug}
              className={category === c.slug ? 'selected' : ''}
            >
              {c.name}
            </Link>
          ))}
        </div>
        <p className="result-count">
          {total} {total === 1 ? 'product' : 'products'}
          {q ? ' matching “' + q + '”' : ''}
        </p>
        {products.length ? (
          <div className="product-grid">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <div className="collection-empty">
            <h2>
              {q || category ? 'No products match this selection.' : p.content.template.emptyTitle}
            </h2>
            <p>{p.content.template.emptyBody}</p>
            <Link
              className="button dark"
              href={
                '/contact?interest=' +
                encodeURIComponent(
                  categories.find((c) => c.slug === category)?.name || 'Current footwear range',
                )
              }
            >
              {p.content.template.emptyButton}
            </Link>
          </div>
        )}
        {total > 12 && (
          <nav className="pagination" aria-label="Catalogue pages">
            {current > 1 && <Link href={pageLink(current - 1)}>Previous</Link>}
            <span>
              Page {current} of {Math.ceil(total / 12)}
            </span>
            {current * 12 < total && <Link href={pageLink(current + 1)}>Next</Link>}
          </nav>
        )}
      </section>
    );
  }
  return (
    <>
      <PageHero
        title={p.content.heroTitle || p.title}
        subtitle={p.content.subtitle}
        image={p.content.bannerImage}
        breadcrumb={p.title}
      />
      {extra}
      <Sections sections={p.content.sections} settings={s} />
    </>
  );
}
