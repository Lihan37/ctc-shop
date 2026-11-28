'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
type Item = { id: string; url: string; alt: string; category: string; caption: string };
export function Gallery({ items }: { items: Item[] }) {
  const [filter, setFilter] = useState('All');
  const [index, setIndex] = useState<number | null>(null);
  const visible = items.filter((i) => filter === 'All' || i.category === filter);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (index !== null) {
      dialog.current?.showModal();
      const old = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = old;
      };
    }
    dialog.current?.close();
    trigger.current?.focus();
  }, [index]);
  const move = (direction: number) =>
    setIndex((i) => (i === null ? null : (i + direction + visible.length) % visible.length));
  return (
    <>
      <div className="filter-tabs" aria-label="Gallery categories">
        {['All', ...new Set(items.map((i) => i.category))].map((c) => (
          <button
            key={c}
            aria-pressed={c === filter}
            className={c === filter ? 'selected' : ''}
            onClick={() => {
              setFilter(c);
              setIndex(null);
            }}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="gallery-grid">
        {visible.map((item, i) => (
          <button
            className="gallery-item"
            key={item.id}
            onClick={(e) => {
              trigger.current = e.currentTarget;
              setIndex(i);
            }}
          >
            <div>
              <Image
                src={item.url}
                alt={item.alt}
                fill
                sizes="(max-width:600px) 90vw,(max-width:1024px) 45vw,32vw"
              />
            </div>
            <span>{item.caption}</span>
          </button>
        ))}
      </div>
      {!visible.length && <p className="empty-state">No gallery images in this collection yet.</p>}
      <dialog
        className="lightbox"
        ref={dialog}
        onCancel={() => setIndex(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setIndex(null);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1);
          if (e.key === 'ArrowLeft') move(-1);
        }}
        aria-label="Image viewer"
      >
        {index !== null && visible[index] && (
          <>
            <button
              className="lightbox-close"
              aria-label="Close image viewer"
              onClick={() => setIndex(null)}
            >
              <X />
            </button>
            <button aria-label="Previous image" onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <figure>
              <div>
                <Image src={visible[index].url} alt={visible[index].alt} fill sizes="85vw" />
              </div>
              <figcaption>{visible[index].caption}</figcaption>
            </figure>
            <button aria-label="Next image" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
