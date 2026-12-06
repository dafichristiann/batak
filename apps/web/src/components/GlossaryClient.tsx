'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { GlossaryTermDTO, PuakDTO } from '@/lib/data';
import { withLang } from '@/lib/locale';

export function GlossaryClient({
  terms,
  puakList,
  lang = 'id',
}: {
  terms: GlossaryTermDTO[];
  puakList: PuakDTO[];
  lang?: 'id' | 'en';
}) {
  const [q, setQ] = useState('');
  const [puakFilter, setPuakFilter] = useState('');

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return terms.filter((t) => {
      if (puakFilter && t.puakSlug !== puakFilter) return false;
      if (!query) return true;
      return (
        t.term.toLowerCase().includes(query) ||
        t.variants.some((v) => v.toLowerCase().includes(query)) ||
        t.definition.toLowerCase().includes(query)
      );
    });
  }, [terms, q, puakFilter]);

  return (
    <div>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '20px' }}>
        <input
          type="search"
          aria-label={lang === 'en' ? 'Search cultural terms' : 'Cari istilah adat'}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={lang === 'en' ? 'Search terms or local variants...' : 'Cari istilah atau padanan puak...'}
          style={{
            flex: '1 1 260px',
            minHeight: '42px',
            padding: '8px 12px',
            borderRadius: '10px',
            border: '1px solid var(--color-border-strong)',
            background: 'var(--color-surface-card)',
            color: 'var(--color-text-primary)',
          }}
        />
        <select
          aria-label={lang === 'en' ? 'Filter by puak' : 'Filter berdasarkan puak'}
          value={puakFilter}
          onChange={(e) => setPuakFilter(e.target.value)}
          style={{
            minHeight: '42px',
            padding: '8px 12px',
            borderRadius: '10px',
            border: '1px solid var(--color-border-strong)',
            background: 'var(--color-surface-card)',
            color: 'var(--color-text-primary)',
          }}
        >
          <option value="">{lang === 'en' ? 'All 6 Regions' : 'Semua 6 Puak'}</option>
          {puakList.map((p) => (
            <option key={p.slug} value={p.slug}>
              Puak {p.name}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
        {filtered.map((item) => (
          <article id={item.slug} key={item.slug} className="card-surface" style={{ padding: '20px', minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
              <Link href={withLang(`/puak/${item.puakSlug}`, lang)}>
                {puakList.find((p) => p.slug === item.puakSlug)?.name ?? `Puak ${item.puakSlug}`}
              </Link>
              {item.phonetic ? ` · /${item.phonetic}/` : ''}
            </div>
            <h2 style={{ margin: '6px 0 8px', fontSize: '1.15rem' }}>{item.term}</h2>
            <p style={{ margin: '0 0 10px', fontSize: '0.92rem' }}>{item.definition}</p>
            {item.variants.length > 0 && (
              <div style={{ fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
                <strong>{lang === 'en' ? 'Variants / Notes:' : 'Padanan / Istilah Terkait:'}</strong>{' '}
                {item.variants.join(' · ')}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}
