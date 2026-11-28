import Link from 'next/link';
import Image from 'next/image';
type ProductCardData = {
  slug: string;
  name: string;
  sku: string;
  description: string;
  category: { name: string };
  images: { url: string; alt: string }[];
  priceMode: string;
  price: unknown;
};
export function ProductCard({ product: p }: { product: ProductCardData }) {
  return (
    <article className="product-card">
      <Link href={'/products/' + p.slug} className="product-image">
        {p.images[0] ? (
          <Image
            src={p.images[0].url}
            alt={p.images[0].alt}
            fill
            sizes="(max-width:600px) 90vw,(max-width:1024px) 45vw,30vw"
          />
        ) : (
          <div className="image-placeholder">Photography coming soon</div>
        )}
        <span>View details</span>
      </Link>
      <div className="product-meta">
        <span>{p.category.name}</span>
        {p.sku && <span>{p.sku}</span>}
      </div>
      <h3>
        <Link href={'/products/' + p.slug}>{p.name}</Link>
      </h3>
      <p>{p.description.slice(0, 140)}</p>
      <div className="product-card-bottom">
        <span>
          {p.priceMode === 'SHOW' && p.price !== null
            ? `৳ ${Number(p.price).toLocaleString('en-BD')}`
            : p.priceMode === 'ENQUIRY'
              ? 'Price on enquiry'
              : ''}
        </span>
        <Link
          href={'/contact?interest=' + encodeURIComponent(p.name + (p.sku ? ' · ' + p.sku : ''))}
        >
          Enquire
        </Link>
      </div>
    </article>
  );
}
