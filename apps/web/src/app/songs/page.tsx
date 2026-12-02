import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { SongPlayerCard } from '@/components/SongPlayerCard';

export const metadata: Metadata = {
  title: 'Katalog Lagu & Musik Batak',
  description: 'Metadata lagu daerah Batak, sejarah pencipta, dan tautan resmi sesuai UU Hak Cipta No. 28/2014.',
};

export default function SongsPage() {
  const bundle = getServerSeedBundle();

  return (
    <>
      <SiteHeader active="songs" />
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>Lagu &amp; Musik Daerah</h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          Mematuhi UU Hak Cipta No. 28 Tahun 2014: karya berhak cipta menampilkan metadata &amp; tautan resmi pemegang hak,
          sedangkan lagu rakyat tradisional (EBT) dilengkapi transkrip terverifikasi.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          {bundle.songs.map((s) => (
            <SongPlayerCard key={s.slug} song={s} />
          ))}
        </div>
      </main>
    </>
  );
}
