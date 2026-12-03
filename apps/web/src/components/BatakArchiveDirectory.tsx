'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { SeedBundle } from '@/lib/data';
import { useMapStore } from '@/lib/store';
import { CulturalImage } from './CulturalImage';

type ShowcaseTab = 'ulos' | 'dish' | 'heritage' | 'custom' | 'history';

export function BatakArchiveDirectory({
  bundleId,
  bundleEn,
  onFocusPuak,
  onFocusPlace,
}: {
  bundleId: SeedBundle;
  bundleEn: SeedBundle;
  onFocusPuak?: (slug: string) => void;
  onFocusPlace?: (slug: string) => void;
}) {
  const locale = useMapStore((s) => s.locale);
  const [hotspotFilter, setHotspotFilter] = useState<string>('all');
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>('ulos');
  const bundle = locale === 'en' ? bundleEn : bundleId;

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

      {/* 6 Puak Cards */}
      <section aria-labelledby="heading-puak" className="archive-section">
        <div className="archive-section-head">
          <h2 id="heading-puak" className="archive-section-title">
            {locale === 'en' ? 'Six Batak Puak' : 'Enam Puak Batak'}
          </h2>
          <Link href="/puak" className="archive-section-more">
            {locale === 'en' ? 'View all puak profiles →' : 'Lihat semua profil puak →'}
          </Link>
        </div>
        <div className="archive-grid">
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
                  <Link href={`/puak/${p.slug}`}>Puak {p.name}</Link>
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
                    <Link href={`/peta?puak=${p.slug}`} className="archive-btn">
                      {locale === 'en' ? 'Open on Map' : 'Fokus di Peta'}
                    </Link>
                  )}
                  <Link href={`/puak/${p.slug}`} className="archive-btn">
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
        {(() => {
          const visiblePlaces =
            hotspotFilter === 'all'
              ? bundle.places
              : bundle.places.filter((pl) => pl.puakSlugs.includes(hotspotFilter));
          return (
            <>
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
              <div className="archive-grid">
                {visiblePlaces.map((pl) => {
                  const puakNames = pl.puakSlugs
                    .map((slug) => bundle.puak.find((p) => p.slug === slug)?.name ?? slug)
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
                          {pl.isCrossPuak ? 'Lintas Puak' : `Puak ${puakNames}`}
                          {pl.elevationM ? ` · ${pl.elevationM} m mdpl` : ''}
                        </div>
                        <h3 className="archive-card-title">
                          <Link href={`/places/${pl.slug}`}>{pl.name}</Link>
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
                            <Link href={`/peta?place=${pl.slug}`} className="archive-btn archive-btn--primary">
                              {locale === 'en' ? 'View on 3D Map' : 'Lihat di Peta 3D'}
                            </Link>
                          )}
                          <Link href={`/places/${pl.slug}`} className="archive-btn">
                            {locale === 'en' ? 'Details' : 'Detail'}
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          );
        })()}
      </section>

      {/* Koleksi Visual Budaya Enam Puak */}
      <section aria-labelledby="heading-visual-showcase" className="archive-section">
        {(() => {
          const matchPuak = (slug: string) => hotspotFilter === 'all' || slug === hotspotFilter;
          const ulosItems = bundle.ulos.filter((u) => matchPuak(u.puakSlug));
          const dishItems = bundle.dishes.filter((d) => matchPuak(d.puakSlug));
          const houseItems = bundle.houses.filter((h) => matchPuak(h.puakSlug));
          const figureItems = bundle.figures.filter((f) => matchPuak(f.puakSlug));
          const customItems = bundle.customs.filter((c) => matchPuak(c.puakSlug));
          const routeItems = bundle.tourismRoutes.filter((r) => matchPuak(r.puakSlug));
          const historyItems = bundle.historyEvents.filter((h) => matchPuak(h.puakSlug));

          const showcaseTabs: Array<{ id: ShowcaseTab; label: string; href: string }> = [
            { id: 'ulos', label: locale === 'en' ? `Textiles (${ulosItems.length})` : `Ulos & Tenun (${ulosItems.length})`, href: '/ulos' },
            { id: 'dish', label: locale === 'en' ? `Cuisine (${dishItems.length})` : `Kuliner (${dishItems.length})`, href: '/dishes' },
            { id: 'heritage', label: locale === 'en' ? `Houses & Figures (${houseItems.length + figureItems.length})` : `Rumah Adat & Tokoh (${houseItems.length + figureItems.length})`, href: '/houses' },
            { id: 'custom', label: locale === 'en' ? `Customs & Routes (${customItems.length + routeItems.length})` : `Adat & Wisata (${customItems.length + routeItems.length})`, href: '/customs' },
            { id: 'history', label: locale === 'en' ? `History (${historyItems.length})` : `Sejarah (${historyItems.length})`, href: '/history' },
          ];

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
                  eyebrow: `Puak ${u.puakSlug} · ${u.localTerm}`,
                  title: u.title,
                  desc: u.meaning,
                  href: `/ulos/${u.slug}`,
                  imageUrl: u.imageUrl,
                  imageAlt: u.imageAlt,
                  imageObjectPosition: u.imageObjectPosition,
                  imageObjectFit: u.imageObjectFit,
                }))
              : showcaseTab === 'dish'
                ? dishItems.map((d) => ({
                    key: d.slug,
                    eyebrow: `Puak ${d.puakSlug} · ${d.dietaryStatus === 'non_halal' ? 'Non-Halal' : 'Halal'}`,
                    title: d.title,
                    desc: d.body,
                    href: `/dishes/${d.slug}`,
                    imageUrl: d.imageUrl,
                    imageAlt: d.imageAlt,
                  }))
                : showcaseTab === 'heritage'
                  ? [
                      ...houseItems.map((h) => ({
                        key: h.slug,
                        eyebrow: `Puak ${h.puakSlug} · ${h.architectureStyle}`,
                        title: h.name,
                        desc: h.description,
                        href: `/houses/${h.slug}`,
                        imageUrl: h.imageUrl,
                        imageAlt: h.imageAlt,
                      })),
                      ...figureItems.map((f) => ({
                        key: f.slug,
                        eyebrow: `Puak ${f.puakSlug} · ${f.lifespan ?? ''}`,
                        title: f.name,
                        desc: f.biography,
                        href: `/figures/${f.slug}`,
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
                          eyebrow: `Puak ${r.puakSlug} · ${r.durationLabel}`,
                          title: r.title,
                          desc: r.body,
                          href: `/tourism/${r.slug}`,
                          imageUrl: r.imageUrl,
                          imageAlt: r.imageAlt,
                        })),
                        ...customItems.map((c) => ({
                          key: c.slug,
                          eyebrow: `Puak ${c.puakSlug} · ${c.category}`,
                          title: c.title,
                          desc: c.body,
                          href: `/customs/${c.slug}`,
                          imageUrl: c.imageUrl,
                          imageAlt: c.imageAlt,
                        })),
                      ]
                    : historyItems.map((h) => ({
                        key: h.slug,
                        eyebrow: h.eraLabel ?? `Puak ${h.puakSlug}`,
                        title: h.title,
                        desc: h.body,
                        href: `/history/${h.slug}`,
                        imageUrl: h.imageUrl,
                        imageAlt: h.imageAlt,
                        imageObjectPosition: h.imageObjectPosition,
                        imageObjectFit: h.imageObjectFit,
                      }));

          const activeTabMeta = showcaseTabs.find((t) => t.id === showcaseTab)!;

          return (
            <>
              <div className="archive-section-head" style={{ flexWrap: 'wrap' }}>
                <h2 id="heading-visual-showcase" className="archive-section-title">
                  {locale === 'en' ? 'Visual Cultural Collection (6 Regions)' : 'Koleksi Visual Budaya Enam Puak'}
                </h2>
                <Link href={activeTabMeta.href} className="archive-section-more">
                  {locale === 'en' ? 'Open full catalog →' : 'Buka katalog lengkap →'}
                </Link>
              </div>
              <div
                className="archive-filter-bar"
                role="tablist"
                aria-label={locale === 'en' ? 'Cultural collection categories' : 'Kategori koleksi budaya'}
                style={{ marginBottom: '12px' }}
              >
                {showcaseTabs.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={showcaseTab === tab.id}
                    onClick={() => setShowcaseTab(tab.id)}
                    className={`archive-filter-btn ${showcaseTab === tab.id ? 'archive-filter-btn--active' : ''}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="archive-grid">
                {cards.length === 0 ? (
                  <p className="map-drawer-empty">
                    {locale === 'en'
                      ? 'No entries in this category for the selected region filter.'
                      : 'Belum ada entri pada kategori ini untuk filter wilayah terpilih.'}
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
            </>
          );
        })()}
      </section>

      {/* Tautan Cepat Direktori Konten */}
      <section aria-labelledby="heading-archive-links">
        <div className="archive-section-head">
          <h2 id="heading-archive-links" className="archive-section-title">
            {locale === 'en' ? 'Archive Directory & Tools' : 'Indeks Arsip & Fitur Budaya'}
          </h2>
        </div>
        <div className="archive-pill-list">
          <Link href="/clans" className="archive-pill-link">
            {locale === 'en' ? `Clans (${bundle.clans.length})` : `Direktori ${bundle.clans.length} Marga`}
          </Link>
          <Link href="/customs" className="archive-pill-link">
            {locale === 'en' ? `Customs (${bundle.customs.length})` : `Adat & Kekerabatan (${bundle.customs.length})`}
          </Link>
          <Link href="/songs" className="archive-pill-link">
            {locale === 'en' ? `Songs (${bundle.songs.length})` : `Lagu & Musik (${bundle.songs.length})`}
          </Link>
          <Link href="/history" className="archive-pill-link">
            {locale === 'en'
              ? `History (${bundle.historyEvents.length})`
              : `Sejarah & Linimasa (${bundle.historyEvents.length})`}
          </Link>
          <Link href="/ulos" className="archive-pill-link">
            {locale === 'en' ? `Ulos & Textiles (${bundle.ulos.length})` : `Ulos & Tenun (${bundle.ulos.length})`}
          </Link>
          <Link href="/dishes" className="archive-pill-link">
            {locale === 'en' ? `Cuisine (${bundle.dishes.length})` : `Kuliner Khas (${bundle.dishes.length})`}
          </Link>
          <Link href="/tourism" className="archive-pill-link">
            {locale === 'en'
              ? `Tourism Routes (${bundle.tourismRoutes.length})`
              : `Wisata & Rute (${bundle.tourismRoutes.length})`}
          </Link>
          <Link href="/figures" className="archive-pill-link">
            {locale === 'en'
              ? `Historical Figures (${bundle.figures.length})`
              : `Tokoh Penting (${bundle.figures.length})`}
          </Link>
          <Link href="/houses" className="archive-pill-link">
            {locale === 'en'
              ? `Traditional Houses (${bundle.houses.length})`
              : `Rumah Adat (${bundle.houses.length})`}
          </Link>
          <Link href="/glossary" className="archive-pill-link">
            {locale === 'en'
              ? `Glossary (${bundle.glossaryTerms.length})`
              : `Glosarium Adat (${bundle.glossaryTerms.length})`}
          </Link>
          <Link href="/script" className="archive-pill-link">
            {locale === 'en' ? 'Surat Batak Converter' : 'Konverter Surat Batak'}
          </Link>
          <Link href="/kinship" className="archive-pill-link">
            {locale === 'en' ? 'Clan Kinship Checker' : 'Cek Kekerabatan Marga'}
          </Link>
          <Link href="/quiz" className="archive-pill-link">
            {locale === 'en' ? `Cultural Quiz (${bundle.quizQuestions.length})` : `Kuis Budaya (${bundle.quizQuestions.length})`}
          </Link>
          <Link href="/gallery" className="archive-pill-link">
            {locale === 'en'
              ? `Media Gallery (${bundle.mediaGallery.length})`
              : `Galeri Berlisensi (${bundle.mediaGallery.length})`}
          </Link>
        </div>
      </section>
    </main>
  );
}
