import Link from 'next/link';

export function SiteHeader({ active, lang = 'id' }: { active?: string; lang?: 'id' | 'en' }) {
  const qs = lang === 'en' ? '?lang=en' : '';
  const links = [
    { href: `/${qs}`, label: lang === 'en' ? '3D Map' : 'Peta 3D', key: 'map' },
    { href: `/puak${qs}`, label: lang === 'en' ? '6 Regions' : '6 Puak', key: 'puak' },
    { href: `/clans${qs}`, label: lang === 'en' ? 'Clans' : 'Marga', key: 'clans' },
    { href: `/customs${qs}`, label: lang === 'en' ? 'Customs' : 'Adat', key: 'customs' },
    { href: `/songs${qs}`, label: lang === 'en' ? 'Songs' : 'Lagu', key: 'songs' },
    { href: `/history${qs}`, label: lang === 'en' ? 'History' : 'Sejarah', key: 'history' },
    { href: `/ulos${qs}`, label: 'Ulos', key: 'ulos' },
    { href: `/dishes${qs}`, label: lang === 'en' ? 'Cuisine' : 'Kuliner', key: 'dishes' },
    { href: `/tourism${qs}`, label: lang === 'en' ? 'Tourism' : 'Wisata', key: 'tourism' },
    { href: `/figures${qs}`, label: lang === 'en' ? 'Figures' : 'Tokoh', key: 'figures' },
    { href: `/houses${qs}`, label: lang === 'en' ? 'Houses' : 'Rumah Adat', key: 'houses' },
    { href: `/glossary${qs}`, label: lang === 'en' ? 'Glossary' : 'Glosarium', key: 'glossary' },
    { href: `/script${qs}`, label: lang === 'en' ? 'Script' : 'Surat Batak', key: 'script' },
    { href: `/kinship${qs}`, label: lang === 'en' ? 'Kinship' : 'Kekerabatan', key: 'kinship' },
    { href: `/quiz${qs}`, label: lang === 'en' ? 'Quiz' : 'Kuis', key: 'quiz' },
    { href: `/gallery${qs}`, label: lang === 'en' ? 'Gallery' : 'Galeri', key: 'gallery' },
    { href: '/admin', label: 'CMS', key: 'admin' },
  ];

  return (
    <header className="site-header">
      <div className="ulos-accent-bar" aria-hidden="true" />
      <div className="site-header-inner">
        <Link href="/" className="site-header-brand">
          Tanah Batak
        </Link>

        <nav aria-label="Navigasi Utama" className="site-nav">
          {links.map((l) => {
            const isActive = active === l.key;
            return (
              <Link
                key={l.key}
                href={l.href}
                aria-current={isActive ? 'page' : undefined}
                className={`site-nav-link ${isActive ? 'site-nav-link--active' : ''}`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
