'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, MapPin } from 'lucide-react';
import type { SeedBundle } from '../lib/data';
import { useMapStore } from '../lib/store';
import { CATEGORY_LABELS } from './CategoryIcon';
import { withLang } from '../lib/locale';

const EMPTY_BUNDLE: SeedBundle = {
  locale: 'id',
  sources: [],
  puak: [],
  places: [],
  clans: [],
  customs: [],
  songs: [],
  historyEvents: [],
  ulos: [],
  dishes: [],
  tourismRoutes: [],
  figures: [],
  houses: [],
  glossaryTerms: [],
  guidedTours: [],
  quizQuestions: [],
  mediaGallery: [],
};

export function SearchModal({
  bundle,
  navigateOnFlyTo = false,
  lang = 'id',
}: {
  bundle?: SeedBundle;
  navigateOnFlyTo?: boolean;
  lang?: 'id' | 'en';
}) {
  const effectiveBundle = bundle ?? EMPTY_BUNDLE;
  const router = useRouter();
  const open = useMapStore((s) => s.searchOpen);
  const setOpen = useMapStore((s) => s.setSearchOpen);
  const selectPlace = useMapStore((s) => s.selectPlace);
  const selectPuak = useMapStore((s) => s.selectPuak);
  const [query, setQuery] = useState('');
  const [fetchedBundles, setFetchedBundles] = useState<Partial<Record<'id' | 'en', SeedBundle>>>({});
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const prevFocusRef = useRef<HTMLElement | null>(null);

  const activeBundle = fetchedBundles[lang] ?? effectiveBundle;

  // Lazy load full dataset when SearchModal opens against a projected landing bundle or SiteHeader
  useEffect(() => {
    if (!open || effectiveBundle.clans.length > 0 || fetchedBundles[lang]) return;
    let active = true;
    fetch(`/api/seed?scope=full&lang=${lang}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: SeedBundle | null) => {
        if (active && data) {
          setFetchedBundles((prev) => ({ ...prev, [lang]: data }));
        }
      })
      .catch(() => {
        // fallback cleanly to passed bundle
      });
    return () => {
      active = false;
    };
  }, [open, effectiveBundle.clans.length, lang, fetchedBundles]);

  // Global Cmd/Ctrl+K shortcut + Escape close + focus restoration
  useEffect(() => {
    if (open) {
      prevFocusRef.current = document.activeElement as HTMLElement | null;
    } else if (prevFocusRef.current) {
      const target = prevFocusRef.current;
      prevFocusRef.current = null;
      window.requestAnimationFrame(() => target.focus?.());
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
      } else if (e.key === 'Tab' && open && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, setOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const out: Array<{
      type: string;
      slug: string;
      title: string;
      placeSlug?: string;
      href: string;
    }> = [];

    for (const p of activeBundle.puak) {
      if (p.name.toLowerCase().includes(q) || p.kinshipSystem.toLowerCase().includes(q)) {
        out.push({ type: 'puak', slug: p.slug, title: p.name, href: `/puak/${p.slug}` });
      }
    }
    for (const pl of activeBundle.places) {
      if (pl.name.toLowerCase().includes(q) || (pl.description ?? '').toLowerCase().includes(q)) {
        out.push({ type: 'place', slug: pl.slug, title: pl.name, placeSlug: pl.slug, href: `/places/${pl.slug}` });
      }
    }
    for (const c of activeBundle.clans) {
      if (
        c.name.toLowerCase().includes(q) ||
        c.aliases.some((a) => a.toLowerCase().includes(q))
      ) {
        out.push({
          type: 'clan',
          slug: c.slug,
          title: lang === 'en' ? `Clan ${c.name}` : `Marga ${c.name}`,
          placeSlug: c.originPlace,
          href: `/clans/${c.slug}`,
        });
      }
    }
    for (const cu of activeBundle.customs) {
      if (cu.title.toLowerCase().includes(q) || cu.body.toLowerCase().includes(q)) {
        out.push({
          type: 'custom',
          slug: cu.slug,
          title: cu.title,
          placeSlug: cu.placeSlugs[0],
          href: `/customs/${cu.slug}`,
        });
      }
    }
    for (const s of activeBundle.songs) {
      if (s.title.toLowerCase().includes(q) || (s.composer ?? '').toLowerCase().includes(q)) {
        out.push({
          type: 'song',
          slug: s.slug,
          title: s.title,
          placeSlug: s.placeSlugs[0],
          href: `/songs/${s.slug}`,
        });
      }
    }
    for (const h of activeBundle.historyEvents) {
      if (h.title.toLowerCase().includes(q) || h.body.toLowerCase().includes(q)) {
        out.push({
          type: 'history_event',
          slug: h.slug,
          title: h.title,
          placeSlug: h.placeSlugs[0],
          href: `/history/${h.slug}`,
        });
      }
    }
    for (const u of activeBundle.ulos) {
      if (u.title.toLowerCase().includes(q) || u.localTerm.toLowerCase().includes(q) || u.meaning.toLowerCase().includes(q)) {
        out.push({ type: 'ulos', slug: u.slug, title: u.title, placeSlug: u.placeSlugs[0], href: `/ulos/${u.slug}` });
      }
    }
    for (const d of activeBundle.dishes) {
      if (d.title.toLowerCase().includes(q) || d.ingredients.toLowerCase().includes(q) || d.body.toLowerCase().includes(q)) {
        out.push({ type: 'dish', slug: d.slug, title: d.title, placeSlug: d.placeSlugs[0], href: `/dishes/${d.slug}` });
      }
    }
    for (const tr of activeBundle.tourismRoutes) {
      if (tr.title.toLowerCase().includes(q) || tr.body.toLowerCase().includes(q)) {
        out.push({ type: 'tourism', slug: tr.slug, title: tr.title, placeSlug: tr.placeSlugs[0], href: `/tourism/${tr.slug}` });
      }
    }
    for (const fg of activeBundle.figures) {
      if (fg.name.toLowerCase().includes(q) || fg.roleLabel.toLowerCase().includes(q) || fg.biography.toLowerCase().includes(q)) {
        out.push({ type: 'figure', slug: fg.slug, title: fg.name, placeSlug: fg.placeSlugs[0], href: `/figures/${fg.slug}` });
      }
    }
    for (const hs of activeBundle.houses) {
      if (hs.name.toLowerCase().includes(q) || hs.architectureStyle.toLowerCase().includes(q) || hs.description.toLowerCase().includes(q)) {
        out.push({ type: 'house', slug: hs.slug, title: hs.name, placeSlug: hs.placeSlugs[0], href: `/houses/${hs.slug}` });
      }
    }
    for (const gl of activeBundle.glossaryTerms) {
      if (
        gl.term.toLowerCase().includes(q) ||
        gl.variants.some((v) => v.toLowerCase().includes(q)) ||
        gl.definition.toLowerCase().includes(q)
      ) {
        out.push({ type: 'glossary', slug: gl.slug, title: gl.term, href: `/glossary#${gl.slug}` });
      }
    }
    return out.slice(0, 18);
  }, [query, activeBundle, lang]);

  if (!open) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-label"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'var(--color-scrim)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '64px 16px 16px',
      }}
    >
      <div className="card-surface search-modal-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
          <Search size={16} aria-hidden="true" />
          <label id="global-search-label" htmlFor="global-search-input" className="visually-hidden">
            {lang === 'en' ? 'Search clans, places, customs, songs, or history' : 'Cari marga, tempat, adat, lagu, atau sejarah'}
          </label>
          <input
            id="global-search-input"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'en'
                ? 'Search clans (e.g. Sinaga), places (Samosir), customs, songs...'
                : 'Cari marga (mis. Huta Barat), tempat (Samosir), adat, lagu...'
            }
            className="search-modal-input"
          />
          <button
            type="button"
            aria-label={lang === 'en' ? 'Close search' : 'Tutup pencarian'}
            onClick={() => setOpen(false)}
            className="btn-topbar btn-topbar--bordered"
            style={{ minHeight: '36px', minWidth: '36px', padding: 0 }}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="search-modal-results">
          {query.trim().length > 0 && results.length === 0 && (
            <p style={{ margin: '10px 0', color: 'var(--color-text-secondary)', fontSize: '0.78rem' }}>
              {lang === 'en'
                ? `No results for "${query}". Try a clan name, location (e.g. Samosir, Bakara), or cultural term.`
                : `Tidak ditemukan hasil untuk "${query}". Coba kata kunci marga, lokasi (mis. Samosir, Bakara), atau istilah adat.`}
            </p>
          )}
          {results.map((r) => (
            <div key={`${r.type}:${r.slug}`} className="search-modal-item">
              <div style={{ minWidth: 0 }}>
                <div className="search-modal-item-type">{CATEGORY_LABELS[r.type] ?? r.type}</div>
                <Link
                  href={withLang(r.href, lang)}
                  onClick={() => setOpen(false)}
                  className="search-modal-item-title"
                >
                  {r.title}
                </Link>
              </div>

              {(r.placeSlug || r.type === 'puak') && (
                <button
                  type="button"
                  className="archive-btn"
                  style={{ flexShrink: 0 }}
                  onClick={() => {
                    if (navigateOnFlyTo) {
                      const params = new URLSearchParams();
                      if (lang === 'en') params.set('lang', 'en');
                      if (r.type === 'puak') params.set('puak', r.slug);
                      else if (r.placeSlug) {
                        params.set('place', r.placeSlug);
                        if (r.type !== 'place') params.set('tab', r.type);
                      }
                      setOpen(false);
                      router.push(`/peta?${params.toString()}`);
                      return;
                    }
                    if (r.type === 'puak') selectPuak(r.slug);
                    else if (r.placeSlug) selectPlace(r.placeSlug, r.type === 'place' ? 'clan' : (r.type as any));
                    setOpen(false);
                  }}
                >
                  <MapPin size={13} aria-hidden="true" />
                  {lang === 'en' ? 'Open on Map' : 'Terbang ke Lokasi'}
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
