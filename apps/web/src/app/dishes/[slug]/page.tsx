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
  const item = bundle.dishes.find((d) => d.slug === slug);
  if (!item) return { title: lang === 'en' ? 'Dish Not Found' : 'Kuliner Tidak Ditemukan' };
  return { title: `${item.title} · Tanah Batak`, description: item.body };
}

export default async function DishDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const item = bundle.dishes.find((d) => d.slug === slug);
  if (!item) notFound();
  const puakName = bundle.puak.find((p) => p.slug === item.puakSlug)?.name ?? item.puakSlug;

  return (
    <>
      <SiteHeader active="dishes" lang={lang} />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/dishes', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'All Cuisine' : 'Daftar Kuliner'}
          </Link>
          {item.placeSlugs[0] && (
            <Link href={withLang(`/peta?place=${item.placeSlugs[0]}&tab=dish`, lang)} className="btn-primary">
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
          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', fontSize: '0.85rem', fontWeight: 700 }}>
            <span style={{ color: 'var(--color-accent-secondary)' }}>{puakName}</span>
            <span style={{ color: item.dietaryStatus === 'non_halal' ? 'var(--color-status-warning)' : 'var(--color-status-success)' }}>
              {item.dietaryStatus === 'non_halal' ? 'Non-Halal' : 'Halal'}
            </span>
          </div>
          <h1 style={{ margin: '6px 0 12px' }}>{item.title}</h1>
          <p style={{ fontSize: '1.05rem' }}>{item.body}</p>
          <div style={{ marginTop: '16px', padding: '14px', borderRadius: '10px', background: 'var(--color-surface-subtle)' }}>
            <strong>{lang === 'en' ? 'Key Ingredients & Spices:' : 'Bahan & Rempah Utama:'}</strong>
            <p style={{ margin: '6px 0 0' }}>{item.ingredients}</p>
          </div>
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
