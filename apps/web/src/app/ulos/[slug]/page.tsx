import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CulturalImage } from '@/components/CulturalImage';

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const item = bundle.ulos.find((u) => u.slug === slug);
  if (!item) return { title: lang === 'en' ? 'Textile Not Found' : 'Ulos Tidak Ditemukan' };
  return { title: `${item.title} · Tanah Batak`, description: item.meaning };
}

export default async function UlosDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const item = bundle.ulos.find((u) => u.slug === slug);
  if (!item) notFound();
  const puakName = bundle.puak.find((p) => p.slug === item.puakSlug)?.name ?? item.puakSlug;

  return (
    <>
      <SiteHeader active="ulos" lang={lang} />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/ulos', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'All Textiles' : 'Daftar Ulos'}
          </Link>
          {item.placeSlugs[0] && (
            <Link href={withLang(`/peta?place=${item.placeSlugs[0]}&tab=ulos`, lang)} className="btn-primary">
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
              priority
            />
          )}
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {puakName} · {item.localTerm}
          </div>
          <h1 style={{ margin: '6px 0 16px' }}>{item.title}</h1>
          <dl style={{ display: 'grid', gap: '14px', margin: 0 }}>
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>{lang === 'en' ? 'Motif & Weave' : 'Motif & Pola'}</dt>
              <dd style={{ margin: '4px 0 0' }}>{item.motif}</dd>
            </div>
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>{lang === 'en' ? 'Philosophical Meaning' : 'Makna Filosofis'}</dt>
              <dd style={{ margin: '4px 0 0' }}>{item.meaning}</dd>
            </div>
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>{lang === 'en' ? 'Ceremonial Use' : 'Penggunaan Adat'}</dt>
              <dd style={{ margin: '4px 0 0' }}>{item.ceremonialUse}</dd>
            </div>
          </dl>
          <footer style={{ marginTop: '24px', paddingTop: '14px', borderTop: '1px solid var(--color-border-subtle)', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
            {lang === 'en' ? 'Linked locations:' : 'Lokasi terkait:'}{' '}
            {item.placeSlugs.map((ps, i) => (
              <span key={ps}>
                {i > 0 ? ', ' : ''}
                <Link href={withLang(`/places/${ps}`, lang)}>{bundle.places.find((p) => p.slug === ps)?.name ?? ps}</Link>
              </span>
            ))}
          </footer>
        </article>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
