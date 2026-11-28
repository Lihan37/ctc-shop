import Link from 'next/link';
import Image from 'next/image';
export function PageHero({
  title,
  subtitle,
  image,
  breadcrumb,
}: {
  title: string;
  subtitle?: string;
  image?: string;
  breadcrumb: string;
}) {
  return (
    <section className={'page-hero ' + (image ? 'has-image' : '')}>
      <div>
        <p className="breadcrumb">
          <Link href="/">Home</Link>
          <span>/</span>
          {breadcrumb}
        </p>
        <h1>{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {image && (
        <div className="page-hero-image">
          <Image src={image} alt={breadcrumb} fill sizes="(max-width:768px) 100vw,45vw" priority />
        </div>
      )}
    </section>
  );
}
