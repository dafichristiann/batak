import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { SongPlayerCard } from '@/components/SongPlayerCard';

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
  const song = bundle.songs.find((s) => s.slug === slug);
  if (!song) return { title: lang === 'en' ? 'Song Not Found' : 'Lagu Tidak Ditemukan' };
  return { title: `${song.title} · Tanah Batak`, description: song.desc };
}

export default async function SongDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const song = bundle.songs.find((s) => s.slug === slug);
  if (!song) notFound();

  return (
    <>
      <SiteHeader active="songs" lang={lang} />
      <main id="main-content" style={{ maxWidth: '820px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/songs', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'All Songs' : 'Katalog Lagu'}
          </Link>
          {song.placeSlugs[0] && (
            <Link href={withLang(`/peta?place=${song.placeSlugs[0]}&tab=song`, lang)} className="btn-primary">
              {lang === 'en' ? 'Open on 3D Map' : 'Lihat di Peta 3D'}
            </Link>
          )}
        </div>
        <SongPlayerCard song={song} lang={lang} />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
