import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { SongPlayerCard } from '@/components/SongPlayerCard';

export const metadata: Metadata = {
  title: 'Katalog Lagu & Musik Batak',
  description: 'Metadata lagu daerah Batak, sejarah pencipta, dan tautan resmi sesuai UU Hak Cipta No. 28/2014.',
};

export default async function SongsPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="songs" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Batak Folk Songs & Music Catalog' : 'Lagu & Musik Daerah'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'In compliance with Indonesian Copyright Law No. 28/2014, protected modern works show metadata and official rights-holder links, while traditional folklore (EBT) entries carry verified transcripts.'
            : 'Mematuhi UU Hak Cipta No. 28 Tahun 2014: karya berhak cipta menampilkan metadata & tautan resmi pemegang hak, sedangkan lagu rakyat tradisional (EBT) dilengkapi transkrip terverifikasi.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {bundle.songs.map((s) => (
            <SongPlayerCard key={s.slug} song={s} lang={lang} />
          ))}
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
