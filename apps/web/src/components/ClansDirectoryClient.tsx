'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ClanDTO, PuakDTO } from '@/lib/data';
import { CulturalImage } from './CulturalImage';

export function ClansDirectoryClient({
  clans,
  puakList,
}: {
  clans: ClanDTO[];
  puakList: PuakDTO[];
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
          <span className="visually-hidden">Cari nama marga atau alias ejaan</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari marga atau ejaan lama (mis. Huta Barat, Pandjaitan)…"
            style={{ width: '100%', padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--color-border-subtle)' }}
          />
        </label>

        <label>
          <span className="visually-hidden">Filter berdasarkan puak</span>
          <select
            value={puakFilter}
            onChange={(e) => setPuakFilter(e.target.value)}
            style={{ padding: '10px 12px', borderRadius: '10px', border: '1px solid var(--color-border-subtle)' }}
          >
            <option value="">Semua Puak</option>
            {puakList.map((p) => (
              <option key={p.slug} value={p.slug}>
                {p.name} ({p.clanTerm})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '20px' }} role="group" aria-label="Filter huruf awal marga">
        <button
          type="button"
          onClick={() => setInitial('')}
          className={initial === '' ? 'btn-primary' : 'btn-secondary'}
          style={{ minHeight: '36px', padding: '4px 12px', fontSize: '0.8rem' }}
        >
          Semua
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
                    <Link href={`/clans/${c.slug}`}>{c.name}</Link>
                  </h2>
                  {c.aliases.length > 0 && (
                    <div style={{ fontSize: '0.71rem', color: 'var(--color-text-secondary)' }}>
                      Alias: {c.aliases.join(', ')}
                    </div>
                  )}
                </div>
              </div>
              <p className="archive-card-desc">{c.story}</p>
              <Link href={`/clans/${c.slug}`} className="map-drawer-link">
                Baca Detail Lengkap →
              </Link>
            </article>
          );
        })}
      </div>
    </div>
  );
}
