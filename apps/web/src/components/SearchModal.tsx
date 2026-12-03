'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, MapPin } from 'lucide-react';
import type { SeedBundle } from '@/lib/data';
import { useMapStore } from '@/lib/store';
import { CATEGORY_LABELS } from './CategoryIcon';

export function SearchModal({
  bundle,
  navigateOnFlyTo = false,
  lang = 'id',
}: {
  bundle: SeedBundle;
  navigateOnFlyTo?: boolean;
  lang?: 'id' | 'en';
}) {
  const router = useRouter();
  const open = useMapStore((s) => s.searchOpen);
  const setOpen = useMapStore((s) => s.setSearchOpen);
  const selectPlace = useMapStore((s) => s.selectPlace);
  const selectPuak = useMapStore((s) => s.selectPuak);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      } else if (e.key === 'Escape' && open) {
        setOpen(false);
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

    for (const p of bundle.puak) {
      if (p.name.toLowerCase().includes(q) || p.kinshipSystem.toLowerCase().includes(q)) {
        out.push({ type: 'puak', slug: p.slug, title: `Puak ${p.name}`, href: `/puak/${p.slug}` });
      }
    }
    for (const pl of bundle.places) {
      if (pl.name.toLowerCase().includes(q) || (pl.description ?? '').toLowerCase().includes(q)) {
        out.push({ type: 'place', slug: pl.slug, title: pl.name, placeSlug: pl.slug, href: `/places/${pl.slug}` });
      }
    }
    for (const c of bundle.clans) {
      if (
        c.name.toLowerCase().includes(q) ||
        c.aliases.some((a) => a.toLowerCase().includes(q))
      ) {
        out.push({
          type: 'clan',
          slug: c.slug,
          title: `Marga ${c.name}`,
          placeSlug: c.originPlace,
          href: `/clans/${c.slug}`,
        });
      }
    }
    for (const cu of bundle.customs) {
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
    for (const s of bundle.songs) {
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
    for (const h of bundle.historyEvents) {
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
    for (const u of bundle.ulos) {
      if (u.title.toLowerCase().includes(q) || u.localTerm.toLowerCase().includes(q) || u.meaning.toLowerCase().includes(q)) {
        out.push({ type: 'ulos', slug: u.slug, title: u.title, placeSlug: u.placeSlugs[0], href: `/ulos/${u.slug}` });
      }
    }
    for (const d of bundle.dishes) {
      if (d.title.toLowerCase().includes(q) || d.ingredients.toLowerCase().includes(q) || d.body.toLowerCase().includes(q)) {
        out.push({ type: 'dish', slug: d.slug, title: d.title, placeSlug: d.placeSlugs[0], href: `/dishes/${d.slug}` });
      }
    }
    for (const tr of bundle.tourismRoutes) {
      if (tr.title.toLowerCase().includes(q) || tr.body.toLowerCase().includes(q)) {
        out.push({ type: 'tourism', slug: tr.slug, title: tr.title, placeSlug: tr.placeSlugs[0], href: `/tourism/${tr.slug}` });
      }
    }
    for (const fg of bundle.figures) {
      if (fg.name.toLowerCase().includes(q) || fg.roleLabel.toLowerCase().includes(q) || fg.biography.toLowerCase().includes(q)) {
        out.push({ type: 'figure', slug: fg.slug, title: fg.name, placeSlug: fg.placeSlugs[0], href: `/figures/${fg.slug}` });
      }
    }
    for (const hs of bundle.houses) {
      if (hs.name.toLowerCase().includes(q) || hs.architectureStyle.toLowerCase().includes(q) || hs.description.toLowerCase().includes(q)) {
        out.push({ type: 'house', slug: hs.slug, title: hs.name, placeSlug: hs.placeSlugs[0], href: `/houses/${hs.slug}` });
      }
    }
    for (const gl of bundle.glossaryTerms) {
      if (
        gl.term.toLowerCase().includes(q) ||
        gl.variants.some((v) => v.toLowerCase().includes(q)) ||
        gl.definition.toLowerCase().includes(q)
      ) {
        out.push({ type: 'glossary', slug: gl.slug, title: gl.term, href: `/glossary#${gl.slug}` });
      }
    }
    return out.slice(0, 18);
  }, [query, bundle]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="global-search-label"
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
          {results.map((r) => {
            const qs = lang === 'en' ? '?lang=en' : '';
            return (
              <div key={`${r.type}:${r.slug}`} className="search-modal-item">
                <div style={{ minWidth: 0 }}>
                  <div className="search-modal-item-type">{CATEGORY_LABELS[r.type] ?? r.type}</div>
                  <Link
                    href={`${r.href}${r.href.includes('#') ? '' : qs}`}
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
            );
          })}
        </div>
      </div>
    </div>
  );
}
