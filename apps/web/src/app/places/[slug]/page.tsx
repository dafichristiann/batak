import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { SongPlayerCard } from '@/components/SongPlayerCard';
import { CulturalImage } from '@/components/CulturalImage';

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const place = bundle.places.find((p) => p.slug === slug);
  if (!place) return { title: lang === 'en' ? 'Site Not Found' : 'Lokasi Tidak Ditemukan' };
  return { title: `${place.name} · Tanah Batak`, description: place.description };
}

export default async function PlaceDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const place = bundle.places.find((p) => p.slug === slug);
  if (!place) notFound();

  const clans = bundle.clans.filter((c) => c.originPlace === place.slug);
  const customs = bundle.customs.filter((cu) => cu.placeSlugs.includes(place.slug));
  const songs = bundle.songs.filter((s) => s.placeSlugs.includes(place.slug));
  const history = bundle.historyEvents.filter((h) => h.placeSlugs.includes(place.slug));
  const ulos = bundle.ulos.filter((u) => u.placeSlugs.includes(place.slug));
  const dishes = bundle.dishes.filter((d) => d.placeSlugs.includes(place.slug));
  const tourism = bundle.tourismRoutes.filter((t) => t.placeSlugs.includes(place.slug));
  const figures = bundle.figures.filter((f) => f.placeSlugs.includes(place.slug));
  const houses = bundle.houses.filter((hs) => hs.placeSlugs.includes(place.slug));

  return (
    <>
      <SiteHeader active="puak" lang={lang} />
      <main id="main-content" style={{ maxWidth: '960px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/arsip', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'Back to Directory' : 'Kembali ke Arsip'}
          </Link>
          <Link href={withLang(`/peta?place=${place.slug}`, lang)} className="btn-primary">
            {lang === 'en' ? 'Open on 3D Map →' : 'Buka di Peta 3D →'}
          </Link>
        </div>

        <article className="card-surface" style={{ padding: '18px 20px', marginBottom: '20px' }}>
          {place.imageUrl && (
            <CulturalImage
              src={place.imageUrl}
              alt={place.imageAlt ?? place.name}
              credit={place.imageCredit}
              license={place.imageLicense}
              objectPosition={place.imageObjectPosition}
              objectFit={place.imageObjectFit}
              variant="hero"
              priority
            />
          )}
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {place.isCrossPuak
              ? lang === 'en'
                ? 'Cross-Puak Landmark'
                : 'Landmark Lintas Puak'
              : place.puakSlugs.map((s) => bundle.puak.find((p) => p.slug === s)?.name ?? s).join(', ')}{' '}
            · {lang === 'en' ? 'Coordinates' : 'Koordinat'} {place.lat.toFixed(4)}° N, {place.lng.toFixed(4)}° E
            {place.elevationM ? ` · ${place.elevationM} m ${lang === 'en' ? 'asl' : 'mdpl'}` : ''}
          </div>
          <h1 style={{ margin: '4px 0 8px' }}>{place.name}</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>{place.description}</p>
        </article>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {place.gallery && place.gallery.length > 0 && (
            <section aria-labelledby="heading-place-gallery">
              <h2 id="heading-place-gallery">
                {lang === 'en'
                  ? `Site Visual Gallery (${place.gallery.length} Photos)`
                  : `Galeri Visual Lokasi (${place.gallery.length} Foto)`}
              </h2>
              <div className="archive-grid">
                {place.gallery.map((g, idx) => (
                  <article
                    key={`${g.url}-${idx}`}
                    className="card-surface archive-card--media"
                    style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
                  >
                    <CulturalImage
                      src={g.url}
                      alt={g.alt}
                      credit={g.credit}
                      license={g.license}
                      variant="card"
                    />
                    <div style={{ padding: '12px 14px' }}>
                      <p style={{ margin: 0, fontSize: '0.8rem', lineHeight: 1.45, color: 'var(--color-text-primary)' }}>
                        {g.caption}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {houses.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Traditional Houses (${houses.length})` : `Rumah Adat (${houses.length})`}</h2>
              <div className="archive-grid">
                {houses.map((hs) => (
                  <Link key={hs.slug} href={withLang(`/houses/${hs.slug}`, lang)} className={`card-surface ${hs.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: hs.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
                    {hs.imageUrl && <CulturalImage src={hs.imageUrl} alt={hs.imageAlt ?? hs.name} variant="card" />}
                    <div style={hs.imageUrl ? { padding: '12px 14px' } : undefined}>
                      <strong style={{ fontSize: '0.88rem' }}>{hs.name}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{hs.description}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {ulos.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Ulos & Textiles (${ulos.length})` : `Ulos & Tenun (${ulos.length})`}</h2>
              <div className="archive-grid">
                {ulos.map((u) => (
                  <Link key={u.slug} href={withLang(`/ulos/${u.slug}`, lang)} className={`card-surface ${u.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: u.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
                    {u.imageUrl && <CulturalImage src={u.imageUrl} alt={u.imageAlt ?? u.title} variant="card" />}
                    <div style={u.imageUrl ? { padding: '12px 14px' } : undefined}>
                      <strong style={{ fontSize: '0.88rem' }}>{u.title}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{u.meaning}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {dishes.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Traditional Cuisine (${dishes.length})` : `Kuliner Khas (${dishes.length})`}</h2>
              <div className="archive-grid">
                {dishes.map((d) => (
                  <Link key={d.slug} href={withLang(`/dishes/${d.slug}`, lang)} className={`card-surface ${d.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: d.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
                    {d.imageUrl && <CulturalImage src={d.imageUrl} alt={d.imageAlt ?? d.title} variant="card" />}
                    <div style={d.imageUrl ? { padding: '12px 14px' } : undefined}>
                      <strong style={{ fontSize: '0.88rem' }}>{d.title}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{d.body}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {figures.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Related Figures (${figures.length})` : `Tokoh Terkait (${figures.length})`}</h2>
              <div className="archive-grid">
                {figures.map((fg) => (
                  <Link key={fg.slug} href={withLang(`/figures/${fg.slug}`, lang)} className={`card-surface ${fg.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: fg.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
                    {fg.imageUrl && (
                      <CulturalImage
                        src={fg.imageUrl}
                        alt={fg.imageAlt ?? fg.name}
                        objectPosition={fg.imageObjectPosition}
                        objectFit={fg.imageObjectFit}
                        variant="card"
                      />
                    )}
                    <div style={fg.imageUrl ? { padding: '12px 14px' } : undefined}>
                      <strong style={{ fontSize: '0.88rem' }}>{fg.name}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{fg.biography}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {tourism.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Tourism Routes (${tourism.length})` : `Rute Wisata (${tourism.length})`}</h2>
              <div className="archive-grid">
                {tourism.map((tr) => (
                  <Link key={tr.slug} href={withLang(`/tourism/${tr.slug}`, lang)} className={`card-surface ${tr.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: tr.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
                    {tr.imageUrl && <CulturalImage src={tr.imageUrl} alt={tr.imageAlt ?? tr.title} variant="card" />}
                    <div style={tr.imageUrl ? { padding: '12px 14px' } : undefined}>
                      <strong style={{ fontSize: '0.88rem' }}>{tr.title}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{tr.body}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {clans.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Origin Clans (${clans.length})` : `Marga Terkait (${clans.length})`}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: '12px' }}>
                {clans.map((c) => (
                  <Link
                    key={c.slug}
                    href={withLang(`/clans/${c.slug}`, lang)}
                    className={`card-surface ${c.imageUrl ? 'archive-card--media' : ''}`}
                    style={{
                      padding: c.imageUrl ? 0 : '12px 14px',
                      textDecoration: 'none',
                      color: 'inherit',
                      overflow: 'hidden',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    {c.imageUrl && (
                      <CulturalImage
                        src={c.imageUrl}
                        alt={c.imageAlt ?? c.name}
                        objectPosition={c.imageObjectPosition}
                        objectFit={c.imageObjectFit}
                        variant="card"
                      />
                    )}
                    <div style={c.imageUrl ? { padding: '12px 14px', flex: 1, display: 'flex', flexDirection: 'column' } : undefined}>
                      {c.lineageGroup && (
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--color-accent-secondary)', marginBottom: '2px' }}>
                          {c.lineageGroup}
                        </span>
                      )}
                      <strong style={{ fontSize: '0.92rem' }}>{c.name}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{c.story}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {customs.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Customs & Kinship (${customs.length})` : `Adat & Kekerabatan (${customs.length})`}</h2>
              <div className="archive-grid">
                {customs.map((cu) => (
                  <Link key={cu.slug} href={withLang(`/customs/${cu.slug}`, lang)} className={`card-surface ${cu.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: cu.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
                    {cu.imageUrl && <CulturalImage src={cu.imageUrl} alt={cu.imageAlt ?? cu.title} variant="card" />}
                    <div style={cu.imageUrl ? { padding: '12px 14px' } : undefined}>
                      <strong style={{ fontSize: '0.88rem' }}>{cu.title}</strong>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{cu.body}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {songs.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `Songs & Music (${songs.length})` : `Lagu & Musik (${songs.length})`}</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(270px, 100%), 1fr))', gap: '10px' }}>
                {songs.map((s) => (
                  <SongPlayerCard key={s.slug} song={s} lang={lang} />
                ))}
              </div>
            </section>
          )}

          {history.length > 0 && (
            <section>
              <h2>{lang === 'en' ? `History & Timeline (${history.length})` : `Sejarah & Linimasa (${history.length})`}</h2>
              <div className="archive-grid">
                {history.map((h) => (
                  <Link key={h.slug} href={withLang(`/history/${h.slug}`, lang)} className={`card-surface ${h.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: h.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
                    {h.imageUrl && (
                      <CulturalImage
                        src={h.imageUrl}
                        alt={h.imageAlt ?? h.title}
                        objectPosition={h.imageObjectPosition}
                        objectFit={h.imageObjectFit}
                        variant="card"
                      />
                    )}
                    <div style={h.imageUrl ? { padding: '12px 14px' } : undefined}>
                      <span style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>{h.eraLabel}</span>
                      <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{h.title}</div>
                      <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{h.body}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
