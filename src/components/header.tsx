'use client';
import Link from 'next/link';
import Image from 'next/image';
import { BrandName } from './brand-name';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X, MessageCircle } from 'lucide-react';
import type { Settings } from '@/lib/validation';
import { whatsappUrl } from '@/lib/validation';
export function Header({ settings: s }: { settings: Settings }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();
  const toggle = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > 32);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, []);
  useEffect(() => {
    if (!open) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    drawer.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
      if (e.key === 'Tab') {
        const items = [
          toggle.current,
          ...Array.from(drawer.current?.querySelectorAll<HTMLAnchorElement>('a') || []),
        ].filter(Boolean) as HTMLElement[];
        const index = items.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && index === 0) {
          e.preventDefault();
          items.at(-1)?.focus();
        } else if (!e.shiftKey && index === items.length - 1) {
          e.preventDefault();
          items[0].focus();
        }
      }
    }
    document.addEventListener('keydown', keys);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener('keydown', keys);
    };
  }, [open]);
  const wa = whatsappUrl(s.whatsapp);
  return (
    <>
      {s.announcement.enabled && (
        <div className={`announcement ${s.announcement.style}`}>
          <Link href={s.announcement.href || '/contact'}>{s.announcement.text}</Link>
          <span>CHATTOGRAM, BANGLADESH</span>
        </div>
      )}
      <header className={'site-header' + (scrolled ? ' is-scrolled' : '')}>
        <Link href="/" className="brand" aria-label={s.company + ' home'}>
          {s.logo ? (
            <>
              <Image
                src={s.logo}
                width={96}
                height={96}
                alt={s.company}
                className="brand-logo"
                loading="eager"
              />
              <BrandName company={s.company} />
            </>
          ) : (
            <BrandName company={s.company} />
          )}
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {s.navigation.map((n, i) => (
            <Link key={i} href={n.href} className={path === n.href ? 'active' : ''}>
              {n.label}
            </Link>
          ))}
        </nav>
        <a className="header-contact" href={wa || '/contact'}>
          {wa ? <MessageCircle size={17} /> : null} Wholesale enquiry
        </a>
        <button
          ref={toggle}
          className="menu-toggle"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        {open && (
          <nav ref={drawer} id="mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
            {s.navigation.map((n, i) => (
              <Link key={i} href={n.href} onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            ))}
            <a href={wa || '/contact'} onClick={() => setOpen(false)}>
              Wholesale enquiry
            </a>
            <p>{s.address}</p>
          </nav>
        )}
      </header>
    </>
  );
}
