import Link from 'next/link';
import Image from 'next/image';
import { BrandName } from './brand-name';
import type { Settings } from '@/lib/validation';
import { normalizePhone, whatsappUrl } from '@/lib/validation';
export function Footer({
  settings: s,
  categories,
}: {
  settings: Settings;
  categories: { name: string; slug: string }[];
}) {
  const phone = normalizePhone(s.phone),
    wa = whatsappUrl(s.whatsapp);
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          {s.logo ? (
            <div className="footer-logo-lockup">
              <Image src={s.logo} width={112} height={112} alt={s.company} />
              <BrandName company={s.company} />
            </div>
          ) : (
            <BrandName company={s.company} />
          )}
          <p>{s.footerDescription}</p>
          <a href={s.facebook} target="_blank" rel="noreferrer">
            Facebook
          </a>
        </div>
        <div>
          <h3>Discover</h3>
          {s.footerLinks.map((l, i) => (
            <Link href={l.href} key={i}>
              {l.label}
            </Link>
          ))}
        </div>
        <div>
          <h3>Our categories</h3>
          {categories.map((c) => (
            <Link key={c.slug} href={'/categories/' + c.slug}>
              {c.name}
            </Link>
          ))}
        </div>
        <div className="footer-address">
          <h3>Visit & connect</h3>
          <p>{s.address}</p>
          {phone && <a href={'tel:' + phone}>{s.phone}</a>}
          {wa && <a href={wa}>WhatsApp enquiries</a>}
          {s.openingHours && <p>{s.openingHours}</p>}
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} {s.company}. All rights reserved.
        </span>
        <span>Footwear import & wholesale · Bangladesh</span>
        {s.developerCredit && <span className="developer-credit">{s.developerCredit}</span>}
      </div>
    </footer>
  );
}
