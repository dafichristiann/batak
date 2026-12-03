import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { CulturalImage } from '@/components/CulturalImage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const item = bundle.tourismRoutes.find((t) => t.slug === slug);
  if (!item) return { title: 'Rute Wisata Tidak Ditemukan' };
  return { title: item.title, description: item.body };
}

export default async function TourismDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = sp.lang === 'en' ? 'en' : 'id';
  const bundle = getServerSeedBundle(lang);
  const item = bundle.tourismRoutes.find((t) => t.slug === slug);
  if (!item) notFound();

  return (
    <>
      <SiteHeader active="tourism" lang={lang} />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href="/tourism" className="btn-secondary">
            ← {lang === 'en' ? 'All Routes' : 'Daftar Rute Wisata'}
          </Link>
          {item.placeSlugs[0] && (
            <Link href={`/peta?place=${item.placeSlugs[0]}&tab=tourism`} className="btn-primary">
              {lang === 'en' ? 'Open on 3D Map' : 'Lihat di Peta 3D'}
            </Link>
          )}
        </div>

        <article className="card-surface" style={{ padding: '28px' }}>
          {item.imageUrl && (
            <CulturalImage
              src={item.imageUrl}
              alt={item.imageAlt ?? item.title}
              credit={item.imageCredit}
              license={item.imageLicense}
              objectPosition={item.imageObjectPosition}
              objectFit={item.imageObjectFit}
              variant="hero"
            />
          )}
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            Puak {item.puakSlug} · {item.durationLabel}
            {item.bestSeason ? ` · ${item.bestSeason}` : ''}
          </div>
          <h1 style={{ margin: '6px 0 12px' }}>{item.title}</h1>
          <p style={{ fontSize: '1.05rem' }}>{item.body}</p>

          <div style={{ marginTop: '16px', padding: '14px', borderRadius: '10px', background: 'var(--color-surface-subtle)' }}>
            <strong>{lang === 'en' ? 'Travel & Cultural Etiquette Tips:' : 'Tips Perjalanan & Etika Budaya:'}</strong>
            <p style={{ margin: '6px 0 0' }}>{item.tips}</p>
          </div>

          {item.stops.length > 0 && (
            <div style={{ marginTop: '16px' }}>
              <strong>{lang === 'en' ? 'Route Stops:' : 'Titik Singgah Rute:'}</strong>
              <ol style={{ margin: '8px 0 0', paddingLeft: '20px' }}>
                {item.stops.map((st) => (
                  <li key={st} style={{ marginBottom: '4px' }}>
                    <Link href={`/places/${st}`}>{st}</Link>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </article>
      </main>
    </>
  );
}
