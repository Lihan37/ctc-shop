import Link from 'next/link';
import Image from 'next/image';
import { Package, Layers, MessageCircle, Globe, MapPin } from 'lucide-react';
import type { Section, Settings } from '@/lib/validation';
import { normalizePhone, whatsappUrl } from '@/lib/validation';
import { categories as readCategories, catalogProducts, galleryItems } from '@/lib/content';
import { ProductCard } from './product-card';
import { HeroImage } from './hero-image';
import { RevealSection, ParallaxImage, ScrollCue } from './site-motion';
import { TeamSection } from './team-section';
const icons = { package: Package, layers: Layers, message: MessageCircle, globe: Globe };
function SectionHead({ s }: { s: Section }) {
  return (
    <div className="section-heading">
      <div>
        {s.eyebrow && <p className="eyebrow">{s.eyebrow}</p>}
        <h2>{s.title}</h2>
      </div>
      <div>
        {s.body && <p className="section-description">{s.body}</p>}
        {s.button && (
          <Link className="text-link" href={s.href || '/contact'}>
            {s.button}
          </Link>
        )}
      </div>
    </div>
  );
}
export async function Sections({
  sections,
  settings: s,
}: {
  sections: Section[];
  settings: Settings;
}) {
  return (
    <>
      {await Promise.all(
        sections
          .filter((x) => x.visible)
          .map(async (section) => {
            const x = section;
            switch (x.type) {
              case 'team':
                return <TeamSection key={x.id} section={x} />;
              case 'hero':
                return (
                  <section key={x.id} className={'hero hero-align-' + x.alignment}>
                    <div className="hero-image">
                      {x.image && (
                        <ParallaxImage>
                          <HeroImage
                            image={x.image}
                            mobileImage={x.mobileImage}
                            alt={x.imageAlt || x.title.replaceAll('\n', ' ')}
                            position={x.imagePosition}
                          />
                        </ParallaxImage>
                      )}
                      <div
                        className="hero-overlay"
                        style={{
                          background: `linear-gradient(90deg,rgba(11,19,16,${Math.min(x.overlay + 0.3, 0.9)}),rgba(11,19,16,${x.overlay}))`,
                        }}
                      />
                    </div>
                    {s.logo && (
                      <div className="hero-brand-seal" aria-hidden="true">
                        <Image src={s.logo} alt="" width={180} height={180} />
                      </div>
                    )}
                    <div className="hero-copy">
                      <p className="eyebrow">{x.eyebrow}</p>
                      <h1 aria-label={x.title.replaceAll('\n', ' ')}>
                        {x.title.split('\n').map((line, i) => (
                          <span className="hero-line" key={i}>
                            <span
                              className="hero-line-inner"
                              style={{ animationDelay: 0.12 + i * 0.16 + 's' }}
                            >
                              {line}
                            </span>
                          </span>
                        ))}
                      </h1>
                      <p className="hero-description">{x.body}</p>
                      <div className="button-row">
                        {x.button && (
                          <Link className="button ivory" href={x.href || '/products'}>
                            {x.button}
                          </Link>
                        )}
                        {x.secondaryButton && (
                          <Link
                            className="button outline-light"
                            href={x.secondaryHref || '/contact'}
                          >
                            {x.secondaryButton}
                          </Link>
                        )}
                      </div>
                    </div>
                    <div className="hero-bottom">
                      <span>{s.company.toUpperCase()}</span>
                      <ScrollCue />
                      <span>IMPORT · WHOLESALE · BULK SUPPLY</span>
                    </div>
                  </section>
                );
              case 'categories': {
                const categories = await readCategories(x.selectedIds);
                return (
                  <RevealSection className="section categories-section" key={x.id} id="categories">
                    <SectionHead s={x} />
                    <div className="category-grid">
                      {categories.map((c, i) => (
                        <Link
                          className={'category-card category-' + i}
                          key={c.id}
                          href={'/categories/' + c.slug}
                        >
                          <div className="category-image">
                            {c.image ? (
                              <Image
                                src={c.image}
                                alt={c.name}
                                fill
                                sizes="(max-width:600px) 90vw,(max-width:1024px) 45vw,32vw"
                              />
                            ) : (
                              <div className="category-no-photo">
                                <Package size={60} strokeWidth={0.8} />
                                <span>DISCOVER THE RANGE</span>
                              </div>
                            )}
                            <div className="category-shade" />
                            <span className="category-label">
                              <span>{c.name}</span>
                              <span className="category-small">Explore category</span>
                            </span>
                          </div>
                        </Link>
                      ))}
                    </div>
                    {x.caption && <p className="photo-note">{x.caption}</p>}
                  </RevealSection>
                );
              }
              case 'products': {
                const { products } = await catalogProducts({
                  ids: x.selectedIds,
                  featured: x.selectedIds.length ? undefined : true,
                  take: 6,
                });
                return (
                  <RevealSection key={x.id} className="section">
                    <SectionHead s={x} />
                    {products.length ? (
                      <div className="product-grid">
                        {products.map((p) => (
                          <ProductCard key={p.id} product={p} />
                        ))}
                      </div>
                    ) : (
                      <div className="collection-empty">
                        <Layers size={28} />
                        <h3>{x.emptyTitle}</h3>
                        <p>{x.emptyBody}</p>
                        <Link href={x.emptyHref || '/contact'} className="text-link">
                          {x.emptyButton}
                        </Link>
                      </div>
                    )}
                  </RevealSection>
                );
              }
              case 'textImage':
                return (
                  <RevealSection key={x.id} className="section story-section">
                    <div className="story-image">
                      {x.image && (
                        <Image
                          src={x.image}
                          alt={x.imageAlt || x.title.replaceAll('\n', ' ')}
                          fill
                          sizes="(max-width:768px) 90vw,45vw"
                        />
                      )}
                      {x.caption && <span className="image-caption">{x.caption}</span>}
                    </div>
                    <div className="story-copy">
                      <p className="eyebrow">{x.eyebrow}</p>
                      <h2>{x.title}</h2>
                      <div className="gold-line" />
                      <p>{x.body}</p>
                      {x.button && (
                        <Link className="text-link" href={x.href || '/about'}>
                          {x.button}
                        </Link>
                      )}
                    </div>
                  </RevealSection>
                );
              case 'features':
                return (
                  <RevealSection key={x.id} className="section features-section">
                    <p className="eyebrow">{x.eyebrow}</p>
                    <h2>{x.title}</h2>
                    <div className="feature-grid">
                      {x.items.map((item, i) => {
                        const Icon = icons[item.icon];
                        return (
                          <article key={i}>
                            <Icon size={28} strokeWidth={1.3} />
                            <h3>{item.title}</h3>
                            <p>{item.body}</p>
                          </article>
                        );
                      })}
                    </div>
                  </RevealSection>
                );
              case 'gallery': {
                const items = await galleryItems({
                  ids: x.selectedIds,
                  featured: x.selectedIds.length ? undefined : true,
                  take: 3,
                });
                return (
                  <RevealSection key={x.id} className="section gallery-preview">
                    <SectionHead s={x} />
                    <div className="gallery-preview-grid">
                      {items.map((im) => (
                        <Link key={im.id} href="/gallery" className="gallery-photo">
                          <Image
                            src={im.url}
                            alt={im.alt}
                            fill
                            sizes="(max-width:768px) 90vw,40vw"
                          />
                        </Link>
                      ))}
                    </div>
                  </RevealSection>
                );
              }
              case 'cta': {
                const wa = whatsappUrl(s.whatsapp);
                return (
                  <RevealSection key={x.id} className="cta-section section">
                    <div>
                      <p className="eyebrow">{x.eyebrow}</p>
                      <h2>{x.title}</h2>
                    </div>
                    <div>
                      <p>{x.body}</p>
                      <div className="button-row">
                        {x.button && (
                          <Link className="button ivory" href={x.href || '/contact'}>
                            {x.button}
                          </Link>
                        )}
                        {wa && (
                          <a className="button outline-light" href={wa}>
                            WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  </RevealSection>
                );
              }
              case 'contact':
                return (
                  <RevealSection key={x.id} className="section contact-preview">
                    <div>
                      <p className="eyebrow">{x.eyebrow}</p>
                      <h2>{x.title}</h2>
                    </div>
                    <div className="address-card">
                      <MapPin size={24} strokeWidth={1.3} />
                      <h3>{s.company}</h3>
                      <p>{s.address}</p>
                      {normalizePhone(s.phone) && (
                        <a href={'tel:' + normalizePhone(s.phone)}>{s.phone}</a>
                      )}
                      {s.mapUrl && (
                        <a className="text-link" href={s.mapUrl} target="_blank" rel="noreferrer">
                          View location
                        </a>
                      )}
                    </div>
                  </RevealSection>
                );
              case 'banner':
                return (
                  <RevealSection key={x.id} className="image-banner">
                    {x.image && <Image src={x.image} alt={x.title} fill sizes="100vw" />}
                    <div>
                      <p className="eyebrow">{x.eyebrow}</p>
                      <h2>{x.title}</h2>
                      <p>{x.body}</p>
                    </div>
                  </RevealSection>
                );
              case 'faq':
                return (
                  <RevealSection key={x.id} className="section prose-section">
                    <h2>{x.title}</h2>
                    {x.items.map((item, i) => (
                      <details key={i}>
                        <summary>{item.title}</summary>
                        <p>{item.body}</p>
                      </details>
                    ))}
                  </RevealSection>
                );
              case 'richText':
                return (
                  <RevealSection key={x.id} className="section prose-section">
                    <p className="eyebrow">{x.eyebrow}</p>
                    <h2>{x.title}</h2>
                    <p className="preserve-lines">{x.body}</p>
                  </RevealSection>
                );
            }
          }),
      )}
    </>
  );
}
