import Link from 'next/link';
import type { ClanDTO } from '@/lib/data';
import { type AppLocale, withLang } from '@/lib/locale';

export function ClanTreeDiagram({
  target,
  parent,
  siblings,
  childrenClans,
  lang = 'id',
}: {
  target: ClanDTO;
  parent: ClanDTO | null;
  siblings: ClanDTO[];
  childrenClans: ClanDTO[];
  lang?: AppLocale;
}) {
  return (
    <section
      aria-labelledby="heading-clan-tree"
      className="card-surface"
      style={{ padding: '20px', marginTop: '24px', background: 'var(--color-surface-subtle)' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <h2 id="heading-clan-tree" style={{ margin: 0, fontSize: '1.15rem' }}>
          {lang === 'en' ? 'Clan Genealogy & Lineage Tree' : 'Pohon Silsilah & Rumpun Marga'}
        </h2>
        <Link href={withLang(`/kinship?from=${target.slug}`, lang)} className="btn-secondary" style={{ minHeight: '36px', fontSize: '0.8rem' }}>
          {lang === 'en' ? 'Check Kinship with Another Clan →' : 'Cek Kekerabatan dengan Marga Lain →'}
        </Link>
      </div>
      <p style={{ margin: '6px 0 16px', fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
        {lang === 'en'
          ? 'Displays historical clan roots and ancestral branches only (never private living family trees).'
          : 'Graf hanya menampilkan garis induk historis & rumpun marga tradisional (bukan data silsilah individu hidup).'}
      </p>

      {/* Visualisasi Hirarki Berbasis SVG + Tautan Semantik */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
        {parent ? (
          <>
            <Link
              href={withLang(`/clans/${parent.slug}`, lang)}
              style={{
                padding: '8px 18px',
                borderRadius: '10px',
                border: '1px solid var(--color-border-strong)',
                background: 'var(--color-surface-card)',
                color: 'var(--color-text-primary)',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              {lang === 'en' ? 'Origin Line' : 'Induk'}: {parent.name}
            </Link>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <line x1="12" y1="0" x2="12" y2="24" stroke="currentColor" strokeWidth="2" />
            </svg>
          </>
        ) : (
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            {lang === 'en' ? 'Foundational Root Line' : 'Akar Garis Induk'} ({target.puakSlugs.join(', ')})
          </div>
        )}

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <div
            aria-current="true"
            style={{
              padding: '10px 22px',
              borderRadius: '12px',
              background: 'var(--color-accent-primary)',
              color: 'var(--color-text-on-accent)',
              fontWeight: 800,
              boxShadow: 'var(--shadow-floating)',
            }}
          >
            {target.name}
          </div>

          {siblings.map((sib) => (
            <Link
              key={sib.slug}
              href={withLang(`/clans/${sib.slug}`, lang)}
              style={{
                padding: '8px 14px',
                borderRadius: '10px',
                border: '1px dashed var(--color-border-strong)',
                background: 'var(--color-surface-card)',
                color: 'var(--color-text-primary)',
                fontWeight: 600,
                fontSize: '0.88rem',
                textDecoration: 'none',
              }}
            >
              {lang === 'en' ? 'Kindred' : 'Serumpun'}: {sib.name}
            </Link>
          ))}
        </div>

        {childrenClans.length > 0 && (
          <>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <line x1="12" y1="0" x2="12" y2="24" stroke="currentColor" strokeWidth="2" />
            </svg>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
              {childrenClans.map((ch) => (
                <Link
                  key={ch.slug}
                  href={withLang(`/clans/${ch.slug}`, lang)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '10px',
                    border: '1px solid var(--color-border-subtle)',
                    background: 'var(--color-surface-card)',
                    color: 'var(--color-text-primary)',
                    fontWeight: 700,
                    fontSize: '0.9rem',
                    textDecoration: 'none',
                  }}
                >
                  {lang === 'en' ? 'Branch' : 'Cabang'}: {ch.name}
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
