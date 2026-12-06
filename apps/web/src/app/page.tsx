import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getServerSeedBundle, projectLandingBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';
import { TanahBatakLanding } from '@/components/TanahBatakLanding';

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
        ? 'Tanah Batak — Cultural Atlas & 3D Interactive Lake Toba Map'
        : 'Tanah Batak — Atlas Budaya & Peta 3D Interaktif',
    description:
      lang === 'en'
        ? 'Explore Lake Toba in interactive 3D, trace 41+ clans across six Batak groups, convert Surat Batak script, and browse verified textiles and architecture.'
        : 'Platform edukasi dan pelestarian geografi serta budaya enam puak Batak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing) berbasis peta 3D interaktif dan arsip terverifikasi.',
    alternates: {
      canonical: lang === 'en' ? '/?lang=en' : '/',
      languages: {
        id: '/',
        en: '/?lang=en',
      },
    },
    openGraph: {
      locale: lang === 'en' ? 'en_US' : 'id_ID',
      title:
        lang === 'en'
          ? 'Tanah Batak — Cultural Atlas & 3D Interactive Lake Toba Map'
          : 'Tanah Batak — Atlas Budaya & Peta 3D Interaktif',
      description:
        lang === 'en'
          ? 'Interactive 3D Toba caldera map paired with verified cultural archives for Toba, Karo, Simalungun, Pakpak, Angkola, and Mandailing.'
          : 'Jelajahi Danau Toba dan warisan enam puak Batak melalui peta 3D interaktif dan basis data budaya terverifikasi.',
    },
  };
}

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

  const initialLang = resolveLocale(sp.lang);
  const bundleId = projectLandingBundle(getServerSeedBundle('id'));
  const bundleEn = projectLandingBundle(getServerSeedBundle('en'));

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tanahbatak.id';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${baseUrl}/#website`,
        url: baseUrl,
        name: 'Tanah Batak',
        inLanguage: initialLang === 'en' ? 'en-US' : 'id-ID',
        description:
          initialLang === 'en'
            ? 'Interactive 3D cultural atlas and verified archive for the six Batak groups around Lake Toba.'
            : 'Atlas budaya dan peta 3D interaktif Kaldera Danau Toba untuk enam puak Batak.',
        potentialAction: {
          '@type': 'SearchAction',
          target: `${baseUrl}/arsip?q={search_term_string}`,
          'query-input': 'required name=search_term_string',
        },
      },
      {
        '@type': 'Dataset',
        '@id': `${baseUrl}/#dataset`,
        name: initialLang === 'en' ? 'Tanah Batak Cultural Heritage Archive' : 'Arsip Budaya Tanah Batak',
        description:
          initialLang === 'en'
            ? 'Structured ethnographic archive covering 6 Batak regions, 23 heritage sites, 41+ clans, Surat Batak variants, Ulos textiles, and traditional houses.'
            : 'Basis data terstruktur mencakup 6 Puak Batak, 23 lokasi geografis, 41+ marga, varian Surat Batak, Ulos, kuliner, lagu, dan rumah adat.',
        creator: {
          '@type': 'Person',
          name: 'Dafi Christian',
          url: `${baseUrl}/profil`,
        },
        inLanguage: ['id', 'en'],
        license: 'https://creativecommons.org/licenses/by-sa/4.0/',
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <TanahBatakLanding bundleId={bundleId} bundleEn={bundleEn} initialLang={initialLang} />
    </>
  );
}
