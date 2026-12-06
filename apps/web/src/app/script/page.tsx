import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ScriptConverterClient } from '@/components/ScriptConverterClient';

export const metadata: Metadata = {
  title: 'Pengenalan & Konverter Surat Batak (5 Varian)',
  description: 'Konverter Latin ke Surat Batak Unicode logical order untuk varian Toba, Karo, Simalungun, Pakpak, dan Angkola-Mandailing (U+1BF2, U+1BF3, U+1BE6).',
};

export default async function ScriptPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = sp.lang === 'en' ? 'en' : 'id';

  return (
    <>
      <SiteHeader active="script" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Surat Batak Script Guide & Converter' : 'Pengenalan & Konverter Surat Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Logical-order Unicode Batak script transliterator (U+1BC0–U+1BFF) covering all five regional variants, Panongonan (U+1BF3), Pangolat (U+1BF2), and Mandailing Tompi (U+1BE6).'
            : 'Konverter aksara Surat Batak (Unicode U+1BC0–U+1BFF) dalam urutan logis untuk lima varian regional, membedakan Pangolat (U+1BF2), Panongonan (U+1BF3), serta tanda Tompi Mandailing (U+1BE6).'}
        </p>
        <ScriptConverterClient lang={lang} />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
