import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { CulturalImage } from '@/components/CulturalImage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const h = bundle.historyEvents.find((e) => e.slug === slug);
  if (!h) return { title: 'Peristiwa Tidak Ditemukan' };
  return { title: h.title, description: h.body };
}

export default async function HistoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const h = bundle.historyEvents.find((e) => e.slug === slug);
  if (!h) notFound();

  return (
    <>
      <SiteHeader active="history" />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href="/history" className="btn-secondary">← Linimasa Sejarah</Link>
          {h.placeSlugs[0] && (
            <Link href={`/peta?place=${h.placeSlugs[0]}&tab=history_event`} className="btn-primary">
              Lihat di Peta 3D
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
            />
          )}
          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {h.eraLabel} {h.eventDate ? `· ${h.eventDate}` : ''}
          </div>
          <h1 style={{ margin: '6px 0 12px' }}>{h.title}</h1>
          <p style={{ fontSize: '1.05rem' }}>{h.body}</p>
        </article>
      </main>
    </>
  );
}
