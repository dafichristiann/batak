import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CulturalImage } from '@/components/CulturalImage';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  return {
    title: lang === 'en' ? 'Tourism & Heritage Routes · Tanah Batak' : 'Wisata Budaya & Rute Perjalanan Tanah Batak',
    description:
      lang === 'en'
        ? 'Curated cultural travel routes and local etiquette guides across Toba, Karo, Simalungun, Pakpak, Angkola, and Mandailing.'
        : 'Rekomendasi rute wisata edukatif dan tips etika berkunjung lintas wilayah Toba, Karo, Simalungun, Pakpak, Angkola, dan Mandailing.',
  };
}

export default async function TourismListPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const puakName = (slug: string) => bundle.puak.find((p) => p.slug === slug)?.name ?? slug;

  return (
    <>
      <SiteHeader active="tourism" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Tourism & Heritage Routes' : 'Wisata Budaya & Rute Perjalanan'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Curated cultural itineraries complete with travel tips and sacred site etiquette.'
            : 'Panduan rute wisata tematik lengkap dengan durasi, titik singgah geografis, dan etika mengunjungi situs adat.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {bundle.tourismRoutes.map((t) => (
            <article
              key={t.slug}
              className="card-surface"
              style={{ padding: t.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0 }}
            >
              {t.imageUrl && (
                <CulturalImage
                  src={t.imageUrl}
                  alt={t.imageAlt ?? t.title}
                  objectPosition={t.imageObjectPosition}
                  objectFit={t.imageObjectFit}
                  variant="card"
                />
              )}
              <div style={t.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  {puakName(t.puakSlug)} · {t.durationLabel}
                </div>
                <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>
                  <Link href={withLang(`/tourism/${t.slug}`, lang)} style={{ color: 'var(--color-text-primary)' }}>
                    {t.title}
                  </Link>
                </h2>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', flex: 1 }}>{t.body}</p>
                <Link href={withLang(`/tourism/${t.slug}`, lang)} style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  {lang === 'en' ? 'View Itinerary & Tips →' : 'Lihat Rute & Tips Etika →'}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
