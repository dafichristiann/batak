import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { SongPlayerCard } from '@/components/SongPlayerCard';
import { CulturalImage } from '@/components/CulturalImage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const place = bundle.places.find((p) => p.slug === slug);
  if (!place) return { title: 'Lokasi Tidak Ditemukan' };
  return { title: place.name, description: place.description };
}

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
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
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '960px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <Link href={`/peta?place=${place.slug}`} className="btn-primary" style={{ marginBottom: '16px' }}>
          Buka di Peta 3D →
        </Link>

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
            />
          )}
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {place.isCrossPuak
              ? 'Landmark Lintas Puak'
              : `Puak ${place.puakSlugs.map((s) => bundle.puak.find((p) => p.slug === s)?.name ?? s).join(', ')}`}{' '}
            · Koordinat {place.lat.toFixed(4)}° N, {place.lng.toFixed(4)}° E
            {place.elevationM ? ` · ${place.elevationM} m mdpl` : ''}
          </div>
          <h1 style={{ margin: '4px 0 8px' }}>{place.name}</h1>
          <p style={{ margin: 0, color: 'var(--color-text-secondary)' }}>{place.description}</p>
        </article>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {houses.length > 0 && (
            <section>
              <h2>Rumah Adat ({houses.length})</h2>
              <div className="archive-grid">
                {houses.map((hs) => (
                  <Link key={hs.slug} href={`/houses/${hs.slug}`} className={`card-surface ${hs.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: hs.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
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
              <h2>Ulos &amp; Tenun ({ulos.length})</h2>
              <div className="archive-grid">
                {ulos.map((u) => (
                  <Link key={u.slug} href={`/ulos/${u.slug}`} className={`card-surface ${u.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: u.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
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
              <h2>Kuliner Khas ({dishes.length})</h2>
              <div className="archive-grid">
                {dishes.map((d) => (
                  <Link key={d.slug} href={`/dishes/${d.slug}`} className={`card-surface ${d.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: d.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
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
              <h2>Tokoh Terkait ({figures.length})</h2>
              <div className="archive-grid">
                {figures.map((fg) => (
                  <Link key={fg.slug} href={`/figures/${fg.slug}`} className={`card-surface ${fg.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: fg.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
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
              <h2>Rute Wisata ({tourism.length})</h2>
              <div className="archive-grid">
                {tourism.map((tr) => (
                  <Link key={tr.slug} href={`/tourism/${tr.slug}`} className={`card-surface ${tr.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: tr.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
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
              <h2>Marga Terkait ({clans.length})</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))', gap: '10px' }}>
                {clans.map((c) => (
                  <Link key={c.slug} href={`/clans/${c.slug}`} className="card-surface" style={{ padding: '12px 14px', textDecoration: 'none', color: 'inherit' }}>
                    <strong style={{ fontSize: '0.88rem' }}>{c.name}</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{c.story}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {customs.length > 0 && (
            <section>
              <h2>Adat &amp; Kekerabatan ({customs.length})</h2>
              <div className="archive-grid">
                {customs.map((cu) => (
                  <Link key={cu.slug} href={`/customs/${cu.slug}`} className={`card-surface ${cu.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: cu.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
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
              <h2>Lagu &amp; Musik ({songs.length})</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '10px' }}>
                {songs.map((s) => (
                  <SongPlayerCard key={s.slug} song={s} />
                ))}
              </div>
            </section>
          )}

          {history.length > 0 && (
            <section>
              <h2>Sejarah &amp; Linimasa ({history.length})</h2>
              <div className="archive-grid">
                {history.map((h) => (
                  <Link key={h.slug} href={`/history/${h.slug}`} className={`card-surface ${h.imageUrl ? 'archive-card--media' : ''}`} style={{ padding: h.imageUrl ? 0 : '12px 14px', textDecoration: 'none', color: 'inherit', overflow: 'hidden' }}>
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
    </>
  );
}
