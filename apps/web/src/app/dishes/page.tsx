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
    title: lang === 'en' ? 'Traditional Batak Cuisine · Tanah Batak' : 'Kuliner & Minuman Khas Tanah Batak',
    description:
      lang === 'en'
        ? 'Explore highland dishes across the six Batak groups with clear ingredients and Halal / Non-Halal labeling.'
        : 'Eksplorasi hidangan khas enam puak Batak dengan penandaan status halal dan non-halal yang transparan.',
  };
}

export default async function DishesListPage({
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
      <SiteHeader active="dishes" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Traditional Batak Cuisine' : 'Kuliner & Sajian Khas Tanah Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Authentic highland dishes across all six groups with transparent dietary status badges.'
            : 'Mengenal kuliner khas dari setiap puak disertai informasi bahan utama dan penandaan halal/non-halal yang jelas.'}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {bundle.dishes.map((d) => (
            <article
              key={d.slug}
              className="card-surface"
              style={{ padding: d.imageUrl ? 0 : '20px', overflow: 'hidden', display: 'flex', flexDirection: 'column', minWidth: 0 }}
            >
              {d.imageUrl && (
                <CulturalImage
                  src={d.imageUrl}
                  alt={d.imageAlt ?? d.title}
                  objectPosition={d.imageObjectPosition}
                  objectFit={d.imageObjectFit}
                  variant="card"
                />
              )}
              <div style={d.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', fontWeight: 700 }}>
                  <span style={{ color: 'var(--color-accent-secondary)' }}>{puakName(d.puakSlug)}</span>
                  <span style={{ color: d.dietaryStatus === 'non_halal' ? 'var(--color-status-warning)' : 'var(--color-status-success)' }}>
                    {d.dietaryStatus === 'non_halal' ? 'Non-Halal' : 'Halal'}
                  </span>
                </div>
                <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>
                  <Link href={withLang(`/dishes/${d.slug}`, lang)} style={{ color: 'var(--color-text-primary)' }}>
                    {d.title}
                  </Link>
                </h2>
                <p style={{ margin: '0 0 12px', fontSize: '0.9rem', flex: 1 }}>{d.body}</p>
                <Link href={withLang(`/dishes/${d.slug}`, lang)} style={{ fontWeight: 700, fontSize: '0.85rem', marginTop: 'auto' }}>
                  {lang === 'en' ? 'View Ingredients & Context →' : 'Lihat Bahan & Konteks Adat →'}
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
