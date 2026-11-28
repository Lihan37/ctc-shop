'use client';
import Image from 'next/image';
import { useState } from 'react';
export function ProductGallery({ images }: { images: { url: string; alt: string }[] }) {
  const [index, setIndex] = useState(0);
  return (
    <div className="product-detail-gallery">
      <div className="product-main-image">
        {images[index] ? (
          <Image
            src={images[index].url}
            alt={images[index].alt}
            fill
            priority
            sizes="(max-width:768px) 90vw,50vw"
          />
        ) : (
          <div className="image-placeholder">Photography coming soon</div>
        )}
      </div>
      <div className="product-thumbnails">
        {images.map((im, i) => (
          <button
            key={i}
            aria-label={'Show image ' + (i + 1)}
            aria-pressed={index === i}
            onClick={() => setIndex(i)}
          >
            <Image src={im.url} alt={im.alt} width={100} height={100} />
          </button>
        ))}
      </div>
    </div>
  );
}
