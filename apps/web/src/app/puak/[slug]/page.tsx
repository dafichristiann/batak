import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BATAK_BCP47_TAGS } from '@tanah-batak/shared';
import { getServerSeedBundle } from '@/lib/data';
import { SiteHeader } from '@/components/SiteHeader';

const SPECIMEN_BATK: Record<string, { bcp47: string; sample: string; gloss: string }> = {
  toba: { bcp47: BATAK_BCP47_TAGS.toba.script, sample: 'ᯂᯬᯒᯘ᯲', gloss: 'Horas (Surat Toba)' },
  karo: { bcp47: BATAK_BCP47_TAGS.karo.script, sample: 'ᯕᯧᯐᯮᯀᯱᯋᯀᯱ', gloss: 'Mejuah-juah (Surat Karo)' },
  simalungun: { bcp47: BATAK_BCP47_TAGS.simalungun.script, sample: 'ᯂᯬᯒᯘ᯳', gloss: 'Horas (Surat Timur)' },
  pakpak: { bcp47: BATAK_BCP47_TAGS.pakpak.script, sample: 'ᯉᯇᯮᯀᯂ᯲', gloss: 'Njuah-juah (ilustrasi aksara Dairi)' },
  angkola: { bcp47: BATAK_BCP47_TAGS.angkola.script, sample: 'ᯂᯬᯒᯘ᯲', gloss: 'Horas (Surat Angkola-Mandailing)' },
  mandailing: { bcp47: BATAK_BCP47_TAGS.mandailing.script, sample: 'ᯂᯬᯒᯘ᯲', gloss: 'Horas (Surat Mandailing)' },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const puak = bundle.puak.find((p) => p.slug === slug);
  if (!puak) return { title: 'Puak Tidak Ditemukan' };
  return {
    title: `Puak ${puak.name}`,
    description: puak.summary,
  };
}

export default async function PuakDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const bundle = getServerSeedBundle();
  const puak = bundle.puak.find((p) => p.slug === slug);
  if (!puak) notFound();

  const places = bundle.places.filter((pl) => pl.puakSlugs.includes(puak.slug));
  const clans = bundle.clans.filter((c) => c.puakSlugs.includes(puak.slug));
  const customs = bundle.customs.filter((cu) => cu.puakSlug === puak.slug);
  const ulos = bundle.ulos.filter((u) => u.puakSlug === puak.slug);
  const dishes = bundle.dishes.filter((d) => d.puakSlug === puak.slug);
  const routes = bundle.tourismRoutes.filter((t) => t.puakSlug === puak.slug);
  const figures = bundle.figures.filter((f) => f.puakSlug === puak.slug);
  const houses = bundle.houses.filter((h) => h.puakSlug === puak.slug);
  const specimen = SPECIMEN_BATK[puak.slug] ?? SPECIMEN_BATK.toba;

  return (
    <>
      <SiteHeader active="puak" />
      <main id="main-content" style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <Link href={`/?puak=${puak.slug}`} className="btn-secondary" style={{ marginBottom: '16px' }}>
          ← Lihat Puak {puak.name} di Peta 3D
        </Link>

        <article className="card-surface" style={{ padding: '18px 20px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            Sistem Kekerabatan: {puak.kinshipSystem} · {puak.scriptLabel}
          </div>
          <h1 style={{ margin: '4px 0 8px' }}>Puak {puak.name}</h1>
          <p style={{ marginTop: 0, color: 'var(--color-text-secondary)' }}>{puak.summary}</p>

          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '9px',
              background: 'var(--color-surface-subtle)',
              margin: '14px 0',
            }}
          >
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>Istilah Klen</dt>
              <dd style={{ margin: 0, fontWeight: 700 }}>{puak.clanTerm}</dd>
            </div>
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>Aksara Daerah</dt>
              <dd style={{ margin: 0, fontWeight: 700 }}>
                {puak.scriptLabel}{' '}
                <span lang={specimen.bcp47} style={{ display: 'inline-block', marginLeft: '8px' }}>
                  {specimen.sample}
                </span>
              </dd>
            </div>
          </dl>

          {!puak.mvpReady && (
            <div
              role="note"
              style={{
                padding: '12px 14px',
                borderRadius: '10px',
                background: 'var(--color-surface-subtle)',
                color: 'var(--color-status-info)',
                fontWeight: 600,
                marginBottom: '20px',
              }}
            >
              Konten hotspot mendetail untuk Puak {puak.name} dijadwalkan pada Fase 2. Ringkasan kekerabatan dan
              relasi lintas wilayah sudah aktif.
            </div>
          )}

          <h2>Lokasi Terhubung ({places.length})</h2>
          <ul>
            {places.map((pl) => (
              <li key={pl.slug}>
                <Link href={`/places/${pl.slug}`}>{pl.name}</Link>
              </li>
            ))}
          </ul>

          <h2>{puak.clanTerm} Terdaftar ({clans.length})</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '20px' }}>
            {clans.map((c) => (
              <Link key={c.slug} href={`/clans/${c.slug}`} className="btn-secondary" style={{ minHeight: '34px', fontSize: '0.85rem' }}>
                {c.name}
              </Link>
            ))}
          </div>

          <h2>Adat & Kekerabatan ({customs.length})</h2>
          <ul>
            {customs.map((cu) => (
              <li key={cu.slug}>
                <Link href={`/customs/${cu.slug}`}>{cu.title}</Link>
              </li>
            ))}
          </ul>

          {(ulos.length > 0 || dishes.length > 0 || houses.length > 0 || figures.length > 0 || routes.length > 0) && (
            <>
              <h2>Tenun, Kuliner, Tokoh, Rute &amp; Rumah Adat</h2>
              <ul>
                {houses.map((hs) => (
                  <li key={hs.slug}>
                    Rumah Adat: <Link href={`/houses/${hs.slug}`}>{hs.name}</Link>
                  </li>
                ))}
                {ulos.map((u) => (
                  <li key={u.slug}>
                    {u.localTerm}: <Link href={`/ulos/${u.slug}`}>{u.title}</Link>
                  </li>
                ))}
                {dishes.map((d) => (
                  <li key={d.slug}>
                    Kuliner: <Link href={`/dishes/${d.slug}`}>{d.title}</Link>
                  </li>
                ))}
                {figures.map((fg) => (
                  <li key={fg.slug}>
                    Tokoh: <Link href={`/figures/${fg.slug}`}>{fg.name}</Link>
                  </li>
                ))}
                {routes.map((rt) => (
                  <li key={rt.slug}>
                    Rute Wisata: <Link href={`/tourism/${rt.slug}`}>{rt.title}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </article>
      </main>
    </>
  );
}
