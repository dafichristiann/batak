import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { BATAK_BCP47_TAGS } from '@tanah-batak/shared';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { CulturalImage } from '@/components/CulturalImage';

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
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const puak = bundle.puak.find((p) => p.slug === slug);
  if (!puak) return { title: lang === 'en' ? 'Region Not Found' : 'Puak Tidak Ditemukan' };
  return {
    title: `${puak.name} · Tanah Batak`,
    description: puak.summary,
  };
}

export default async function PuakDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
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
      <SiteHeader active="puak" lang={lang} />
      <main id="main-content" style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/puak', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'All 6 Regions' : 'Semua 6 Puak'}
          </Link>
          <Link href={withLang(`/peta?puak=${puak.slug}`, lang)} className="btn-primary">
            {lang === 'en' ? `Explore ${puak.name} on 3D Map` : `Lihat ${puak.name} di Peta 3D`}
          </Link>
        </div>

        <article className="card-surface" style={{ padding: '18px 20px' }}>
          {puak.imageUrl && (
            <CulturalImage
              src={puak.imageUrl}
              alt={puak.imageAlt ?? puak.name}
              credit={puak.imageCredit}
              license={puak.imageLicense}
              objectPosition={puak.imageObjectPosition}
              objectFit={puak.imageObjectFit}
              variant="hero"
              priority
            />
          )}
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {lang === 'en' ? 'Kinship System:' : 'Sistem Kekerabatan:'} {puak.kinshipSystem} · {puak.scriptLabel}
          </div>
          <h1 style={{ margin: '4px 0 8px' }}>{puak.name}</h1>
          <p style={{ marginTop: 0, color: 'var(--color-text-secondary)' }}>{puak.summary}</p>

          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '9px',
              background: 'var(--color-surface-subtle)',
              margin: '14px 0',
            }}
          >
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                {lang === 'en' ? 'Clan Terminology' : 'Istilah Klen'}
              </dt>
              <dd style={{ margin: 0, fontWeight: 700 }}>{puak.clanTerm}</dd>
            </div>
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                {lang === 'en' ? 'Regional Script' : 'Aksara Daerah'}
              </dt>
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

          <h2>{lang === 'en' ? `Connected Sites (${places.length})` : `Lokasi Terhubung (${places.length})`}</h2>
          <div className="archive-grid" style={{ marginBottom: '22px' }}>
            {places.map((pl) => (
              <article
                key={pl.slug}
                className={`archive-card ${pl.imageUrl ? 'archive-card--media' : ''}`}
              >
                {pl.imageUrl && (
                  <CulturalImage
                    src={pl.imageUrl}
                    alt={pl.imageAlt ?? pl.name}
                    objectPosition={pl.imageObjectPosition}
                    objectFit={pl.imageObjectFit}
                    variant="card"
                  />
                )}
                <div className={pl.imageUrl ? 'archive-card-body' : undefined}>
                  <h3 className="archive-card-title">
                    <Link href={withLang(`/places/${pl.slug}`, lang)}>{pl.name}</Link>
                  </h3>
                  {pl.description && <p className="archive-card-desc">{pl.description}</p>}
                  <Link href={withLang(`/places/${pl.slug}`, lang)} className="map-drawer-link">
                    {lang === 'en' ? 'Open Site Profile →' : 'Buka Profil Lokasi →'}
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <h2>
            {puak.clanTerm} {lang === 'en' ? `Registered (${clans.length})` : `Terdaftar (${clans.length})`}
          </h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '22px' }}>
            {clans.map((c) => (
              <Link key={c.slug} href={withLang(`/clans/${c.slug}`, lang)} className="btn-secondary" style={{ minHeight: '34px', fontSize: '0.85rem' }}>
                {c.name}
              </Link>
            ))}
          </div>

          <h2>{lang === 'en' ? `Customs & Kinship (${customs.length})` : `Adat & Kekerabatan (${customs.length})`}</h2>
          <div className="archive-grid" style={{ marginBottom: '22px' }}>
            {customs.map((cu) => (
              <article
                key={cu.slug}
                className={`archive-card ${cu.imageUrl ? 'archive-card--media' : ''}`}
              >
                {cu.imageUrl && (
                  <CulturalImage
                    src={cu.imageUrl}
                    alt={cu.imageAlt ?? cu.title}
                    objectPosition={cu.imageObjectPosition}
                    objectFit={cu.imageObjectFit}
                    variant="card"
                  />
                )}
                <div className={cu.imageUrl ? 'archive-card-body' : undefined}>
                  <div className="archive-card-eyebrow">{cu.category}</div>
                  <h3 className="archive-card-title">
                    <Link href={withLang(`/customs/${cu.slug}`, lang)}>{cu.title}</Link>
                  </h3>
                  <p className="archive-card-desc">{cu.body}</p>
                </div>
              </article>
            ))}
          </div>

          {(ulos.length > 0 || dishes.length > 0 || houses.length > 0 || figures.length > 0 || routes.length > 0) && (
            <>
              <h2>
                {lang === 'en'
                  ? 'Textiles, Cuisine, Figures, Routes & Traditional Houses'
                  : 'Tenun, Kuliner, Tokoh, Rute & Rumah Adat'}
              </h2>
              <div className="archive-grid">
                {houses.map((hs) => (
                  <article key={hs.slug} className={`archive-card ${hs.imageUrl ? 'archive-card--media' : ''}`}>
                    {hs.imageUrl && <CulturalImage src={hs.imageUrl} alt={hs.imageAlt ?? hs.name} variant="card" />}
                    <div className={hs.imageUrl ? 'archive-card-body' : undefined}>
                      <div className="archive-card-eyebrow">{lang === 'en' ? 'Traditional House' : 'Rumah Adat'}</div>
                      <h3 className="archive-card-title"><Link href={withLang(`/houses/${hs.slug}`, lang)}>{hs.name}</Link></h3>
                      <p className="archive-card-desc">{hs.description}</p>
                    </div>
                  </article>
                ))}
                {ulos.map((u) => (
                  <article key={u.slug} className={`archive-card ${u.imageUrl ? 'archive-card--media' : ''}`}>
                    {u.imageUrl && <CulturalImage src={u.imageUrl} alt={u.imageAlt ?? u.title} variant="card" />}
                    <div className={u.imageUrl ? 'archive-card-body' : undefined}>
                      <div className="archive-card-eyebrow">{u.localTerm}</div>
                      <h3 className="archive-card-title"><Link href={withLang(`/ulos/${u.slug}`, lang)}>{u.title}</Link></h3>
                      <p className="archive-card-desc">{u.meaning}</p>
                    </div>
                  </article>
                ))}
                {dishes.map((d) => (
                  <article key={d.slug} className={`archive-card ${d.imageUrl ? 'archive-card--media' : ''}`}>
                    {d.imageUrl && <CulturalImage src={d.imageUrl} alt={d.imageAlt ?? d.title} variant="card" />}
                    <div className={d.imageUrl ? 'archive-card-body' : undefined}>
                      <div className="archive-card-eyebrow">
                        {lang === 'en' ? 'Cuisine' : 'Kuliner'} · {d.dietaryStatus === 'non_halal' ? 'Non-Halal' : 'Halal'}
                      </div>
                      <h3 className="archive-card-title"><Link href={withLang(`/dishes/${d.slug}`, lang)}>{d.title}</Link></h3>
                      <p className="archive-card-desc">{d.body}</p>
                    </div>
                  </article>
                ))}
                {figures.map((fg) => (
                  <article key={fg.slug} className={`archive-card ${fg.imageUrl ? 'archive-card--media' : ''}`}>
                    {fg.imageUrl && (
                      <CulturalImage
                        src={fg.imageUrl}
                        alt={fg.imageAlt ?? fg.name}
                        objectPosition={fg.imageObjectPosition}
                        objectFit={fg.imageObjectFit}
                        variant="card"
                      />
                    )}
                    <div className={fg.imageUrl ? 'archive-card-body' : undefined}>
                      <div className="archive-card-eyebrow">
                        {lang === 'en' ? 'Figure' : 'Tokoh'} {fg.lifespan ? `· ${fg.lifespan}` : ''}
                      </div>
                      <h3 className="archive-card-title"><Link href={withLang(`/figures/${fg.slug}`, lang)}>{fg.name}</Link></h3>
                      <p className="archive-card-desc">{fg.biography}</p>
                    </div>
                  </article>
                ))}
                {routes.map((rt) => (
                  <article key={rt.slug} className={`archive-card ${rt.imageUrl ? 'archive-card--media' : ''}`}>
                    {rt.imageUrl && <CulturalImage src={rt.imageUrl} alt={rt.imageAlt ?? rt.title} variant="card" />}
                    <div className={rt.imageUrl ? 'archive-card-body' : undefined}>
                      <div className="archive-card-eyebrow">
                        {lang === 'en' ? 'Tourism Route' : 'Rute Wisata'} · {rt.durationLabel}
                      </div>
                      <h3 className="archive-card-title"><Link href={withLang(`/tourism/${rt.slug}`, lang)}>{rt.title}</Link></h3>
                      <p className="archive-card-desc">{rt.body}</p>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </article>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
