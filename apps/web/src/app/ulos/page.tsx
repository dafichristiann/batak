import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';

export const metadata: Metadata = {
  title: 'Ulos & Tenun Adat (Uis, Hiou, Oles)',
  description: 'Katalog tenun tradisional enam puak Tanah Batak beserta motif, filosofi, dan kegunaan adat.',
};

export default async function UlosListPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' ? 'en' : 'id';
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="ulos" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Ulos & Traditional Batak Textiles' : 'Ulos & Tenun Adat (Uis · Hiou · Oles)'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Ceremonial woven textiles across Batak groups, documenting motifs, symbolic meanings, and ritual etiquette.'
            : 'Mengenal ragam kain tenun adat di enam wilayah budaya: Ulos (Toba/Angkola-Mandailing), Uis (Karo), Hiou (Simalungun), dan Oles (Pakpak).'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '16px' }}>
          {bundle.ulos.map((u) => (
            <article key={u.slug} className="card-surface" style={{ padding: '20px' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                Puak {u.puakSlug} · {u.localTerm}
              </div>
              <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>
                <Link href={`/ulos/${u.slug}`} style={{ color: 'var(--color-text-primary)' }}>
                  {u.title}
                </Link>
              </h2>
              <p style={{ margin: '0 0 12px', fontSize: '0.9rem' }}>{u.meaning}</p>
              <Link href={`/ulos/${u.slug}`} style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                {lang === 'en' ? 'View Motif & Etiquette →' : 'Lihat Motif & Penggunaan Adat →'}
              </Link>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
