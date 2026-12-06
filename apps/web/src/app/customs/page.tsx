import Link from 'next/link';
import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CulturalImage } from '@/components/CulturalImage';

export const metadata: Metadata = {
  title: 'Adat & Sistem Kekerabatan Batak',
  description: 'Dalihan Na Tolu, Rakut Sitelu, Tolu Sahundulan, Sulang Silima, dan Dalian Na Tolu disajikan terpisah per puak.',
};

export default async function CustomsPage({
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
      <SiteHeader active="customs" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Customs & Kinship Systems' : 'Adat & Sistem Kekerabatan'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Regional customs across the six Batak Puak are documented separately to preserve distinct nuances of Dalihan Na Tolu, Rakut Sitelu, Tolu Sahundulan, Sulang Silima, and Dalian Na Tolu.'
            : 'Variasi adat antar enam puak ditulis terpisah agar kekhasan Dalihan Na Tolu, Rakut Sitelu, Tolu Sahundulan, Sulang Silima, dan Dalian Na Tolu tetap akurat.'}
        </p>

        {/* Diagram Kekerabatan Tiga Tungku Ringkas */}
        <section
          aria-label={lang === 'en' ? 'Six-region kinship comparison overview' : 'Diagram Perbandingan Sistem Kekerabatan Lima Tradisi'}
          className="card-surface"
          style={{ padding: '20px', marginBottom: '28px' }}
        >
          <h2 style={{ margin: '0 0 12px', fontSize: '1.15rem' }}>
            {lang === 'en' ? 'Kinship Systems Across Six Regions' : 'Perbandingan Sistem Kekerabatan Enam Puak'}
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))', gap: '12px' }}>
            {bundle.puak.map((p) => (
              <div key={p.slug} style={{ padding: '12px', borderRadius: '10px', background: 'var(--color-surface-subtle)' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>Puak {p.name}</div>
                <strong style={{ display: 'block', marginTop: '4px' }}>{p.kinshipSystem}</strong>
              </div>
            ))}
          </div>
        </section>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {bundle.customs.map((cu) => (
            <article
              key={cu.slug}
              className="card-surface"
              style={{ padding: cu.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
            >
              {cu.imageUrl && (
                <CulturalImage
                  src={cu.imageUrl}
                  alt={cu.imageAlt ?? cu.title}
                  objectPosition={cu.imageObjectPosition}
                  objectFit={cu.imageObjectFit}
                  variant="card"
                />
              )}
              <div style={cu.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  Puak {puakName(cu.puakSlug)} · {cu.category}
                </div>
                {cu.sensitivity === 'sacred_restricted' && (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      color: 'var(--color-status-warning)',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      marginTop: '6px',
                    }}
                  >
                    <AlertTriangle size={14} aria-hidden="true" />
                    {lang === 'en' ? 'Sacred Tradition · Reviewed with Elders' : 'Tradisi Sakral · Ditulis dengan Konsultasi Narasumber'}
                  </div>
                )}
                <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>
                  <Link href={withLang(`/customs/${cu.slug}`, lang)} style={{ color: 'var(--color-text-primary)' }}>
                    {cu.title}
                  </Link>
                </h2>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', flex: 1 }}>{cu.body}</p>
                <Link href={withLang(`/customs/${cu.slug}`, lang)} style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  {lang === 'en' ? 'Read Full Entry →' : 'Baca Selengkapnya →'}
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
