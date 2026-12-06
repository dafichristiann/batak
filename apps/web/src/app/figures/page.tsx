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
    title: lang === 'en' ? 'Historical & Cultural Figures · Tanah Batak' : 'Tokoh Sejarah & Budaya Tanah Batak',
    description:
      lang === 'en'
        ? 'Profiles of Batak historical leaders, educators, ethnomusicologists, and literary pioneers linked to heritage sites.'
        : 'Profil tokoh sejarah, pejuang, sastrawan, dan budayawan dari enam puak Batak yang terhubung ke lokasi bersejarah.',
  };
}

export default async function FiguresListPage({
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
      <SiteHeader active="figures" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Historical & Cultural Figures' : 'Tokoh Sejarah & Budaya Tanah Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Pioneers of education, musicology, literature, and sovereignty linked directly to their historical regions.'
            : 'Tokoh sejarah, perintis pendidikan, etnomusikolog, dan pejuang dari enam puak yang terhubung langsung ke lokasi sejarahnya.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {bundle.figures.map((f) => (
            <article
              key={f.slug}
              className="card-surface"
              style={{ padding: f.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0 }}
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
                  {puakName(f.puakSlug)} {f.lifespan ? `· ${f.lifespan}` : ''}
                </div>
                <h2 style={{ margin: '6px 0 4px', fontSize: '1.15rem' }}>
                  <Link href={withLang(`/figures/${f.slug}`, lang)} style={{ color: 'var(--color-text-primary)' }}>
                    {f.name}
                  </Link>
                </h2>
                <div style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
                  {f.roleLabel}
                </div>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', flex: 1 }}>{f.biography}</p>
                <Link href={withLang(`/figures/${f.slug}`, lang)} style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  {lang === 'en' ? 'Read Biography →' : 'Baca Biografi Ringkas →'}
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
