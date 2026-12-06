import Link from 'next/link';
import { type AppLocale, withLang } from '@/lib/locale';

export function SiteFooter({ lang = 'id' }: { lang?: AppLocale }) {
  const isEn = lang === 'en';
  const links = [
    { href: withLang('/', lang), label: isEn ? 'Home' : 'Beranda' },
    { href: withLang('/peta', lang), label: isEn ? '3D Map' : 'Peta 3D' },
    { href: withLang('/arsip', lang), label: isEn ? 'Directory' : 'Daftar Isi' },
    { href: withLang('/puak', lang), label: isEn ? '6 Regions' : '6 Puak' },
    { href: withLang('/script', lang), label: 'Surat Batak' },
    { href: withLang('/kinship', lang), label: isEn ? 'Kinship' : 'Kekerabatan' },
    { href: withLang('/glossary', lang), label: isEn ? 'Glossary' : 'Glosarium' },
    { href: withLang('/profil', lang), label: isEn ? 'Creator Profile' : 'Profil Pencipta' },
    { href: withLang('/admin', lang), label: 'CMS' },
  ];

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-brand">
          <span className="map-brand-dot" aria-hidden="true" />
          <strong>Tanah Batak</strong>
          <span className="site-footer-tagline">
            · {isEn ? '6 Regions · Made by ' : '6 Puak · Made by '}
            <Link href={withLang('/profil', lang)} style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>
              Dafi Christian
            </Link>
          </span>
        </div>
        <nav aria-label={isEn ? 'Footer Navigation' : 'Navigasi Bawah'} className="site-footer-links">
          {links.map((item) => (
            <Link key={item.href} href={item.href} className="site-footer-chip">
              {item.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
