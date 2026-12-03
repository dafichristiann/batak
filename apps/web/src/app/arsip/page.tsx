import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';
import { BatakArchiveDirectory } from '@/components/BatakArchiveDirectory';

export const metadata: Metadata = {
  title: 'Arsip Geografi & Budaya Enam Puak Tanah Batak',
  description:
    'Direktori terverifikasi mencakup enam puak Batak, 23 hotspot geografis, 41+ marga, adat, lagu, sejarah, ulos, kuliner, wisata, tokoh, rumah adat, dan glosarium.',
};

export default function ArsipPage() {
  const bundleId = getServerSeedBundle('id');
  const bundleEn = getServerSeedBundle('en');

  return (
    <>
      <SiteHeader />
      <BatakArchiveDirectory bundleId={bundleId} bundleEn={bundleEn} />
    </>
  );
}
