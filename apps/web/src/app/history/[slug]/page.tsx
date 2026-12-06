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
  const h = bundle.historyEvents.find((e) => e.slug === slug);
  if (!h) return { title: lang === 'en' ? 'Event Not Found' : 'Peristiwa Tidak Ditemukan' };
  return { title: `${h.title} · Tanah Batak`, description: h.body };
}

export default async function HistoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const h = bundle.historyEvents.find((e) => e.slug === slug);
  if (!h) notFound();

  return (
    <>
      <SiteHeader active="history" lang={lang} />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/history', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'Historical Timeline' : 'Linimasa Sejarah'}
          </Link>
          {h.placeSlugs[0] && (
            <Link href={withLang(`/peta?place=${h.placeSlugs[0]}&tab=history_event`, lang)} className="btn-primary">
              {lang === 'en' ? 'Open on 3D Map' : 'Lihat di Peta 3D'}
            </Link>
          )}
        </div>

        <article className="card-surface" style={{ padding: '28px' }}>
          {h.imageUrl && (
            <CulturalImage
              src={h.imageUrl}
              alt={h.imageAlt ?? h.title}
              credit={h.imageCredit}
              license={h.imageLicense}
              objectPosition={h.imageObjectPosition}
              objectFit={h.imageObjectFit}
              variant="hero"
              priority
            />
          )}
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {h.eraLabel} {h.eventDate ? `· ${h.eventDate}` : ''}
          </div>
          <h1 style={{ margin: '6px 0 12px' }}>{h.title}</h1>
          <p style={{ fontSize: '1.05rem' }}>{h.body}</p>
        </article>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
