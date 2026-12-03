import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { CulturalImage } from '@/components/CulturalImage';

export const metadata: Metadata = {
  title: 'Tokoh Sejarah & Budaya Tanah Batak',
  description: 'Profil tokoh sejarah, pejuang, sastrawan, dan budayawan dari enam puak Batak yang terhubung ke lokasi bersejarah.',
};

export default async function FiguresListPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' ? 'en' : 'id';
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="figures" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Historical & Cultural Figures' : 'Tokoh Sejarah & Budaya Tanah Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Pioneers of education, musicology, literature, and sovereignty linked directly to their historical regions.'
            : 'Tokoh sejarah, perintis pendidikan, etnomusikolog, dan pejuang dari enam puak yang terhubung langsung ke lokasi sejarahnya.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
          {bundle.figures.map((f) => (
            <article
              key={f.slug}
              className="card-surface"
              style={{ padding: f.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            >
              {f.imageUrl && (
                <CulturalImage
                  src={f.imageUrl}
                  alt={f.imageAlt ?? f.name}
                  objectPosition={f.imageObjectPosition}
                  objectFit={f.imageObjectFit}
                  variant="card"
                />
              )}
              <div style={f.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  Puak {f.puakSlug} {f.lifespan ? `· ${f.lifespan}` : ''}
                </div>
                <h2 style={{ margin: '6px 0 4px', fontSize: '1.15rem' }}>
                  <Link href={`/figures/${f.slug}`} style={{ color: 'var(--color-text-primary)' }}>
                    {f.name}
                  </Link>
                </h2>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
                  {f.roleLabel}
                </div>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', flex: 1 }}>{f.biography}</p>
                <Link href={`/figures/${f.slug}`} style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  {lang === 'en' ? 'Read Biography →' : 'Baca Biografi Ringkas →'}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
