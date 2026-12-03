'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Menu, X } from 'lucide-react';

interface NavLinkItem {
  href: string;
  label: string;
  key: string;
}

export function SiteHeader({ active, lang = 'id' }: { active?: string; lang?: 'id' | 'en' }) {
  const qs = lang === 'en' ? '?lang=en' : '';
  const [openMenu, setOpenMenu] = useState<'none' | 'archive' | 'tools' | 'mobile'>('none');
  const headerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu('none');
    };
    const onPointerDown = (e: PointerEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const primaryLinks: NavLinkItem[] = [
    { href: `/${qs}`, label: lang === 'en' ? 'Home' : 'Beranda', key: 'home' },
    { href: `/peta${qs}`, label: lang === 'en' ? '3D Map' : 'Peta 3D', key: 'map' },
    { href: `/puak${qs}`, label: lang === 'en' ? '6 Regions' : '6 Puak', key: 'puak' },
  ];

  const archiveLinks: NavLinkItem[] = [
    { href: `/clans${qs}`, label: lang === 'en' ? 'Clans (Marga)' : 'Marga', key: 'clans' },
    { href: `/customs${qs}`, label: lang === 'en' ? 'Customs' : 'Adat', key: 'customs' },
    { href: `/houses${qs}`, label: lang === 'en' ? 'Houses' : 'Rumah Adat', key: 'houses' },
    { href: `/ulos${qs}`, label: 'Ulos & Tenun', key: 'ulos' },
    { href: `/dishes${qs}`, label: lang === 'en' ? 'Cuisine' : 'Kuliner', key: 'dishes' },
    { href: `/songs${qs}`, label: lang === 'en' ? 'Songs' : 'Lagu', key: 'songs' },
    { href: `/history${qs}`, label: lang === 'en' ? 'History' : 'Sejarah', key: 'history' },
    { href: `/figures${qs}`, label: lang === 'en' ? 'Figures' : 'Tokoh', key: 'figures' },
    { href: `/tourism${qs}`, label: lang === 'en' ? 'Tourism' : 'Wisata', key: 'tourism' },
    { href: `/glossary${qs}`, label: lang === 'en' ? 'Glossary' : 'Glosarium', key: 'glossary' },
  ];

  const toolLinks: NavLinkItem[] = [
    { href: `/script${qs}`, label: 'Surat Batak', key: 'script' },
    { href: `/kinship${qs}`, label: lang === 'en' ? 'Kinship' : 'Kekerabatan', key: 'kinship' },
    { href: `/quiz${qs}`, label: lang === 'en' ? 'Quiz' : 'Kuis', key: 'quiz' },
  ];

  const activeArchive = archiveLinks.find((l) => l.key === active);
  const activeTool = toolLinks.find((l) => l.key === active);

  return (
    <header ref={headerRef} className="site-header">
      <div className="site-header-inner">
        <Link href={`/${qs}`} className="site-header-brand">
          Tanah Batak
        </Link>

        <nav aria-label="Navigasi Utama" className="site-nav site-nav--desktop">
          {primaryLinks.map((l) => {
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

          <div className="site-nav-dropdown-wrap">
            <button
              type="button"
              aria-expanded={openMenu === 'archive'}
              aria-haspopup="menu"
              onClick={() => setOpenMenu((cur) => (cur === 'archive' ? 'none' : 'archive'))}
              className={`site-nav-link site-nav-trigger ${activeArchive ? 'site-nav-link--active' : ''}`}
            >
              <span>
                {activeArchive
                  ? activeArchive.label
                  : lang === 'en'
                    ? 'Archive'
                    : 'Arsip Budaya'}
              </span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>

            {openMenu === 'archive' && (
              <div role="menu" className="site-nav-popover site-nav-popover--grid">
                {archiveLinks.map((l) => {
                  const isActive = active === l.key;
                  return (
                    <Link
                      key={l.key}
                      href={l.href}
                      role="menuitem"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setOpenMenu('none')}
                      className={`site-nav-menu-item ${isActive ? 'site-nav-menu-item--active' : ''}`}
                    >
                      {l.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="site-nav-dropdown-wrap">
            <button
              type="button"
              aria-expanded={openMenu === 'tools'}
              aria-haspopup="menu"
              onClick={() => setOpenMenu((cur) => (cur === 'tools' ? 'none' : 'tools'))}
              className={`site-nav-link site-nav-trigger ${activeTool ? 'site-nav-link--active' : ''}`}
            >
              <span>
                {activeTool
                  ? activeTool.label
                  : lang === 'en'
                    ? 'Tools'
                    : 'Alat'}
              </span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>

            {openMenu === 'tools' && (
              <div role="menu" className="site-nav-popover">
                {toolLinks.map((l) => {
                  const isActive = active === l.key;
                  return (
                    <Link
                      key={l.key}
                      href={l.href}
                      role="menuitem"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => setOpenMenu('none')}
                      className={`site-nav-menu-item ${isActive ? 'site-nav-menu-item--active' : ''}`}
                    >
                      {l.label}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            href={`/gallery${qs}`}
            aria-current={active === 'gallery' ? 'page' : undefined}
            className={`site-nav-link ${active === 'gallery' ? 'site-nav-link--active' : ''}`}
          >
            {lang === 'en' ? 'Gallery' : 'Galeri'}
          </Link>

          <Link
            href="/admin"
            aria-current={active === 'admin' ? 'page' : undefined}
            className={`site-nav-link site-nav-link--cms ${active === 'admin' ? 'site-nav-link--active' : ''}`}
          >
            CMS
          </Link>
        </nav>

        <button
          type="button"
          aria-label={openMenu === 'mobile' ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
          aria-expanded={openMenu === 'mobile'}
          onClick={() => setOpenMenu((cur) => (cur === 'mobile' ? 'none' : 'mobile'))}
          className="site-nav-mobile-btn"
        >
          {openMenu === 'mobile' ? <X size={16} aria-hidden="true" /> : <Menu size={16} aria-hidden="true" />}
          <span>Menu</span>
        </button>
      </div>

      {openMenu === 'mobile' && (
        <div className="site-nav-mobile-drawer">
          <div className="site-nav-mobile-group">
            <span className="site-nav-mobile-heading">{lang === 'en' ? 'Main' : 'Utama'}</span>
            <div className="site-nav-mobile-links">
              {[...primaryLinks, { href: `/gallery${qs}`, label: lang === 'en' ? 'Gallery' : 'Galeri', key: 'gallery' }, { href: '/admin', label: 'CMS', key: 'admin' }].map((l) => (
                <Link
                  key={l.key}
                  href={l.href}
                  onClick={() => setOpenMenu('none')}
                  className={`site-nav-menu-item ${active === l.key ? 'site-nav-menu-item--active' : ''}`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="site-nav-mobile-group">
            <span className="site-nav-mobile-heading">{lang === 'en' ? 'Cultural Archive' : 'Arsip Budaya'}</span>
            <div className="site-nav-mobile-links">
              {archiveLinks.map((l) => (
                <Link
                  key={l.key}
                  href={l.href}
                  onClick={() => setOpenMenu('none')}
                  className={`site-nav-menu-item ${active === l.key ? 'site-nav-menu-item--active' : ''}`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
          <div className="site-nav-mobile-group">
            <span className="site-nav-mobile-heading">{lang === 'en' ? 'Interactive Tools' : 'Alat Interaktif'}</span>
            <div className="site-nav-mobile-links">
              {toolLinks.map((l) => (
                <Link
                  key={l.key}
                  href={l.href}
                  onClick={() => setOpenMenu('none')}
                  className={`site-nav-menu-item ${active === l.key ? 'site-nav-menu-item--active' : ''}`}
                >
                  {l.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
