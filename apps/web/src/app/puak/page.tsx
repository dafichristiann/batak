import Link from 'next/link';
import type { Metadata } from 'next';
import { BATAK_BCP47_TAGS } from '@tanah-batak/shared';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CulturalImage } from '@/components/CulturalImage';

const PUAK_SPECIMENS: Record<string, { bcp47: string; sample: string }> = {
  toba: { bcp47: BATAK_BCP47_TAGS.toba.script, sample: 'ᯂᯬᯒᯘ᯲' },
  karo: { bcp47: BATAK_BCP47_TAGS.karo.script, sample: 'ᯕᯧᯐᯮᯀᯱᯋᯀᯱ' },
  simalungun: { bcp47: BATAK_BCP47_TAGS.simalungun.script, sample: 'ᯂᯬᯒᯘ᯳' },
  pakpak: { bcp47: BATAK_BCP47_TAGS.pakpak.script, sample: 'ᯉᯇᯮᯀᯂ᯲' },
  angkola: { bcp47: BATAK_BCP47_TAGS.angkola.script, sample: 'ᯂᯬᯒᯘ᯲' },
  mandailing: { bcp47: BATAK_BCP47_TAGS.mandailing.script, sample: 'ᯂᯬᯒᯘ᯲' },
};

export const metadata: Metadata = {
  title: 'Profil Enam Puak Batak',
  description: 'Mengenal enam puak Batak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing) beserta sistem kekerabatan dan aksara masing-masing.',
};

export default async function PuakIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ lang?: string }>;
}) {
  const sp = await searchParams;
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);

  return (
    <>
      <SiteHeader active="puak" lang={lang} />
      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        <h1 style={{ margin: '0 0 8px' }}>
          {lang === 'en' ? 'Six Regions (Puak) of Tanah Batak' : 'Enam Puak Tanah Batak'}
        </h1>
        <p style={{ margin: '0 0 24px', color: 'var(--color-text-secondary)', maxWidth: '65ch' }}>
          {lang === 'en'
            ? 'Each Batak region carries its own kinship terminology, clan lineage order, traditional house architecture, and Surat Batak script variant.'
            : 'Setiap puak memiliki sistem kekerabatan, istilah marga/merga, rumah adat, dan varian Surat Batak masing-masing.'}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))', gap: '18px' }}>
          {bundle.puak.map((p) => {
            const spec = PUAK_SPECIMENS[p.slug] ?? PUAK_SPECIMENS.toba;
            return (
              <article
                key={p.slug}
                className={`card-surface ${p.imageUrl ? 'archive-card--media' : ''}`}
                style={{
                  padding: p.imageUrl ? 0 : '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                  borderTop: `3px solid ${p.colorLightHex}`,
                }}
              >
                {p.imageUrl && (
                  <CulturalImage
                    src={p.imageUrl}
                    alt={p.imageAlt ?? `Puak ${p.name}`}
                    objectPosition={p.imageObjectPosition}
                    objectFit={p.imageObjectFit}
                    variant="card"
                  />
                )}
                <div style={p.imageUrl ? { padding: '18px 20px 20px', display: 'flex', flexDirection: 'column', flex: 1 } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
                  <div className="puak-card-top">
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '7px', fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                      <span style={{ width: '8px', height: '8px', borderRadius: '999px', background: p.colorLightHex, flexShrink: 0 }} aria-hidden="true" />
                      <span>{p.kinshipSystem} · {p.scriptLabel}</span>
                    </div>
                    <span lang={spec.bcp47} className="puak-batk-chip" aria-hidden="true">
                      {spec.sample}
                    </span>
                  </div>
                  <h2 style={{ margin: '2px 0 8px' }}>
                    <Link href={withLang(`/puak/${p.slug}`, lang)} style={{ color: 'var(--color-text-primary)', textDecoration: 'none' }}>
                      Puak {p.name}
                    </Link>
                  </h2>
                  <p style={{ margin: '0 0 12px', fontSize: '0.9375rem', flex: 1 }}>{p.summary}</p>
                  <div style={{ fontSize: '0.84rem', color: 'var(--color-text-secondary)', marginBottom: '14px' }}>
                    {lang === 'en' ? 'Clan term:' : 'Istilah klen:'} <strong>{p.clanTerm}</strong>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 'auto' }}>
                    <Link href={withLang(`/puak/${p.slug}`, lang)} className="btn-primary">
                      {lang === 'en' ? 'Read Profile →' : 'Baca Profil →'}
                    </Link>
                    <Link href={withLang(`/peta?puak=${p.slug}`, lang)} className="btn-secondary">
                      {lang === 'en' ? '3D Map' : 'Lihat di Peta'}
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
