import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { GlossaryClient } from '@/components/GlossaryClient';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  return {
    title: lang === 'en' ? 'Batak Cultural & Kinship Glossary · Tanah Batak' : 'Glosarium Istilah Adat Batak · Tanah Batak',
    description:
      lang === 'en'
        ? 'Cross-regional Batak glossary covering kinship, ceremonial textiles, architecture, and musical traditions across six groups.'
        : 'Daftar istilah adat dan kekerabatan lintas puak Toba, Karo, Simalungun, Pakpak, Angkola, dan Mandailing.',
  };
}

export default async function GlossaryPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="glossary" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Batak Cultural & Kinship Glossary' : 'Glosarium Istilah Adat Tanah Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Cross-regional vocabulary covering kinship roles, manuscripts, ceremonial textiles, and traditional music.'
            : 'Rujukan kosakata adat lintas puak dengan variasi istilah lokal antara Toba, Karo, Simalungun, Pakpak, Angkola, dan Mandailing.'}
        </p>
        <GlossaryClient terms={bundle.glossaryTerms} puakList={bundle.puak} lang={lang} />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
