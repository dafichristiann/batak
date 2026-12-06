import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';
import { CreatorProfileClient } from '@/components/CreatorProfileClient';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  return {
    title: lang === 'en' ? 'Creator Profile · Dafi Christian · Tanah Batak' : 'Profil Dafi Christian · Tanah Batak',
    description:
      lang === 'en'
        ? 'Profile of Dafi Christian — creator and developer of the Lake Toba 3D Caldera diorama and six-group Batak cultural archive.'
        : 'Profil Dafi Christian — pencipta dan pengembang platform peta interaktif 3D Kaldera Danau Toba & arsip budaya 6 Puak Tanah Batak.',
  };
}

export default async function ProfilPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);

  return <CreatorProfileClient places={bundle.places} initialLang={lang} />;
}
