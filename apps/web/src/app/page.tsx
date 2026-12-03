import { redirect } from 'next/navigation';
import { getServerSeedBundle } from '@/lib/data';
import { TanahBatakLanding } from '@/components/TanahBatakLanding';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ puak?: string; place?: string; tab?: string; layers?: string; lang?: string }>;
}) {
  const sp = await searchParams;
  if (sp.puak || sp.place) {
    const params = new URLSearchParams();
    if (sp.lang === 'en') params.set('lang', 'en');
    if (sp.puak) params.set('puak', sp.puak);
    if (sp.place) params.set('place', sp.place);
    if (sp.tab) params.set('tab', sp.tab);
    if (sp.layers) params.set('layers', sp.layers);
    redirect(`/peta?${params.toString()}`);
  }

  const initialLang = sp.lang === 'en' ? 'en' : 'id';
  const bundleId = getServerSeedBundle('id');
  const bundleEn = getServerSeedBundle('en');

  return <TanahBatakLanding bundleId={bundleId} bundleEn={bundleEn} initialLang={initialLang} />;
}
