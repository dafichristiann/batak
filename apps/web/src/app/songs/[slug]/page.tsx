import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { SongPlayerCard } from '@/components/SongPlayerCard';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const song = bundle.songs.find((s) => s.slug === slug);
  if (!song) return { title: 'Lagu Tidak Ditemukan' };
  return { title: song.title, description: song.desc };
}

export default async function SongDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const song = bundle.songs.find((s) => s.slug === slug);
  if (!song) notFound();

  return (
    <>
      <SiteHeader active="songs" />
      <main id="main-content" style={{ maxWidth: '820px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href="/songs" className="btn-secondary">← Katalog Lagu</Link>
          {song.placeSlugs[0] && (
            <Link href={`/peta?place=${song.placeSlugs[0]}&tab=song`} className="btn-primary">
              Lihat di Peta 3D
            </Link>
          )}
        </div>
        <SongPlayerCard song={song} />
      </main>
    </>
  );
}
