import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { ClansDirectoryClient } from '@/components/ClansDirectoryClient';

export const metadata: Metadata = {
  title: 'Direktori Marga & Merga Batak',
  description: 'Cari dan filter marga Batak beserta asal wilayah, persebaran lintas puak, dan variasi ejaan.',
};

export default function ClansPage() {
  const bundle = getServerSeedBundle();

  return (
    <>
      <SiteHeader active="clans" />
      <main id="main-content" style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>Direktori Marga &amp; Merga</h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '65ch' }}>
          Memuat {bundle.clans.length} marga terverifikasi awal (mendukung persebaran lintas puak dan pencarian toleran typo).
        </p>
        <ClansDirectoryClient clans={bundle.clans} puakList={bundle.puak} />
      </main>
    </>
  );
}
