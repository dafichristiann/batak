import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CulturalImage } from '@/components/CulturalImage';

export const metadata: Metadata = {
  title: 'Sejarah & Linimasa Tanah Batak',
  description: 'Linimasa peristiwa sejarah Tanah Batak terhubung ke lokasi di Sumatera Utara.',
};

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const sorted = [...bundle.historyEvents].sort((a, b) => (a.yearStart ?? 0) - (b.yearStart ?? 0));

  return (
    <>
      <SiteHeader active="history" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'History & Cultural Timeline' : 'Sejarah & Linimasa'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '65ch' }}>
          {lang === 'en'
            ? 'Covering ancestral traditions, the ancient port of Barus, the Sisingamangaraja Dynasty, spiritual movements, and modern history.'
            : 'Mencakup era leluhur, niaga kuno Barus, Dinasti Sisingamangaraja, hingga sejarah kepercayaan dan kolonial secara berimbang.'}
        </p>

        <ol style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {sorted.map((h) => (
            <li key={h.slug} className="card-surface" style={{ padding: '18px 20px' }}>
              <div className={h.imageUrl ? 'cultural-list-row' : undefined}>
                {h.imageUrl && (
                  <CulturalImage
                    src={h.imageUrl}
                    alt={h.imageAlt ?? h.title}
                    objectPosition={h.imageObjectPosition}
                    objectFit={h.imageObjectFit}
                    variant="card"
                  />
                )}
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                    {h.eraLabel} {h.eventDate ? `· (${h.eventDate})` : ''}
                  </div>
                  <h2 style={{ margin: '4px 0 8px', fontSize: '1.2rem' }}>
                    <Link href={withLang(`/history/${h.slug}`, lang)} style={{ color: 'var(--color-text-primary)' }}>
                      {h.title}
                    </Link>
                  </h2>
                  <p style={{ margin: '0 0 10px', fontSize: '0.9375rem' }}>{h.body}</p>
                  <Link href={withLang(`/history/${h.slug}`, lang)} style={{ fontWeight: 700, fontSize: '0.85rem' }}>
                    {lang === 'en' ? 'Read Historical Entry →' : 'Baca Detail Peristiwa →'}
                  </Link>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
