'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ClanDTO, PuakDTO } from '@/lib/data';
import { type AppLocale, withLang } from '@/lib/locale';
import { CulturalImage } from './CulturalImage';

export function ClansDirectoryClient({
  clans,
  puakList,
  lang = 'id',
}: {
  clans: ClanDTO[];
  puakList: PuakDTO[];
  lang?: AppLocale;
}) {
  const [query, setQuery] = useState('');
  const [puakFilter, setPuakFilter] = useState<string>('');
  const [initial, setInitial] = useState<string>('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return clans
      .filter((c) => (!puakFilter ? true : c.puakSlugs.includes(puakFilter)))
      .filter((c) => (!initial ? true : c.name.toUpperCase().startsWith(initial)))
      .filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.aliases.some((a) => a.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [clans, query, puakFilter, initial]);

  const initials = [...new Set(clans.map((c) => c.name[0].toUpperCase()))].sort();

  return (
    <div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
        <label style={{ flex: '1 1 240px' }}>
          <span className="visually-hidden">
            {lang === 'en' ? 'Search clan name or historical spelling' : 'Cari nama marga atau alias ejaan'}
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'en'
                ? 'Search clan or legacy spelling (e.g. Huta Barat, Pandjaitan)…'
                : 'Cari marga atau ejaan lama (mis. Huta Barat, Pandjaitan)…'
            }
            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--color-border-strong)' }}
          />
        </label>

        <label>
          <span className="visually-hidden">
            {lang === 'en' ? 'Filter by Batak region' : 'Filter berdasarkan puak'}
          </span>
          <select
            value={puakFilter}
            onChange={(e) => setPuakFilter(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--color-border-strong)' }}
          >
            <option value="">{lang === 'en' ? 'All Puak' : 'Semua Puak'}</option>
            {puakList.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name} ({p.clanTerm})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '20px' }}
        role="group"
        aria-label={lang === 'en' ? 'Filter clans by initial letter' : 'Filter huruf awal marga'}
      >
        <button
          type="button"
          onClick={() => setInitial('')}
          className={initial === '' ? 'btn-primary' : 'btn-secondary'}
          style={{ minHeight: '36px', padding: '4px 12px', fontSize: '0.8rem' }}
        >
          {lang === 'en' ? 'All' : 'Semua'}
        </button>
        {initials.map((ch) => (
          <button
            key={ch}
            type="button"
            onClick={() => setInitial(ch)}
            className={initial === ch ? 'btn-primary' : 'btn-secondary'}
            style={{ minHeight: '36px', minWidth: '36px', padding: '4px 10px', fontSize: '0.8rem' }}
          >
            {ch}
          </button>
        ))}
      </div>

      <div className="archive-grid">
        {filtered.map((c) => {
          const puakNames = c.puakSlugs
            .map((s) => puakList.find((p) => p.slug === s)?.name ?? s)
            .join(', ');
          return (
            <article key={c.slug} className="archive-card">
              <div className={c.imageUrl ? 'clan-card-head' : undefined}>
                {c.imageUrl && (
                  <CulturalImage
                    src={c.imageUrl}
                    alt={c.imageAlt ?? `Wilayah asal Marga ${c.name}`}
                    variant="thumb"
                  />
                )}
                <div>
                  <div className="archive-card-eyebrow">Puak {puakNames}</div>
                  <h2 className="archive-card-title" style={{ margin: '2px 0 4px' }}>
                    <Link href={withLang(`/clans/${c.slug}`, lang)}>{c.name}</Link>
                  </h2>
                  {c.aliases.length > 0 && (
                    <div style={{ fontSize: '0.71rem', color: 'var(--color-text-secondary)' }}>
                      Alias: {c.aliases.join(', ')}
                    </div>
                  )}
                </div>
              </div>
              <p className="archive-card-desc">{c.story}</p>
              <Link href={withLang(`/clans/${c.slug}`, lang)} className="map-drawer-link">
                {lang === 'en' ? 'Read Full Lineage →' : 'Baca Detail Lengkap →'}
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
