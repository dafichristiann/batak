import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { CulturalImage } from '@/components/CulturalImage';

export const metadata: Metadata = {
  title: 'Profil Enam Puak Batak',
  description: 'Mengenal enam puak Batak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing) beserta sistem kekerabatan dan aksara masing-masing.',
};

export default async function PuakIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="puak" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Six Regions (Puak) of Tanah Batak' : 'Enam Puak Tanah Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '65ch' }}>
          {lang === 'en'
            ? 'Each Batak region carries its own kinship terminology, clan lineage order, traditional house architecture, and Surat Batak script variant.'
            : 'Setiap puak memiliki sistem kekerabatan, istilah marga/merga, rumah adat, dan varian Surat Batak masing-masing.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {bundle.puak.map((p) => (
            <article
              key={p.slug}
              className={`card-surface ${p.imageUrl ? 'archive-card--media' : ''}`}
              style={{ padding: p.imageUrl ? 0 : '20px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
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
              <div style={p.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  {p.kinshipSystem} · {p.scriptLabel}
                </div>
                <h2 style={{ margin: '6px 0 8px' }}>
                  <Link href={withLang(`/puak/${p.slug}`, lang)} style={{ color: 'var(--color-text-primary)' }}>
                    Puak {p.name}
                  </Link>
                </h2>
                <p style={{ margin: '0 0 12px', fontSize: '0.9375rem' }}>{p.summary}</p>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginBottom: '14px' }}>
                  {lang === 'en' ? 'Clan term:' : 'Istilah klen:'} <strong>{p.clanTerm}</strong>
                </div>
                <Link href={withLang(`/puak/${p.slug}`, lang)} className="btn-secondary" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>
                  {lang === 'en' ? 'Read Region Profile →' : 'Baca Profil Puak →'}
                </Link>
              </div>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
