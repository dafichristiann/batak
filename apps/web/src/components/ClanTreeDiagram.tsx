import Link from 'next/link';
import type { ClanDTO } from '@/lib/data';
import { type AppLocale, withLang } from '@/lib/locale';

export function ClanTreeDiagram({
  target,
  ancestors = [],
  parent,
  siblings,
  childrenClans,
  relatedClans = [],
  lang = 'id',
}: {
  target: ClanDTO;
  ancestors?: ClanDTO[];
  parent: ClanDTO | null;
  siblings: ClanDTO[];
  childrenClans: ClanDTO[];
  relatedClans?: ClanDTO[];
  lang?: AppLocale;
}) {
  const lineageChain = ancestors.length > 0 ? ancestors : parent ? [parent] : [];
  const padanClans = target.padanClans ?? [];
  const subBranches = target.subBranches ?? [];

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
          ? 'Displays historical clan roots, ancestral branches, and traditional padan bonds only (never private living family trees).'
          : 'Graf menampilkan garis induk historis, rumpun saudara (dongan tubu), sub-cabang, dan ikatan padan tradisional (bukan silsilah pribadi orang hidup).'}
      </p>

      {/* Visualisasi Hirarki Berbasis SVG + Tautan Semantik */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
        {lineageChain.length > 0 ? (
          lineageChain.map((anc, idx) => (
            <div key={anc.slug} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <Link
                href={withLang(`/clans/${anc.slug}`, lang)}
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
                {idx === 0
                  ? lang === 'en'
                    ? 'Root Line'
                    : 'Akar Induk'
                  : lang === 'en'
                    ? 'Parent Line'
                    : 'Induk'}
                : {anc.name}
              </Link>
              <svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true">
                <line x1="12" y1="0" x2="12" y2="20" stroke="currentColor" strokeWidth="2" />
              </svg>
            </div>
          ))
        ) : (
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)', marginBottom: '4px' }}>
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
            <svg width="24" height="20" viewBox="0 0 24 20" aria-hidden="true">
              <line x1="12" y1="0" x2="12" y2="20" stroke="currentColor" strokeWidth="2" />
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

      {subBranches.length > 0 && (
        <div style={{ marginTop: '18px', paddingTop: '14px', borderTop: '1px dashed var(--color-border-subtle)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-text-secondary)', marginBottom: '8px' }}>
            {lang === 'en' ? 'Sub-Clans & Regional Branches' : 'Sub-Marga / Cabang Keturunan'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {subBranches.map((sub) => (
              <span
                key={sub}
                style={{
                  padding: '4px 10px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  background: 'var(--color-surface-card)',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                {sub}
              </span>
            ))}
          </div>
        </div>
      )}

      {(padanClans.length > 0 || relatedClans.length > 0) && (
        <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px dashed var(--color-border-subtle)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--color-accent-secondary)', marginBottom: '8px' }}>
            {lang === 'en'
              ? 'Padan Bonds & Cross-Puak Kinship Ties'
              : 'Ikatan Padan & Kekerabatan Lintas Puak'}
          </div>
          <div style={{ display: 'grid', gap: '8px' }}>
            {padanClans.map((p, idx) => (
              <div
                key={`${p.name}-${idx}`}
                style={{
                  padding: '10px 12px',
                  borderRadius: '10px',
                  background: 'var(--color-surface-card)',
                  border: '1px solid var(--color-border-subtle)',
                  fontSize: '0.82rem',
                }}
              >
                {p.slug ? (
                  <Link href={withLang(`/clans/${p.slug}`, lang)} style={{ fontWeight: 700 }}>
                    {p.name}
                  </Link>
                ) : (
                  <strong>{p.name}</strong>
                )}
                <p style={{ margin: '3px 0 0', color: 'var(--color-text-secondary)' }}>{p.note}</p>
              </div>
            ))}
            {relatedClans.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {relatedClans.map((rc) => (
                  <Link
                    key={rc.slug}
                    href={withLang(`/clans/${rc.slug}`, lang)}
                    className="btn-secondary"
                    style={{ minHeight: '32px', padding: '4px 12px', fontSize: '0.78rem' }}
                  >
                    {rc.name} ({rc.puakSlugs.join(', ')}) →
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
