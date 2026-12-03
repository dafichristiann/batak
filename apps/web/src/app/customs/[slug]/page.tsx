import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { AlertTriangle } from 'lucide-react';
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
  const cu = bundle.customs.find((c) => c.slug === slug);
  if (!cu) return { title: 'Adat Tidak Ditemukan' };
  return { title: cu.title, description: cu.body };
}

export default async function CustomDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const cu = bundle.customs.find((c) => c.slug === slug);
  if (!cu) notFound();

  return (
    <>
      <SiteHeader active="customs" />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href="/customs" className="btn-secondary">← Daftar Adat</Link>
          {cu.placeSlugs[0] && (
            <Link href={`/peta?place=${cu.placeSlugs[0]}&tab=custom`} className="btn-primary">
              Lihat di Peta 3D
            </Link>
          )}
        </div>

        <article className="card-surface" style={{ padding: '28px' }}>
          {cu.imageUrl && (
            <CulturalImage
              src={cu.imageUrl}
              alt={cu.imageAlt ?? cu.title}
              credit={cu.imageCredit}
              license={cu.imageLicense}
              objectPosition={cu.imageObjectPosition}
              objectFit={cu.imageObjectFit}
              variant="hero"
            />
          )}
          {cu.sensitivity === 'sacred_restricted' && (
            <div
              role="note"
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'var(--color-surface-subtle)',
                color: 'var(--color-status-warning)',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '16px',
              }}
            >
              <AlertTriangle size={18} aria-hidden="true" />
              <span>
                Konten ini membahas tradisi sakral komunitas terkait dan disajikan dengan konsultasi serta penghormatan penuh.
              </span>
            </div>
          )}

          <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            Puak {cu.puakSlug} · Kategori {cu.category}
          </div>
          <h1 style={{ margin: '6px 0 12px' }}>{cu.title}</h1>
          <p style={{ fontSize: '1.05rem' }}>{cu.body}</p>

          <footer style={{ marginTop: '24px', paddingTop: '14px', borderTop: '1px solid var(--color-border-subtle)', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
            Lokasi terkait: {cu.placeSlugs.map((ps, i) => (
              <span key={ps}>
                {i > 0 ? ', ' : ''}
                <Link href={`/places/${ps}`}>{ps}</Link>
              </span>
            ))}
          </footer>
        </article>
      </main>
    </>
  );
}
