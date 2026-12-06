'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { SeedBundle } from '@/lib/data';
import { useMapStore } from '@/lib/store';
import { type AppLocale, withLang } from '@/lib/locale';
import { CulturalImage } from './CulturalImage';

type ShowcaseTab = 'ulos' | 'dish' | 'heritage' | 'custom' | 'history';

export function BatakArchiveDirectory({
  bundle: singleBundle,
  bundleId,
  bundleEn,
  initialLang,
  onFocusPuak,
  onFocusPlace,
}: {
  bundle?: SeedBundle;
  bundleId?: SeedBundle;
  bundleEn?: SeedBundle;
  initialLang?: AppLocale;
  onFocusPuak?: (slug: string) => void;
  onFocusPlace?: (slug: string) => void;
}) {
  const storeLocale = useMapStore((s) => s.locale);
  const setLocale = useMapStore((s) => s.setLocale);
  const [hotspotFilter, setHotspotFilter] = useState<string>('all');
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('ulos');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (initialLang && initialLang !== storeLocale) {
      setLocale(initialLang);
    }
  }, [initialLang, storeLocale, setLocale]);

  const locale: AppLocale = initialLang ?? singleBundle?.locale ?? storeLocale;
  const bundle: SeedBundle = singleBundle ?? (locale === 'en' ? bundleEn ?? bundleId! : bundleId ?? bundleEn!);
  const counts = bundle.entityCounts;

  const puakNameBySlug = (slug: string) => bundle.puak.find((p) => p.slug === slug)?.name ?? slug;
  const link = (href: string) => withLang(href, locale);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const matchesQuery = (text: string) => !normalizedQuery || text.toLowerCase().includes(normalizedQuery);

  const visiblePlaces = (hotspotFilter === 'all'
    ? bundle.places
    : bundle.places.filter((pl) => pl.puakSlugs.includes(hotspotFilter))
  ).filter((pl) => matchesQuery(`${pl.name} ${pl.description} ${pl.puakSlugs.join(' ')}`));

  const activePuakFilterName = hotspotFilter === 'all' ? null : puakNameBySlug(hotspotFilter);

  const matchPuak = (slug: string) => hotspotFilter === 'all' || slug === hotspotFilter;
  const ulosItems = bundle.ulos.filter((u) => matchPuak(u.puakSlug) && matchesQuery(`${u.title} ${u.meaning} ${u.puakSlug}`));
  const dishItems = bundle.dishes.filter((d) => matchPuak(d.puakSlug) && matchesQuery(`${d.title} ${d.body} ${d.puakSlug}`));
  const houseItems = bundle.houses.filter((h) => matchPuak(h.puakSlug) && matchesQuery(`${h.name} ${h.description} ${h.puakSlug}`));
  const figureItems = bundle.figures.filter((f) => matchPuak(f.puakSlug) && matchesQuery(`${f.name} ${f.biography} ${f.puakSlug}`));
  const customItems = bundle.customs.filter((c) => matchPuak(c.puakSlug) && matchesQuery(`${c.title} ${c.body} ${c.puakSlug}`));
  const routeItems = bundle.tourismRoutes.filter((r) => matchPuak(r.puakSlug) && matchesQuery(`${r.title} ${r.body} ${r.puakSlug}`));
  const historyItems = bundle.historyEvents.filter((h) => matchPuak(h.puakSlug) && matchesQuery(`${h.title} ${h.body} ${h.puakSlug}`));

  const showcaseTabs: Array<{
    id: ShowcaseTab;
    label: string;
    catalogs: Array<{ href: string; label: string }>;
  }> = [
    {
      id: 'ulos',
      label: locale === 'en' ? `Textiles (${ulosItems.length})` : `Ulos & Tenun (${ulosItems.length})`,
      catalogs: [{ href: link('/ulos'), label: locale === 'en' ? 'Open Ulos catalog →' : 'Buka katalog Ulos →' }],
    },
    {
      id: 'dish',
      label: locale === 'en' ? `Cuisine (${dishItems.length})` : `Kuliner (${dishItems.length})`,
      catalogs: [{ href: link('/dishes'), label: locale === 'en' ? 'Open Cuisine catalog →' : 'Buka katalog Kuliner →' }],
    },
    {
      id: 'heritage',
      label: locale === 'en' ? `Houses & Figures (${houseItems.length + figureItems.length})` : `Rumah Adat & Tokoh (${houseItems.length + figureItems.length})`,
      catalogs: [
        { href: link('/houses'), label: locale === 'en' ? 'Traditional Houses →' : 'Katalog Rumah Adat →' },
        { href: link('/figures'), label: locale === 'en' ? 'Historical Figures →' : 'Daftar Tokoh →' },
      ],
    },
    {
      id: 'custom',
      label: locale === 'en' ? `Customs & Routes (${customItems.length + routeItems.length})` : `Adat & Wisata (${customItems.length + routeItems.length})`,
      catalogs: [
        { href: link('/customs'), label: locale === 'en' ? 'Customs Directory →' : 'Daftar Adat →' },
        { href: link('/tourism'), label: locale === 'en' ? 'Tourism Routes →' : 'Rute Wisata →' },
      ],
    },
    {
      id: 'history',
      label: locale === 'en' ? `History (${historyItems.length})` : `Sejarah (${historyItems.length})`,
      catalogs: [{ href: link('/history'), label: locale === 'en' ? 'Open History timeline →' : 'Buka Linimasa Sejarah →' }],
    },
  ];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    const nextIdx =
      e.key === 'ArrowRight'
        ? (idx + 1) % showcaseTabs.length
        : (idx - 1 + showcaseTabs.length) % showcaseTabs.length;
    setShowcaseTab(showcaseTabs[nextIdx].id);
  };

  const clanCount = counts?.clans ?? bundle.clans.length;
  const customCount = counts?.customs ?? bundle.customs.length;
  const songCount = counts?.songs ?? bundle.songs.length;
  const historyCount = counts?.historyEvents ?? bundle.historyEvents.length;
  const ulosCount = counts?.ulos ?? bundle.ulos.length;
  const dishCount = counts?.dishes ?? bundle.dishes.length;
  const tourismCount = counts?.tourismRoutes ?? bundle.tourismRoutes.length;
  const figureCount = counts?.figures ?? bundle.figures.length;
  const houseCount = counts?.houses ?? bundle.houses.length;
  const glossaryCount = counts?.glossaryTerms ?? bundle.glossaryTerms.length;
  const quizCount = counts?.quizQuestions ?? bundle.quizQuestions.length;
  const mediaCount = counts?.mediaGallery ?? bundle.mediaGallery.length;

  const cards: Array<{
    key: string;
    eyebrow: string;
    title: string;
    desc: string;
    href: string;
    imageUrl?: string;
    imageAlt?: string;
    imageObjectPosition?: string;
    imageObjectFit?: 'cover' | 'contain';
  }> =
    showcaseTab === 'ulos'
      ? ulosItems.map((u) => ({
          key: u.slug,
          eyebrow: `Puak ${puakNameBySlug(u.puakSlug)} · ${u.localTerm}`,
          title: u.title,
          desc: u.meaning,
          href: link(`/ulos/${u.slug}`),
          imageUrl: u.imageUrl,
          imageAlt: u.imageAlt,
          imageObjectPosition: u.imageObjectPosition,
          imageObjectFit: u.imageObjectFit,
        }))
      : showcaseTab === 'dish'
        ? dishItems.map((d) => ({
            key: d.slug,
            eyebrow: `Puak ${puakNameBySlug(d.puakSlug)} · ${d.dietaryStatus === 'non_halal' ? 'Non-Halal' : 'Halal'}`,
            title: d.title,
            desc: d.body,
            href: link(`/dishes/${d.slug}`),
            imageUrl: d.imageUrl,
            imageAlt: d.imageAlt,
          }))
        : showcaseTab === 'heritage'
          ? [
              ...houseItems.map((h) => ({
                key: h.slug,
                eyebrow: `Puak ${puakNameBySlug(h.puakSlug)} · ${h.architectureStyle}`,
                title: h.name,
                desc: h.description,
                href: link(`/houses/${h.slug}`),
                imageUrl: h.imageUrl,
                imageAlt: h.imageAlt,
              })),
              ...figureItems.map((f) => ({
                key: f.slug,
                eyebrow: `Puak ${puakNameBySlug(f.puakSlug)} · ${f.lifespan ?? ''}`,
                title: f.name,
                desc: f.biography,
                href: link(`/figures/${f.slug}`),
                imageUrl: f.imageUrl,
                imageAlt: f.imageAlt,
                imageObjectPosition: f.imageObjectPosition,
                imageObjectFit: f.imageObjectFit,
              })),
            ]
          : showcaseTab === 'custom'
            ? [
                ...routeItems.map((r) => ({
                  key: r.slug,
                  eyebrow: `Puak ${puakNameBySlug(r.puakSlug)} · ${r.durationLabel}`,
                  title: r.title,
                  desc: r.body,
                  href: link(`/tourism/${r.slug}`),
                  imageUrl: r.imageUrl,
                  imageAlt: r.imageAlt,
                })),
                ...customItems.map((c) => ({
                  key: c.slug,
                  eyebrow: `Puak ${puakNameBySlug(c.puakSlug)} · ${c.category}`,
                  title: c.title,
                  desc: c.body,
                  href: link(`/customs/${c.slug}`),
                  imageUrl: c.imageUrl,
                  imageAlt: c.imageAlt,
                })),
              ]
            : historyItems.map((h) => ({
                key: h.slug,
                eyebrow: h.eraLabel ?? `Puak ${puakNameBySlug(h.puakSlug)}`,
                title: h.title,
                desc: h.body,
                href: link(`/history/${h.slug}`),
                imageUrl: h.imageUrl,
                imageAlt: h.imageAlt,
                imageObjectPosition: h.imageObjectPosition,
                imageObjectFit: h.imageObjectFit,
              }));

  const activeTabMeta = showcaseTabs.find((t) => t.id === showcaseTab)!;

  return (
    <main id="main-content" className="archive-main">
      <h1 className="archive-hero-title">
        {locale === 'en'
          ? 'Explore Geography & Heritage of Six Batak Regions'
          : 'Jelajah Geografi & Budaya Enam Puak Tanah Batak'}
      </h1>
      <p className="archive-hero-lead">
        {locale === 'en'
          ? 'Every 3D map entry is fully accessible as structured, source-verified bilingual archive pages covering clans, customs, ulos, cuisine, routes, figures, architecture, and glossary.'
          : 'Seluruh isi peta 3D tersedia utuh dalam mode daftar dan halaman arsip bersumber terverifikasi di bawah ini: mencakup enam puak, marga, adat, lagu, sejarah, ulos, kuliner, wisata, tokoh, rumah adat, dan glosarium.'}
      </p>

      {/* Daftar Isi Jump Bar + Live Search Filter */}
      <div id="cari-arsip" className="archive-toc-bar">
        <nav aria-label={locale === 'en' ? 'Table of contents' : 'Navigasi Daftar Isi'} className="archive-toc-links">
          <a href="#heading-puak" className="archive-toc-chip">
            {locale === 'en' ? '6 Puak' : '6 Puak'}
          </a>
          <a href="#heading-places" className="archive-toc-chip">
            {locale === 'en' ? `Sites (${bundle.places.length})` : `Lokasi (${bundle.places.length})`}
          </a>
          <a href="#heading-visual-showcase" className="archive-toc-chip">
            {locale === 'en' ? 'Collections' : 'Koleksi Budaya'}
          </a>
          <a href="#heading-archive-links" className="archive-toc-chip">
            {locale === 'en' ? 'Full Index (14)' : 'Indeks Lengkap (14)'}
          </a>
        </nav>

        <div className="archive-search-wrap">
          <Search size={15} className="archive-search-icon" aria-hidden="true" />
          <label htmlFor="archive-search-input" className="visually-hidden">
            {locale === 'en' ? 'Filter sites and collections' : 'Cari lokasi dan koleksi arsip'}
          </label>
          <input
            id="archive-search-input"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={locale === 'en' ? 'Filter sites, ulos, dishes, figures…' : 'Filter lokasi, ulos, kuliner, tokoh…'}
            className="archive-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={locale === 'en' ? 'Clear search filter' : 'Hapus kata kunci'}
              className="archive-search-clear"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* 6 Puak Cards */}
      <section aria-labelledby="heading-puak" className="archive-section">
        <div className="archive-section-head">
          <h2 id="heading-puak" className="archive-section-title">
            {locale === 'en' ? 'Six Batak Puak' : 'Enam Puak Batak'}
          </h2>
          <Link href={link('/puak')} className="archive-section-more">
            {locale === 'en' ? 'View all puak profiles →' : 'Lihat semua profil puak →'}
          </Link>
        </div>
        <div className="archive-grid archive-grid--puak">
          {bundle.puak.map((p) => (
            <article
              key={p.slug}
              className={`archive-card ${p.imageUrl ? 'archive-card--media' : ''}`}
            >
              {p.imageUrl && (
                <CulturalImage
                  src={p.imageUrl}
                  alt={p.imageAlt ?? `Puak ${p.name}`}
                  objectPosition={p.imageObjectPosition}
                  objectFit={p.imageObjectFit}
                  variant="card"
                />
              )}
              <div
                className={p.imageUrl ? 'archive-card-body' : undefined}
                style={p.imageUrl ? undefined : { display: 'flex', flexDirection: 'column', flex: 1 }}
              >
                <div className="archive-card-eyebrow">
                  {p.kinshipSystem} · {p.scriptLabel}
                </div>
                <h3 className="archive-card-title">
                  <Link href={link(`/puak/${p.slug}`)}>Puak {p.name}</Link>
                </h3>
                <p className="archive-card-desc">{p.summary}</p>
                <div className="archive-card-actions">
                  {onFocusPuak ? (
                    <button
                      type="button"
                      className="archive-btn"
                      onClick={() => onFocusPuak(p.slug)}
                    >
                      {locale === 'en' ? 'Focus on Map' : 'Fokus di Peta'}
                    </button>
                  ) : (
                    <Link href={link(`/peta?puak=${p.slug}`)} className="archive-btn">
                      {locale === 'en' ? 'Open on Map' : 'Fokus di Peta'}
                    </Link>
                  )}
                  <Link href={link(`/puak/${p.slug}`)} className="archive-btn">
                    {locale === 'en' ? 'Full Profile' : 'Profil Lengkap'}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Daftar Hotspot Terverifikasi */}
      <section aria-labelledby="heading-places" className="archive-section">
        <div className="archive-section-head" style={{ flexWrap: 'wrap' }}>
          <h2 id="heading-places" className="archive-section-title">
            {locale === 'en'
              ? `Geographic Hotspots (${visiblePlaces.length} Verified Sites)`
              : `Hotspot Geografis (${visiblePlaces.length} Titik Budaya)`}
          </h2>
          <div
            className="archive-filter-bar"
            role="group"
            aria-label={locale === 'en' ? 'Filter hotspots by region' : 'Filter hotspot wilayah'}
          >
            <button
              type="button"
              aria-pressed={hotspotFilter === 'all'}
              onClick={() => setHotspotFilter('all')}
              className={`archive-filter-btn ${hotspotFilter === 'all' ? 'archive-filter-btn--active' : ''}`}
            >
              {locale === 'en' ? `All (${bundle.places.length})` : `Semua (${bundle.places.length})`}
            </button>
            {bundle.puak.map((p) => {
              const count = bundle.places.filter((pl) => pl.puakSlugs.includes(p.slug)).length;
              return (
                <button
                  key={p.slug}
                  type="button"
                  aria-pressed={hotspotFilter === p.slug}
                  onClick={() => setHotspotFilter(p.slug)}
                  className={`archive-filter-btn ${hotspotFilter === p.slug ? 'archive-filter-btn--active' : ''}`}
                >
                  {p.name} ({count})
                </button>
              );
            })}
          </div>
        </div>
        {visiblePlaces.length === 0 ? (
          <p className="map-drawer-empty">
            {locale === 'en'
              ? 'No verified sites match the current region or search filter.'
              : 'Tidak ada titik situs yang sesuai dengan filter wilayah atau kata kunci.'}
          </p>
        ) : (
          <div className="archive-grid">
            {visiblePlaces.map((pl) => {
              const puakNames = pl.puakSlugs
                .map((slug) => puakNameBySlug(slug))
                .join(', ');
              return (
                <article
                  key={pl.slug}
                  className={`archive-card ${pl.imageUrl ? 'archive-card--media' : ''}`}
                >
                  {pl.imageUrl && (
                    <CulturalImage
                      src={pl.imageUrl}
                      alt={pl.imageAlt ?? pl.name}
                      objectPosition={pl.imageObjectPosition}
                      objectFit={pl.imageObjectFit}
                      variant="card"
                    />
                  )}
                  <div
                    className={pl.imageUrl ? 'archive-card-body' : undefined}
                    style={pl.imageUrl ? undefined : { display: 'flex', flexDirection: 'column', flex: 1 }}
                  >
                    <div className="archive-card-eyebrow">
                      {pl.isCrossPuak
                        ? locale === 'en'
                          ? 'Cross-Puak'
                          : 'Lintas Puak'
                        : `Puak ${puakNames}`}
                      {pl.elevationM ? ` · ${pl.elevationM} ${locale === 'en' ? 'm asl' : 'm mdpl'}` : ''}
                    </div>
                    <h3 className="archive-card-title">
                      <Link href={link(`/places/${pl.slug}`)}>{pl.name}</Link>
                    </h3>
                    <p className="archive-card-desc">{pl.description}</p>
                    <div className="archive-card-actions">
                      {onFocusPlace ? (
                        <button
                          type="button"
                          className="archive-btn archive-btn--primary"
                          onClick={() => onFocusPlace(pl.slug)}
                        >
                          {locale === 'en' ? 'Open Location Panel' : 'Buka Panel Lokasi'}
                        </button>
                      ) : (
                        <Link href={link(`/peta?place=${pl.slug}`)} className="archive-btn archive-btn--primary">
                          {locale === 'en' ? 'View on 3D Map' : 'Lihat di Peta 3D'}
                        </Link>
                      )}
                      <Link href={link(`/places/${pl.slug}`)} className="archive-btn">
                        {locale === 'en' ? 'Details' : 'Detail'}
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Koleksi Visual Budaya Enam Puak */}
      <section aria-labelledby="heading-visual-showcase" className="archive-section">
        <div className="archive-section-head" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
            <h2 id="heading-visual-showcase" className="archive-section-title">
              {locale === 'en' ? 'Visual Cultural Collection (6 Regions)' : 'Koleksi Visual Budaya Enam Puak'}
            </h2>
            {activePuakFilterName && (
              <button
                type="button"
                onClick={() => setHotspotFilter('all')}
                className="archive-filter-pill"
              >
                <span>
                  {locale === 'en' ? `Region: Puak ${activePuakFilterName}` : `Wilayah: Puak ${activePuakFilterName}`}
                </span>
                <X size={13} aria-hidden="true" />
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            {activeTabMeta.catalogs.map((cat) => (
              <Link key={cat.href} href={cat.href} className="archive-section-more">
                {cat.label}
              </Link>
            ))}
          </div>
        </div>
        <div
          className="archive-filter-bar"
          role="tablist"
          aria-label={locale === 'en' ? 'Cultural collection categories' : 'Kategori koleksi budaya'}
          style={{ marginBottom: '12px' }}
        >
          {showcaseTabs.map((tab, idx) => (
            <button
              key={tab.id}
              id={`showcase-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={showcaseTab === tab.id}
              aria-controls={`showcase-panel-${tab.id}`}
              onClick={() => setShowcaseTab(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`archive-filter-btn ${showcaseTab === tab.id ? 'archive-filter-btn--active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div
          id={`showcase-panel-${showcaseTab}`}
          role="tabpanel"
          aria-labelledby={`showcase-tab-${showcaseTab}`}
          className="archive-grid"
        >
          {cards.length === 0 ? (
            <p className="map-drawer-empty">
              {locale === 'en'
                ? 'No entries in this category match the current region or search filter.'
                : 'Belum ada entri pada kategori ini untuk filter wilayah atau kata kunci terpilih.'}
            </p>
          ) : (
            cards.map((card) => (
              <article
                key={card.key}
                className={`archive-card ${card.imageUrl ? 'archive-card--media' : ''}`}
              >
                {card.imageUrl && (
                  <CulturalImage
                    src={card.imageUrl}
                    alt={card.imageAlt ?? card.title}
                    objectPosition={card.imageObjectPosition}
                    objectFit={card.imageObjectFit}
                    variant="card"
                    priority
                  />
                )}
                <div className="archive-card-body">
                  <div className="archive-card-eyebrow">{card.eyebrow}</div>
                  <h3 className="archive-card-title">
                    <Link href={card.href}>{card.title}</Link>
                  </h3>
                  <p className="archive-card-desc">{card.desc}</p>
                  <div className="archive-card-actions">
                    <Link href={card.href} className="archive-btn">
                      {locale === 'en' ? 'Read Detail →' : 'Baca Detail →'}
                    </Link>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {/* Tautan Cepat Direktori Konten */}
      <section aria-labelledby="heading-archive-links">
        <div className="archive-section-head">
          <h2 id="heading-archive-links" className="archive-section-title">
            {locale === 'en' ? 'Archive Directory & Tools' : 'Indeks Arsip & Fitur Budaya'}
          </h2>
        </div>
        <div className="archive-pill-list">
          <Link href={link('/clans')} className="archive-pill-link">
            {locale === 'en' ? `Clans (${clanCount})` : `Direktori ${clanCount} Marga`}
          </Link>
          <Link href={link('/customs')} className="archive-pill-link">
            {locale === 'en' ? `Customs (${customCount})` : `Adat & Kekerabatan (${customCount})`}
          </Link>
          <Link href={link('/songs')} className="archive-pill-link">
            {locale === 'en' ? `Songs (${songCount})` : `Lagu & Musik (${songCount})`}
          </Link>
          <Link href={link('/history')} className="archive-pill-link">
            {locale === 'en'
              ? `History (${historyCount})`
              : `Sejarah & Linimasa (${historyCount})`}
          </Link>
          <Link href={link('/ulos')} className="archive-pill-link">
            {locale === 'en' ? `Ulos & Textiles (${ulosCount})` : `Ulos & Tenun (${ulosCount})`}
          </Link>
          <Link href={link('/dishes')} className="archive-pill-link">
            {locale === 'en' ? `Cuisine (${dishCount})` : `Kuliner Khas (${dishCount})`}
          </Link>
          <Link href={link('/tourism')} className="archive-pill-link">
            {locale === 'en'
              ? `Tourism Routes (${tourismCount})`
              : `Wisata & Rute (${tourismCount})`}
          </Link>
          <Link href={link('/figures')} className="archive-pill-link">
            {locale === 'en'
              ? `Historical Figures (${figureCount})`
              : `Tokoh Penting (${figureCount})`}
          </Link>
          <Link href={link('/houses')} className="archive-pill-link">
            {locale === 'en'
              ? `Traditional Houses (${houseCount})`
              : `Rumah Adat (${houseCount})`}
          </Link>
          <Link href={link('/glossary')} className="archive-pill-link">
            {locale === 'en'
              ? `Glossary (${glossaryCount})`
              : `Glosarium Adat (${glossaryCount})`}
          </Link>
          <Link href={link('/script')} className="archive-pill-link">
            {locale === 'en' ? 'Surat Batak Converter' : 'Konverter Surat Batak'}
          </Link>
          <Link href={link('/kinship')} className="archive-pill-link">
            {locale === 'en' ? 'Clan Kinship Checker' : 'Cek Kekerabatan Marga'}
          </Link>
          <Link href={link('/quiz')} className="archive-pill-link">
            {locale === 'en' ? `Cultural Quiz (${quizCount})` : `Kuis Budaya (${quizCount})`}
          </Link>
          <Link href={link('/gallery')} className="archive-pill-link">
            {locale === 'en'
              ? `Media Gallery (${mediaCount})`
              : `Galeri Berlisensi (${mediaCount})`}
          </Link>
        </div>
      </section>

      {!onFocusPuak && (
        <footer className="archive-footer">
          <span>
            {locale === 'en'
              ? 'Tanah Batak Cultural Archive · Made by '
              : 'Arsip Budaya Tanah Batak · Made by '}
            <Link href={link('/profil')} style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>
              Dafi Christian
            </Link>
          </span>
          <div className="archive-footer-links">
            <Link href={link('/')}>{locale === 'en' ? 'Landing Page' : 'Beranda'}</Link>
            <Link href={link('/peta')}>{locale === 'en' ? '3D Map' : 'Peta 3D'}</Link>
            <Link href={link('/script')}>Surat Batak</Link>
            <Link href={link('/kinship')}>{locale === 'en' ? 'Kinship' : 'Kekerabatan'}</Link>
            <Link href={link('/gallery')}>{locale === 'en' ? 'Gallery' : 'Galeri'}</Link>
          </div>
        </footer>
      )}
    </main>
  );
}
