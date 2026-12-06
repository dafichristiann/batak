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
    title: lang === 'en' ? 'Traditional Batak Houses · Tanah Batak' : 'Rumah Adat & Arsitektur Tradisional Batak',
    description:
      lang === 'en'
        ? 'Vernacular Batak architecture across six regions: Ruma Bolon, Siwaluh Jabu, Rumah Bolon Purba, Sapo Jojong, and Bagas Godang.'
        : 'Ruma Bolon, Siwaluh Jabu, Rumah Bolon Purba, Sapo Jojong, dan Bagas Godang lintas enam puak Tanah Batak.',
  };
}

export default async function HousesListPage({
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
      <SiteHeader active="houses" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Traditional Batak Houses & Architecture' : 'Rumah Adat & Arsitektur Tradisional'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Timber architectural traditions from Samosir Ruma Bolon and Karo Siwaluh Jabu to Pakpak Sapo Jojong and Mandailing Bagas Godang.'
            : 'Mengenal arsitektur kayu vernakular tanpa paku dan filosofi kosmologi di Ruma Bolon, Siwaluh Jabu, Rumah Bolon Purba, Sapo Jojong, serta Bagas Godang.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {bundle.houses.map((hs) => (
            <article
              key={hs.slug}
              className="card-surface"
              style={{ padding: hs.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0 }}
            >
              {hs.imageUrl && (
                <CulturalImage
                  src={hs.imageUrl}
                  alt={hs.imageAlt ?? hs.name}
                  objectPosition={hs.imageObjectPosition}
                  objectFit={hs.imageObjectFit}
                  variant="card"
                />
              )}
              <div style={hs.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  {puakName(hs.puakSlug)} · {hs.architectureStyle}
                </div>
                <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>
                  <Link href={withLang(`/houses/${hs.slug}`, lang)} style={{ color: 'var(--color-text-primary)' }}>
                    {hs.name}
                  </Link>
                </h2>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', flex: 1 }}>{hs.description}</p>
                <Link href={withLang(`/houses/${hs.slug}`, lang)} style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  {lang === 'en' ? 'Explore Structural Elements →' : 'Pelajari Elemen Arsitektur →'}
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
