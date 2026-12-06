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
  const item = bundle.houses.find((h) => h.slug === slug);
  if (!item) return { title: lang === 'en' ? 'House Not Found' : 'Rumah Adat Tidak Ditemukan' };
  return { title: `${item.name} · Tanah Batak`, description: item.description };
}

export default async function HouseDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const item = bundle.houses.find((h) => h.slug === slug);
  if (!item) notFound();
  const puakName = bundle.puak.find((p) => p.slug === item.puakSlug)?.name ?? item.puakSlug;

  return (
    <>
      <SiteHeader active="houses" lang={lang} />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/houses', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'All Traditional Houses' : 'Daftar Rumah Adat'}
          </Link>
          {item.placeSlugs[0] && (
            <Link href={withLang(`/peta?place=${item.placeSlugs[0]}&tab=house`, lang)} className="btn-primary">
              {lang === 'en' ? 'Open on 3D Map' : 'Lihat di Peta 3D'}
            </Link>
          )}
        </div>

        <article className="card-surface" style={{ padding: '28px' }}>
          {item.imageUrl && (
            <CulturalImage
              src={item.imageUrl}
              alt={item.imageAlt ?? item.name}
              credit={item.imageCredit}
              license={item.imageLicense}
              objectPosition={item.imageObjectPosition}
              objectFit={item.imageObjectFit}
              variant="hero"
              priority
            />
          )}
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {puakName} · {item.architectureStyle}
          </div>
          <h1 style={{ margin: '6px 0 12px' }}>{item.name}</h1>
          <p style={{ fontSize: '1.05rem' }}>{item.description}</p>

          {item.parts.length > 0 && (
            <div style={{ marginTop: '16px', padding: '14px', borderRadius: '10px', background: 'var(--color-surface-subtle)' }}>
              <strong>{lang === 'en' ? 'Key Architectural Elements:' : 'Bagian Utama & Ornamen:'}</strong>
              <ul style={{ margin: '8px 0 0', paddingLeft: '20px' }}>
                {item.parts.map((part) => (
                  <li key={part} style={{ marginBottom: '4px' }}>
                    {part}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <footer style={{ marginTop: '24px', paddingTop: '14px', borderTop: '1px solid var(--color-border-subtle)', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
            {lang === 'en' ? 'Locations:' : 'Lokasi terkait:'}{' '}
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
