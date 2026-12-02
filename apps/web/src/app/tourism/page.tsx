import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Wisata Budaya & Rute Perjalanan Tanah Batak',
  description: 'Rekomendasi rute wisata edukatif dan tips etika berkunjung lintas wilayah Toba, Karo, Simalungun, Pakpak, Angkola, dan Mandailing.',
};

export default async function TourismListPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' ? 'en' : 'id';
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="tourism" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Tourism & Heritage Routes' : 'Wisata Budaya & Rute Perjalanan'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Curated cultural itineraries complete with travel tips and sacred site etiquette.'
            : 'Panduan rute wisata tematik lengkap dengan durasi, titik singgah geografis, dan etika mengunjungi situs adat.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {bundle.tourismRoutes.map((t) => (
            <article key={t.slug} className="card-surface" style={{ padding: '20px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                Puak {t.puakSlug} · {t.durationLabel}
              </div>
              <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>
                <Link href={`/tourism/${t.slug}`} style={{ color: 'var(--color-text-primary)' }}>
                  {t.title}
                </Link>
              </h2>
              <p style={{ margin: '0 0 12px', fontSize: '0.9rem' }}>{t.body}</p>
              <Link href={`/tourism/${t.slug}`} style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                {lang === 'en' ? 'View Itinerary & Tips →' : 'Lihat Rute & Tips Etika →'}
              </Link>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
