'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Globe, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { type AppLocale, withLang } from '@/lib/locale';
import { useMapStore } from '@/lib/store';
import { SearchModal } from './SearchModal';

interface NavLinkItem {
  href: string;
  label: string;
  key: string;
}

export function SiteHeader({ active, lang = 'id' }: { active?: string; lang?: AppLocale }) {
  const router = useRouter();
  const pathname = usePathname();
  const [openMenu, setOpenMenu] = useState<'none' | 'archive' | 'tools' | 'mobile'>('none');
  const [darkMode, setDarkMode] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const setSearchOpen = useMapStore((s) => s.setSearchOpen);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('tanah_batak_theme');
      const currentAttr = document.documentElement.getAttribute('data-theme');
      setDarkMode(savedTheme === 'dark' || currentAttr === 'dark');
    } catch {
      // ignore storage errors
    }
  }, []);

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

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      const val = next ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', val);
      try {
        window.localStorage.setItem('tanah_batak_theme', val);
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleLanguage = () => {
    const nextLang: AppLocale = lang === 'en' ? 'id' : 'en';
    try {
      window.localStorage.setItem('tanah_batak_lang', nextLang);
    } catch {
      // ignore storage errors
    }
    const params = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
    if (nextLang === 'en') params.set('lang', 'en');
    else params.delete('lang');
    const q = params.toString();
    router.push(q ? `${pathname}?${q}` : pathname || '/');
  };

  const link = (href: string) => withLang(href, lang);

  const primaryLinks: NavLinkItem[] = [
    { href: link('/peta'), label: lang === 'en' ? '3D Map' : 'Peta 3D', key: 'map' },
    { href: link('/arsip'), label: lang === 'en' ? 'Directory' : 'Arsip', key: 'arsip' },
  ];

  const archiveLinks: NavLinkItem[] = [
    { href: link('/puak'), label: lang === 'en' ? '6 Regions' : '6 Puak', key: 'puak' },
    { href: link('/gallery'), label: lang === 'en' ? 'Gallery' : 'Galeri', key: 'gallery' },
    { href: link('/clans'), label: lang === 'en' ? 'Clans (Marga)' : 'Marga', key: 'clans' },
    { href: link('/customs'), label: lang === 'en' ? 'Customs' : 'Adat', key: 'customs' },
    { href: link('/houses'), label: lang === 'en' ? 'Houses' : 'Rumah Adat', key: 'houses' },
    { href: link('/ulos'), label: lang === 'en' ? 'Ulos Textiles' : 'Ulos & Tenun', key: 'ulos' },
    { href: link('/dishes'), label: lang === 'en' ? 'Cuisine' : 'Kuliner', key: 'dishes' },
    { href: link('/songs'), label: lang === 'en' ? 'Songs' : 'Lagu', key: 'songs' },
    { href: link('/history'), label: lang === 'en' ? 'History' : 'Sejarah', key: 'history' },
    { href: link('/figures'), label: lang === 'en' ? 'Figures' : 'Tokoh', key: 'figures' },
    { href: link('/tourism'), label: lang === 'en' ? 'Tourism' : 'Wisata', key: 'tourism' },
    { href: link('/glossary'), label: lang === 'en' ? 'Glossary' : 'Glosarium', key: 'glossary' },
  ];

  const toolLinks: NavLinkItem[] = [
    { href: link('/script'), label: 'Surat Batak', key: 'script' },
    { href: link('/kinship'), label: lang === 'en' ? 'Kinship' : 'Kekerabatan', key: 'kinship' },
    { href: link('/quiz'), label: lang === 'en' ? 'Quiz' : 'Kuis', key: 'quiz' },
  ];

  const activeArchive = archiveLinks.find((l) => l.key === active);
  const activeTool = toolLinks.find((l) => l.key === active);

  return (
    <>
      <SearchModal navigateOnFlyTo lang={lang} />
      <header ref={headerRef} className="site-header">
        <div className="site-header-inner">
        <Link href={link('/')} className="site-header-brand">
          <span className="map-brand-dot" aria-hidden="true" />
          <span>Tanah Batak</span>
        </Link>

        <nav aria-label={lang === 'en' ? 'Main Navigation' : 'Navigasi Utama'} className="site-nav site-nav--desktop">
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
                    ? 'Catalogs'
                    : 'Katalog'}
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
            href={link('/profil')}
            aria-current={active === 'profil' ? 'page' : undefined}
            className={`site-nav-link ${active === 'profil' ? 'site-nav-link--active' : ''}`}
          >
            {lang === 'en' ? 'Profile' : 'Profil'}
          </Link>

          <span className="site-nav-sep" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              setOpenMenu('none');
              setSearchOpen(true);
            }}
            className="site-nav-link site-nav-icon-btn"
            aria-label={lang === 'en' ? 'Open global search (Ctrl+K)' : 'Buka pencarian global (Ctrl+K)'}
            title="Ctrl+K"
          >
            <Search size={14} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={toggleLanguage}
            className="site-nav-link"
            aria-label={lang === 'en' ? 'Switch to Indonesian' : 'Ganti ke Bahasa Inggris'}
          >
            <Globe size={14} aria-hidden="true" />
            <span>{lang.toUpperCase()}</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            className="site-nav-link site-nav-icon-btn"
            aria-label={
              darkMode
                ? lang === 'en'
                  ? 'Switch to Light Mode'
                  : 'Ganti ke Mode Terang'
                : lang === 'en'
                  ? 'Switch to Dark Mode'
                  : 'Ganti ke Mode Gelap'
            }
          >
            {darkMode ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
        </nav>

        <div className="site-nav-mobile-actions">
          <button
            type="button"
            onClick={() => {
              setOpenMenu('none');
              setSearchOpen(true);
            }}
            className="site-nav-mobile-btn"
            aria-label={lang === 'en' ? 'Open global search (Ctrl+K)' : 'Buka pencarian global (Ctrl+K)'}
            title="Ctrl+K"
          >
            <Search size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={toggleLanguage}
            className="site-nav-mobile-btn"
            aria-label={lang === 'en' ? 'Switch to Indonesian' : 'Ganti ke Bahasa Inggris'}
          >
            <span>{lang.toUpperCase()}</span>
          </button>
          <button
            type="button"
            onClick={toggleTheme}
            className="site-nav-mobile-btn"
            aria-label={
              darkMode
                ? lang === 'en'
                  ? 'Switch to Light Mode'
                  : 'Ganti ke Mode Terang'
                : lang === 'en'
                  ? 'Switch to Dark Mode'
                  : 'Ganti ke Mode Gelap'
            }
          >
            {darkMode ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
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
      </div>

      {openMenu === 'mobile' && (
        <div className="site-nav-mobile-drawer">
          <div className="site-nav-mobile-group">
            <span className="site-nav-mobile-heading">{lang === 'en' ? 'Main' : 'Utama'}</span>
            <div className="site-nav-mobile-links">
              {[
                { href: link('/'), label: lang === 'en' ? 'Home' : 'Beranda', key: 'home' },
                ...primaryLinks,
                { href: link('/profil'), label: lang === 'en' ? 'Profile' : 'Profil', key: 'profil' },
              ].map((l) => (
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
    </>
  );
}
