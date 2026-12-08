'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import type { ClanDTO } from '@/lib/data';
import { withLang } from '@/lib/locale';

interface KinshipResult {
  fromSlug: string;
  toSlug: string;
  fromName: string;
  toName: string;
  connected: boolean;
  relationType: string;
  distance: number;
  commonAncestor?: string;
  path: string[];
  sharedPuak: string[];
  summary: string;
  advisory: string;
}

function localAnalyze(clans: ClanDTO[], fromSlug: string, toSlug: string): KinshipResult | null {
  const bySlug = new Map(clans.map((c) => [c.slug, c]));
  const from = bySlug.get(fromSlug);
  const to = bySlug.get(toSlug);
  if (!from || !to) return null;
  const sharedPuak = from.puakSlugs.filter((p) => to.puakSlugs.includes(p));
  const advisory =
    'Penelusuran ini bersumber dari graf relasi historis tercatat. Untuk penentuan tutur adat (Dongan Tubu, Hula-hula/Kalimbubu/Tondong/Mora, atau Boru/Anak Beru), tetap lakukan validasi dengan tetua adat/narasumber setempat.';

  if (fromSlug === toSlug) {
    return {
      fromSlug,
      toSlug,
      fromName: from.name,
      toName: to.name,
      connected: true,
      relationType: 'same_clan',
      distance: 0,
      path: [from.name],
      sharedPuak,
      summary: `${from.name} dan ${to.name} merupakan satu marga/merga yang sama (Dongan Sabutuha / Senina).`,
      advisory,
    };
  }

  const adj = new Map<string, string[]>();
  for (const c of clans) {
    if (c.parentSlug && bySlug.has(c.parentSlug)) {
      adj.set(c.slug, [...(adj.get(c.slug) ?? []), c.parentSlug]);
      adj.set(c.parentSlug, [...(adj.get(c.parentSlug) ?? []), c.slug]);
    }
  }
  const queue = [fromSlug];
  const parentOf = new Map<string, string>([[fromSlug, '']]);
  let found = false;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    if (curr === toSlug) {
      found = true;
      break;
    }
    for (const nxt of adj.get(curr) ?? []) {
      if (!parentOf.has(nxt)) {
        parentOf.set(nxt, curr);
        queue.push(nxt);
      }
    }
  }
  if (!found) {
    const fromRelated = new Set<string>([
      ...(from.relatedClans ?? []),
      ...(from.padanClans ?? []).map((p) => p.slug ?? '').filter(Boolean),
    ]);
    const toRelated = new Set<string>([
      ...(to.relatedClans ?? []),
      ...(to.padanClans ?? []).map((p) => p.slug ?? '').filter(Boolean),
    ]);
    if (fromRelated.has(toSlug) || toRelated.has(fromSlug)) {
      const padanNote =
        (from.padanClans ?? []).find((p) => p.slug === toSlug)?.note ??
        (to.padanClans ?? []).find((p) => p.slug === fromSlug)?.note;
      return {
        fromSlug,
        toSlug,
        fromName: from.name,
        toName: to.name,
        connected: true,
        relationType: 'padan_or_alliance',
        distance: 1,
        commonAncestor: from.lineageGroup ?? 'Padan & Lintas Puak',
        path: [from.name, to.name],
        sharedPuak,
        summary:
          padanNote ??
          `${from.name} dan ${to.name} memiliki tautan kekerabatan adat / padan historis (${sharedPuak.length > 0 ? sharedPuak.join(', ') : 'lintas puak'}).`,
        advisory,
      };
    }
    return {
      fromSlug,
      toSlug,
      fromName: from.name,
      toName: to.name,
      connected: false,
      relationType: 'distinct_lineage',
      distance: -1,
      path: [],
      sharedPuak,
      summary:
        sharedPuak.length > 0
          ? `${from.name} dan ${to.name} berada pada wilayah puak yang sama (${sharedPuak.join(', ')}), namun berbeda garis induk tercatat.`
          : `Tidak ada tautan induk-cabang langsung tercatat antara ${from.name} dan ${to.name}.`,
      advisory,
    };
  }

  const slugPath: string[] = [];
  for (let cur = toSlug; cur; cur = parentOf.get(cur) ?? '') slugPath.unshift(cur);
  const path = slugPath.map((s) => bySlug.get(s)!.name);
  const distance = slugPath.length - 1;
  const commonAncestor =
    from.parentSlug && from.parentSlug === to.parentSlug
      ? bySlug.get(from.parentSlug)?.name
      : path[Math.floor(path.length / 2)];
  return {
    fromSlug,
    toSlug,
    fromName: from.name,
    toName: to.name,
    connected: true,
    relationType: from.parentSlug === to.parentSlug ? 'sibling_rumpun' : 'direct_or_extended',
    distance,
    commonAncestor,
    path,
    sharedPuak,
    summary: `${from.name} dan ${to.name} terhubung pada garis rumpun ${commonAncestor ?? ''} (${distance} langkah).`,
    advisory,
  };
}

export function KinshipCheckerClient({
  clans,
  initialFrom = 'siahaan',
  lang = 'id',
}: {
  clans: ClanDTO[];
  initialFrom?: string;
  lang?: 'id' | 'en';
}) {
  const [fromSlug, setFromSlug] = useState(clans.some((c) => c.slug === initialFrom) ? initialFrom : clans[0]?.slug ?? '');
  const [toSlug, setToSlug] = useState('hutagaol');
  const [result, setResult] = useState<KinshipResult | null>(() => localAnalyze(clans, fromSlug, toSlug));

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
        const res = await fetch(`${apiBase}/v1/kinship/check`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fromSlug, toSlug }),
        });
        if (res.ok && active) {
          setResult(await res.json());
          return;
        }
      } catch {
        // fallback below
      }
      if (active) setResult(localAnalyze(clans, fromSlug, toSlug));
    }
    void run();
    return () => {
      active = false;
    };
  }, [clans, fromSlug, toSlug]);

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="card-surface" style={{ padding: '24px', minWidth: 0 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))', gap: '16px' }}>
          <div style={{ minWidth: 0 }}>
            <label htmlFor="kin-from" style={{ display: 'block', fontWeight: 700, marginBottom: '6px' }}>
              {lang === 'en' ? 'First Clan / Merga:' : 'Marga / Merga Pertama:'}
            </label>
            <select
              id="kin-from"
              value={fromSlug}
              onChange={(e) => setFromSlug(e.target.value)}
              style={{
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                minHeight: '42px',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid var(--color-border-strong)',
                background: 'var(--color-surface-subtle)',
                color: 'var(--color-text-primary)',
              }}
            >
              {clans.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.puakSlugs.join(', ')})
                </option>
              ))}
            </select>
          </div>
          <div style={{ minWidth: 0 }}>
            <label htmlFor="kin-to" style={{ display: 'block', fontWeight: 700, marginBottom: '6px' }}>
              {lang === 'en' ? 'Second Clan / Merga:' : 'Marga / Merga Kedua:'}
            </label>
            <select
              id="kin-to"
              value={toSlug}
              onChange={(e) => setToSlug(e.target.value)}
              style={{
                width: '100%',
                maxWidth: '100%',
                minWidth: 0,
                minHeight: '42px',
                padding: '8px 12px',
                borderRadius: '10px',
                border: '1px solid var(--color-border-strong)',
                background: 'var(--color-surface-subtle)',
                color: 'var(--color-text-primary)',
              }}
            >
              {clans.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.name} ({c.puakSlugs.join(', ')})
                </option>
              ))}
            </select>
          </div>
        </div>

        {result && (
          <div style={{ marginTop: '20px', padding: '18px', borderRadius: '12px', background: 'var(--color-surface-subtle)' }}>
            <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
              {result.connected
                ? lang === 'en'
                  ? `Connected (${result.distance} steps)`
                  : `Terhubung (${result.distance} langkah)`
                : lang === 'en'
                  ? 'Separate Ancestral Lines'
                  : 'Garis Induk Terpisah'}
              {result.sharedPuak.length > 0
                ? ` · ${lang === 'en' ? 'Shared regions:' : 'Puak bersama:'} ${result.sharedPuak.join(', ')}`
                : ''}
            </div>
            <h2 style={{ margin: '6px 0 10px', fontSize: '1.2rem' }}>{result.summary}</h2>
            {result.path.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                {result.path.map((step, idx) => (
                  <span key={`${step}-${idx}`} style={{ fontWeight: 700 }}>
                    {idx > 0 ? '→ ' : ''}
                    {step}
                  </span>
                ))}
              </div>
            )}
            <div
              role="note"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '8px',
                background: 'var(--color-surface-card)',
                fontSize: '0.85rem',
                color: 'var(--color-text-secondary)',
              }}
            >
              <AlertCircle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>{result.advisory}</span>
            </div>
            <div style={{ marginTop: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <Link href={withLang(`/clans/${result.fromSlug}`, lang)} className="btn-secondary" style={{ minHeight: '36px', fontSize: '0.82rem' }}>
                {lang === 'en' ? `${result.fromName} Clan Tree` : `Pohon Marga ${result.fromName}`}
              </Link>
              <Link href={withLang(`/clans/${result.toSlug}`, lang)} className="btn-secondary" style={{ minHeight: '36px', fontSize: '0.82rem' }}>
                {lang === 'en' ? `${result.toName} Clan Tree` : `Pohon Marga ${result.toName}`}
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
