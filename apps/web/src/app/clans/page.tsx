import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ClansDirectoryClient } from '@/components/ClansDirectoryClient';

export const metadata: Metadata = {
  title: 'Direktori Marga & Merga Batak',
  description: 'Cari dan filter marga Batak beserta asal wilayah, persebaran lintas puak, dan variasi ejaan.',
};

export default async function ClansPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="clans" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Batak Clans & Merga Directory' : 'Direktori Marga & Merga'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '65ch' }}>
          {lang === 'en'
            ? `Browsing ${bundle.clans.length} verified Batak clans across all six regions, including spelling variants and cross-Puak branches.`
            : `Memuat ${bundle.clans.length} marga terverifikasi awal (mendukung persebaran lintas puak dan pencarian toleran typo).`}
        </p>
        <ClansDirectoryClient clans={bundle.clans} puakList={bundle.puak} lang={lang} />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
