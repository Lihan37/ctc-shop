import { getImageProps } from 'next/image';
export function HeroImage({
  image,
  mobileImage,
  alt,
  position,
}: {
  image: string;
  mobileImage: string;
  alt: string;
  position: string;
}) {
  const shared = {
    alt,
    fill: true,
    sizes: '100vw',
    loading: 'eager' as const,
    style: { objectFit: 'cover' as const, objectPosition: position },
  };
  const desktop = getImageProps({ ...shared, src: image }).props;
  const mobile = mobileImage ? getImageProps({ ...shared, src: mobileImage }).props : undefined;
  return (
    <picture>
      {mobile && <source media="(max-width: 767px)" srcSet={mobile.srcSet} sizes="100vw" />}
      <img {...desktop} alt={alt} fetchPriority="high" />
    </picture>
  );
}
