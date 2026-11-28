import { notFound } from 'next/navigation';
import Link from 'next/link';
import { productBySlug, catalogProducts, settings, siteUrl } from '@/lib/content';
import { whatsappUrl } from '@/lib/validation';
import { ProductGallery } from '@/components/product-gallery';
import { ProductCard } from '@/components/product-card';
type Props = { params: Promise<{ slug: string }> };
async function getProduct(slug: string) {
  return productBySlug(slug);
}
export async function generateMetadata({ params }: Props) {
  const p = await getProduct((await params).slug);
  return {
    title: p?.seoTitle || p?.name,
    description: p?.seoDescription || p?.description.slice(0, 160),
    alternates: { canonical: siteUrl() + '/products/' + p?.slug },
    openGraph: { images: p?.images[0] ? [p.images[0].url] : [] },
  };
}
export default async function ProductPage({ params }: Props) {
  const p = await getProduct((await params).slug);
  if (!p) notFound();
  const [s, related] = await Promise.all([
    settings(),
    catalogProducts({ categoryId: p.categoryId, excludeId: p.id, take: 3 }).then(
      (result) => result.products,
    ),
  ]);
  const interest = p.name + (p.sku ? ' · ' + p.sku : '');
  const wa = whatsappUrl(
    s.whatsapp,
    `Hello CTC, I’m interested in ${interest}. Please share wholesale availability and details. ${siteUrl()}/products/${p.slug}`,
  );
  return (
    <>
      <div className="section product-detail">
        <p className="breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          <Link href="/products">Collection</Link>
          <span>/</span>
          {p.name}
        </p>
        <div className="product-detail-grid">
          <ProductGallery images={p.images} />
          <div className="product-detail-copy">
            <Link className="eyebrow" href={'/categories/' + p.category.slug}>
              {p.category.name}
            </Link>
            <h1>{p.name}</h1>
            {p.sku && <p className="sku">Product code: {p.sku}</p>}
            <p className="preserve-lines">{p.description}</p>
            {p.priceMode === 'SHOW' && p.price !== null && (
              <p className="product-price">৳ {Number(p.price).toLocaleString('en-BD')}</p>
            )}
            {p.priceMode === 'ENQUIRY' && <p>Price on enquiry</p>}
            <dl className="specifications">
              {Object.entries(p.specifications as Record<string, string>).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="availability-note">
              Confirm specifications, quantities and wholesale availability with our team.
            </p>
            <div className="button-row">
              <Link
                className="button dark"
                href={'/contact?interest=' + encodeURIComponent(interest)}
              >
                Send a product enquiry
              </Link>
              {wa && (
                <a className="button outline-dark" href={wa}>
                  Enquire on WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
      {related.length > 0 && (
        <section className="section">
          <p className="eyebrow">MORE TO EXPLORE</p>
          <h2>From the same collection.</h2>
          <div className="product-grid">
            {related.map((r) => (
              <ProductCard key={r.id} product={r} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
