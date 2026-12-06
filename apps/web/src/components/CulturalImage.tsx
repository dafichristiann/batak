import React from 'react';
import Image from 'next/image';

export interface CulturalImageProps {
  src?: string;
  alt?: string;
  credit?: string;
  license?: string;
  objectPosition?: string;
  objectFit?: 'cover' | 'contain';
  variant?: 'card' | 'hero' | 'thumb' | 'drawer';
  className?: string;
  priority?: boolean;
}

const VARIANT_SIZES: Record<NonNullable<CulturalImageProps['variant']>, string> = {
  hero: '(max-width: 900px) 100vw, 820px',
  card: '(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px',
  drawer: '76px',
  thumb: '68px',
};

/**
 * Renders a curated cultural photograph or archival illustration with
 * consistent aspect framing, Next Image optimization (WebP/AVIF + responsive srcset),
 * and optional attribution caption.
 */
export function CulturalImage({
  src,
  alt = '',
  credit,
  license,
  objectPosition = 'center center',
  objectFit = 'cover',
  variant = 'card',
  className = '',
  priority = false,
}: CulturalImageProps) {
  if (!src) return null;

  const imgStyle: React.CSSProperties = {
    objectPosition,
    objectFit,
    ...(objectFit === 'contain' ? { padding: '8px', backgroundColor: 'var(--color-surface-subtle)' } : {}),
  };

  if (variant === 'hero') {
    return (
      <figure className={`cultural-hero-figure ${className}`.trim()}>
        <div className="cultural-hero-frame">
          <Image
            src={src}
            alt={alt}
            fill
            sizes={VARIANT_SIZES.hero}
            priority={priority}
            className="cultural-media-img"
            style={imgStyle}
          />
        </div>
        {(credit || license) && (
          <figcaption className="cultural-hero-caption">
            {credit && <span>{credit}</span>}
            {credit && license && <span aria-hidden="true"> · </span>}
            {license && <span className="cultural-hero-license">{license}</span>}
          </figcaption>
        )}
      </figure>
    );
  }

  return (
    <div className={`cultural-media cultural-media--${variant} ${className}`.trim()}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={VARIANT_SIZES[variant]}
        priority={priority}
        className="cultural-media-img"
        style={imgStyle}
      />
    </div>
  );
}
