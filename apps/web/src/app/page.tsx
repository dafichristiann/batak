import { getPuakGeoJson, getServerSeedBundle } from '@/lib/data';
import { BatakMapExplorer } from '@/components/BatakMapExplorer';

export default function HomePage() {
  const bundleId = getServerSeedBundle('id');
  const bundleEn = getServerSeedBundle('en');
  const puakGeoJson = getPuakGeoJson();

  return <BatakMapExplorer bundleId={bundleId} bundleEn={bundleEn} puakGeoJson={puakGeoJson} />;
}
