import type { Metadata } from 'next';
import { getServerSeedBundle, projectArchiveBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { BatakArchiveDirectory } from '@/components/BatakArchiveDirectory';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  return {
    title:
      lang === 'en'
        ? 'Cultural & Geographic Directory of Six Batak Regions'
        : 'Arsip Geografi & Budaya Enam Puak Tanah Batak',
    description:
      lang === 'en'
        ? 'Verified bilingual directory covering six Batak regions, 23 heritage sites, 41+ clans, customs, songs, history, ulos, cuisine, tourism, figures, architecture, and glossary.'
        : 'Direktori terverifikasi mencakup enam puak Batak, 23 hotspot geografis, 41+ marga, adat, lagu, sejarah, ulos, kuliner, wisata, tokoh, rumah adat, dan glosarium.',
  };
}

export default async function ArsipPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const full = getServerSeedBundle(lang);
  const projected = projectArchiveBundle(full);

  return (
    <>
      <SiteHeader active="arsip" lang={lang} />
      <BatakArchiveDirectory bundle={projected} initialLang={lang} />
    </>
  );
}
