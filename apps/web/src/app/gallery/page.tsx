import Link from 'next/link';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { GalleryAudioPreview } from '@/components/GalleryAudioPreview';
import { CulturalImage } from '@/components/CulturalImage';

function formatLicense(raw: string, lang: 'id' | 'en'): string {
  switch (raw.toLowerCase()) {
    case 'cc_by_sa':
      return 'CC BY-SA 4.0';
    case 'cc_by':
      return 'CC BY 4.0';
    case 'public_domain':
      return lang === 'en' ? 'Public Domain' : 'Domain Publik';
    case 'written_permission':
      return lang === 'en' ? 'Written Permission' : 'Izin Tertulis';
    case 'own':
      return lang === 'en' ? 'EBT Archive' : 'Arsip EBT';
    default:
      return raw.toUpperCase();
  }
}

export const metadata: Metadata = {
  title: 'Galeri Budaya & Rekaman Berlisensi',
  description: 'Arsip visual dan audio edukatif Tanah Batak dengan keterangan lisensi terbuka, izin tertulis, dan atribusi penuh per media.',
};

export default async function GalleryPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const puakName = (slug: string) => bundle.puak.find((p) => p.slug === slug)?.name ?? slug;

  return (
    <>
      <SiteHeader active="gallery" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Licensed Cultural Media Gallery' : 'Galeri Foto & Audio Berlisensi'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '68ch' }}>
          {lang === 'en'
            ? 'Every media card explicitly carries its license classification, source URL, attribution, and WCAG alternative description.'
            : 'Setiap entri media menampilkan status lisensi eksplisit (Public Domain, CC BY/BY-SA, Izin Tertulis, atau EBT internal) beserta atribusi penuh.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '18px' }}>
          {bundle.mediaGallery.map((m) => (
            <article key={m.id} className="card-surface" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              {m.imageUrl ? (
                <div style={{ position: 'relative', height: '190px', overflow: 'hidden', background: 'var(--color-surface-subtle)' }}>
                  <CulturalImage src={m.imageUrl} alt={m.altText} variant="card" className="gallery-card-cover" />
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(20, 18, 16, 0.82) 0%, rgba(20, 18, 16, 0.14) 60%)',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                      color: '#FFFDF8',
                      pointerEvents: 'none',
                    }}
                  >
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.92 }}>
                      {m.mediaType === 'audio' ? (lang === 'en' ? 'Audio Study · EBT' : 'Studi Audio · EBT') : (lang === 'en' ? 'Visual Heritage' : 'Arsip Visual')} · Puak {puakName(m.puakSlug)}
                    </span>
                    <strong style={{ fontSize: '1.02rem', lineHeight: 1.3 }}>{m.title}</strong>
                  </div>
                </div>
              ) : (
                <div
                  role="img"
                  aria-label={m.altText}
                  style={{
                    height: '150px',
                    background: `linear-gradient(135deg, ${m.accentPalette[0]} 0%, ${m.accentPalette[1]} 55%, ${m.accentPalette[2]} 100%)`,
                    padding: '16px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    color: '#FFFDF8',
                  }}
                >
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {m.mediaType === 'audio' ? (lang === 'en' ? 'Audio Study · EBT' : 'Studi Audio · EBT') : (lang === 'en' ? 'Visual Heritage' : 'Arsip Visual')} · Puak {puakName(m.puakSlug)}
                  </span>
                  <strong style={{ fontSize: '1.05rem', lineHeight: 1.3 }}>{m.title}</strong>
                </div>
              )}

              <div style={{ padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                <p style={{ margin: 0, fontSize: '0.9rem' }}>{m.caption}</p>
                <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                  <strong>{lang === 'en' ? 'License:' : 'Lisensi:'}</strong>{' '}
                  <a href={m.licenseUrl} target="_blank" rel="noopener noreferrer">
                    {formatLicense(m.licenseType, lang)}
                  </a>
                  <br />
                  <strong>{lang === 'en' ? 'Attribution:' : 'Atribusi:'}</strong> {m.attribution}
                </div>
                <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '6px' }}>
                  {m.mediaType === 'audio' && (
                    <GalleryAudioPreview label={lang === 'en' ? 'Play Rhythm Study' : 'Putar Studi Ritme'} />
                  )}
                  <Link
                    href={m.placeSlug ? withLang(`/places/${m.placeSlug}`, lang) : withLang(`/puak/${m.puakSlug}`, lang)}
                    className="btn-secondary"
                    style={{ minHeight: '38px', fontSize: '0.82rem' }}
                  >
                    {lang === 'en' ? 'View Linked Site' : 'Buka Lokasi Terkait'}
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
