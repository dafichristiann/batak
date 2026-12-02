import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { SongPlayerCard } from '@/components/SongPlayerCard';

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

  return (
    <>
      <SiteHeader />
      <main id="main-content" style={{ maxWidth: '960px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <Link href={`/?place=${place.slug}`} className="btn-primary" style={{ marginBottom: '16px' }}>
          Buka di Peta 3D →
        </Link>

        <article className="card-surface" style={{ padding: '18px 20px', marginBottom: '20px' }}>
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
              <h2>Adat & Kekerabatan ({customs.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {customs.map((cu) => (
                  <Link key={cu.slug} href={`/customs/${cu.slug}`} className="card-surface" style={{ padding: '12px 14px', textDecoration: 'none', color: 'inherit' }}>
                    <strong style={{ fontSize: '0.88rem' }}>{cu.title}</strong>
                    <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{cu.body}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {songs.length > 0 && (
            <section>
              <h2>Lagu & Musik ({songs.length})</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))', gap: '10px' }}>
                {songs.map((s) => (
                  <SongPlayerCard key={s.slug} song={s} />
                ))}
              </div>
            </section>
          )}

          {history.length > 0 && (
            <section>
              <h2>Sejarah & Linimasa ({history.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {history.map((h) => (
                  <Link key={h.slug} href={`/history/${h.slug}`} className="card-surface" style={{ padding: '12px 14px', textDecoration: 'none', color: 'inherit' }}>
                    <span style={{ fontSize: '0.69rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>{h.eraLabel}</span>
                    <div style={{ fontSize: '0.88rem', fontWeight: 700 }}>{h.title}</div>
                    <p style={{ margin: '4px 0 0', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>{h.body}</p>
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
