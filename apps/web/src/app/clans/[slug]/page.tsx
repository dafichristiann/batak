import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { ClanTreeDiagram } from '@/components/ClanTreeDiagram';
import { CulturalImage } from '@/components/CulturalImage';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const clan = bundle.clans.find((c) => c.slug === slug);
  if (!clan) return { title: 'Marga Tidak Ditemukan' };
  return { title: `Marga ${clan.name}`, description: clan.story };
}

export default async function ClanDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const clan = bundle.clans.find((c) => c.slug === slug);
  if (!clan) notFound();

  const originPlace = bundle.places.find((p) => p.slug === clan.originPlace);
  const parent = clan.parentSlug ? bundle.clans.find((c) => c.slug === clan.parentSlug) ?? null : null;
  const siblings = clan.parentSlug
    ? bundle.clans.filter((c) => c.slug !== clan.slug && c.parentSlug === clan.parentSlug)
    : [];
  const children = bundle.clans.filter((c) => c.parentSlug === clan.slug);

  return (
    <>
      <SiteHeader active="clans" />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href="/clans" className="btn-secondary">
            ← Kembali ke Direktori Marga
          </Link>
          <Link href={`/peta?puak=${clan.puakSlugs[0]}&place=${clan.originPlace}&tab=clan`} className="btn-primary">
            Lihat di Peta 3D
          </Link>
        </div>

        <article className="card-surface" style={{ padding: '18px 20px' }}>
          {clan.imageUrl && (
            <CulturalImage
              src={clan.imageUrl}
              alt={clan.imageAlt ?? `Wilayah asal Marga ${clan.name}`}
              credit={clan.imageCredit}
              license={clan.imageLicense}
              objectPosition={clan.imageObjectPosition}
              objectFit={clan.imageObjectFit}
              variant="hero"
            />
          )}
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            Persebaran Puak: {clan.puakSlugs.map((s) => bundle.puak.find((p) => p.slug === s)?.name ?? s).join(', ')}
          </div>
          <h1 style={{ margin: '4px 0 6px' }}>Marga {clan.name}</h1>
          {clan.aliases.length > 0 && (
            <p style={{ margin: '0 0 10px', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
              Variasi penulisan: {clan.aliases.join(', ')}
            </p>
          )}
          <p style={{ color: 'var(--color-text-secondary)' }}>{clan.story}</p>

          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '9px',
              background: 'var(--color-surface-subtle)',
              marginTop: '14px',
            }}
          >
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>Lokasi Asal</dt>
              <dd style={{ margin: 0, fontWeight: 700 }}>
                {originPlace ? <Link href={`/places/${originPlace.slug}`}>{originPlace.name}</Link> : clan.originPlace}
              </dd>
            </div>
            {parent && (
              <div>
                <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>Rumpun / Induk</dt>
                <dd style={{ margin: 0, fontWeight: 700 }}>
                  <Link href={`/clans/${parent.slug}`}>{parent.name}</Link>
                </dd>
              </div>
            )}
          </dl>

          <ClanTreeDiagram target={clan} parent={parent} siblings={siblings} childrenClans={children} />

          <footer style={{ marginTop: '18px', paddingTop: '12px', borderTop: '1px solid var(--color-border-subtle)', fontSize: '0.74rem', color: 'var(--color-text-secondary)' }}>
            Sumber rujukan: {bundle.sources[0]?.citation}
          </footer>
        </article>
      </main>
    </>
  );
}
