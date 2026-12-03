import React from 'react';

export interface CulturalImageProps {
  src?: string;
  alt?: string;
  credit?: string;
  license?: string;
  objectPosition?: string;
  objectFit?: 'cover' | 'contain';
  variant?: 'card' | 'hero' | 'thumb' | 'drawer';
  className?: string;
}

/**
 * Renders a curated cultural photograph or archival illustration with
 * consistent aspect framing, lazy loading, and optional attribution caption.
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
          <img
            src={src}
            alt={alt}
            loading="eager"
            decoding="async"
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
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="cultural-media-img"
        style={imgStyle}
      />
    </div>
  );
}
