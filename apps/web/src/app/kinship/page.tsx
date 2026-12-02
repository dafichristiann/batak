import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { KinshipCheckerClient } from '@/components/KinshipCheckerClient';

export const metadata: Metadata = {
  title: 'Cek Hubungan Kekerabatan Antar Marga',
  description: 'Telusuri relasi historis rumpun marga lintas enam puak Tanah Batak beserta anjuran validasi tetua adat.',
};

export default async function KinshipPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' ? 'en' : 'id';
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="kinship" lang={lang} />
      <main id="main-content" style={{ maxWidth: '960px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Clan Kinship Relationship Checker (F-23)' : 'Cek Hubungan Kekerabatan Antar Marga (F-23)'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Check recorded ancestral branch paths across 41 clans while respecting local elder validation.'
            : 'Menelusuri kedekatan garis rumpun marga dalam graf silsilah historis tercatat lintas 41 marga di enam puak.'}
        </p>
        <KinshipCheckerClient clans={bundle.clans} initialFrom={sp.from} lang={lang} />
      </main>
    </>
  );
}
