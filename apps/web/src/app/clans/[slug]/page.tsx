import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerSeedBundle } from '@/lib/data';
import { resolveLocale, withLang } from '@/lib/locale';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { ClanTreeDiagram } from '@/components/ClanTreeDiagram';
import { CulturalImage } from '@/components/CulturalImage';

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
  const clan = bundle.clans.find((c) => c.slug === slug);
  if (!clan) return { title: lang === 'en' ? 'Clan Not Found' : 'Marga Tidak Ditemukan' };
  return { title: `${lang === 'en' ? 'Clan' : 'Marga'} ${clan.name} · Tanah Batak`, description: clan.story };
}

export default async function ClanDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string }>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = resolveLocale(sp.lang);
  const bundle = getServerSeedBundle(lang);
  const clan = bundle.clans.find((c) => c.slug === slug);
  if (!clan) notFound();

  const originPlace = bundle.places.find((p) => p.slug === clan.originPlace);
  const clanBySlug = new Map(bundle.clans.map((c) => [c.slug, c]));
  const ancestors: typeof bundle.clans = [];
  let curParent = clan.parentSlug;
  const seenAnc = new Set<string>([clan.slug]);
  while (curParent && !seenAnc.has(curParent)) {
    seenAnc.add(curParent);
    const p = clanBySlug.get(curParent);
    if (!p) break;
    ancestors.unshift(p);
    curParent = p.parentSlug;
  }
  const parent = ancestors[ancestors.length - 1] ?? null;
  const siblings = clan.parentSlug
    ? bundle.clans.filter((c) => c.slug !== clan.slug && c.parentSlug === clan.parentSlug)
    : [];
  const children = bundle.clans.filter((c) => c.parentSlug === clan.slug);
  const relatedClans = (clan.relatedClans ?? [])
    .map((s) => clanBySlug.get(s))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  return (
    <>
      <SiteHeader active="clans" lang={lang} />
      <main id="main-content" style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 16px 64px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '16px' }}>
          <Link href={withLang('/clans', lang)} className="btn-secondary">
            ← {lang === 'en' ? 'Back to Clan Directory' : 'Kembali ke Direktori Marga'}
          </Link>
          <Link href={withLang(`/peta?puak=${clan.puakSlugs[0]}&place=${clan.originPlace}&tab=clan`, lang)} className="btn-primary">
            {lang === 'en' ? 'Open on 3D Map' : 'Lihat di Peta 3D'}
          </Link>
        </div>

        <article className="card-surface" style={{ padding: '18px 20px' }}>
          {clan.imageUrl && (
            <CulturalImage
              src={clan.imageUrl}
              alt={clan.imageAlt ?? `Wilayah asal Marga ${clan.name}`}
              credit={clan.imageCredit}
              license={clan.imageLicense}
              objectPosition={clan.imageObjectPosition}
              objectFit={clan.imageObjectFit}
              variant="hero"
              priority
            />
          )}
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {lang === 'en' ? 'Regional Distribution:' : 'Persebaran Puak:'}{' '}
            {clan.puakSlugs.map((s) => bundle.puak.find((p) => p.slug === s)?.name ?? s).join(', ')}
            {clan.lineageGroup ? ` · ${clan.lineageGroup}` : ''}
          </div>
          <h1 style={{ margin: '4px 0 6px' }}>{lang === 'en' ? `Clan ${clan.name}` : `Marga ${clan.name}`}</h1>
          {clan.aliases.length > 0 && (
            <p style={{ margin: '0 0 10px', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
              {lang === 'en' ? 'Spelling variants:' : 'Variasi penulisan:'} {clan.aliases.join(', ')}
            </p>
          )}
          <p style={{ color: 'var(--color-text-secondary)' }}>{clan.story}</p>

          <dl
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
              gap: '10px',
              padding: '12px 14px',
              borderRadius: '9px',
              background: 'var(--color-surface-subtle)',
              marginTop: '14px',
            }}
          >
            <div>
              <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                {lang === 'en' ? 'Origin Place' : 'Lokasi Asal'}
              </dt>
              <dd style={{ margin: 0, fontWeight: 700 }}>
                {originPlace ? (
                  <Link href={withLang(`/places/${originPlace.slug}`, lang)}>{originPlace.name}</Link>
                ) : (
                  clan.originPlace
                )}
              </dd>
            </div>
            {parent && (
              <div>
                <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                  {lang === 'en' ? 'Ancestral Branch' : 'Rumpun / Induk'}
                </dt>
                <dd style={{ margin: 0, fontWeight: 700 }}>
                  <Link href={withLang(`/clans/${parent.slug}`, lang)}>{parent.name}</Link>
                </dd>
              </div>
            )}
            {clan.lineageGroup && (
              <div>
                <dt style={{ fontWeight: 700, color: 'var(--color-text-secondary)' }}>
                  {lang === 'en' ? 'Tarombo Grouping' : 'Garis Rumpun'}
                </dt>
                <dd style={{ margin: 0, fontWeight: 700 }}>{clan.lineageGroup}</dd>
              </div>
            )}
          </dl>

          <ClanTreeDiagram
            target={clan}
            ancestors={ancestors}
            parent={parent}
            siblings={siblings}
            childrenClans={children}
            relatedClans={relatedClans}
            lang={lang}
          />

          <footer style={{ marginTop: '18px', paddingTop: '12px', borderTop: '1px solid var(--color-border-subtle)', fontSize: '0.74rem', color: 'var(--color-text-secondary)' }}>
            {lang === 'en' ? 'Reference:' : 'Sumber rujukan:'} {bundle.sources[0]?.citation}
          </footer>
        </article>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
