export type AppLocale = 'id' | 'en';

export function resolveLocale(raw?: string | string[] | null): AppLocale {
  const val = Array.isArray(raw) ? raw[0] : raw;
  return val === 'en' ? 'en' : 'id';
}

/**
 * Appends ?lang=en cleanly to internal links while preserving existing query strings and hashes.
 * External links (http/https/mailto) are returned unchanged.
 */
export function withLang(href: string, lang: AppLocale): string {
  if (lang !== 'en') return href;
  if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('#')) {
    return href;
  }
  const [baseWithQuery, hash] = href.split('#');
  if (/[?&]lang=/.test(baseWithQuery)) {
    return href;
  }
  const sep = baseWithQuery.includes('?') ? '&' : '?';
  return `${baseWithQuery}${sep}lang=en${hash ? `#${hash}` : ''}`;
}
