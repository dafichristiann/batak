import type { Metadata } from 'next';
import { getPuakGeoJson, getServerSeedBundle } from '@/lib/data';
import { BatakMapExplorer } from '@/components/BatakMapExplorer';

export const metadata: Metadata = {
  title: 'Peta 3D Interaktif',
  description:
    'Jelajahi diorama Kaldera Danau Toba, wilayah enam puak Batak, 23 situs budaya, dan tur terpandu secara interaktif dalam mode 3D, 2D, dan Daftar.',
};

export default function PetaPage() {
  const bundleId = getServerSeedBundle('id');
  const bundleEn = getServerSeedBundle('en');
  const puakGeoJson = getPuakGeoJson();

  return <BatakMapExplorer bundleId={bundleId} bundleEn={bundleEn} puakGeoJson={puakGeoJson} />;
}
