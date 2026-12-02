'use client';

import { useMemo, useState } from 'react';
import { BATAK_BCP47_TAGS, SCRIPT_VARIANTS, type ScriptVariant } from '@tanah-batak/shared';

function convertBatakLocal(text: string, variant: ScriptVariant) {
  const killer = variant === 'karo' || variant === 'simalungun' ? '\u1BF3' : '\u1BF2';
  const killerUsed = variant === 'karo' || variant === 'simalungun' ? 'Panongonan (U+1BF3)' : 'Pangolat (U+1BF2)';
  const consMap: Record<string, string> = {
    h: variant === 'simalungun' ? '\u1BC3' : variant === 'mandailing' ? '\u1BC4' : '\u1BC2',
    k: variant === 'mandailing' ? '\u1BC4\u1BE6' : variant === 'simalungun' ? '\u1BC3' : '\u1BC2',
    b: variant === 'karo' ? '\u1BC6' : '\u1BC5',
    p: variant === 'simalungun' ? '\u1BC8' : '\u1BC7',
    n: variant === 'mandailing' ? '\u1BCA' : '\u1BC9',
    w: variant === 'pakpak' ? '\u1BCD' : variant === 'karo' || variant === 'simalungun' ? '\u1BCC' : '\u1BCB',
    g: variant === 'simalungun' ? '\u1BCF' : '\u1BCE',
    j: '\u1BD0',
    d: '\u1BD1',
    r: variant === 'simalungun' ? '\u1BD3' : '\u1BD2',
    m: variant === 'simalungun' ? '\u1BD5' : '\u1BD4',
    t: variant === 'toba' || variant === 'mandailing' ? '\u1BD6' : '\u1BD7',
    s: variant === 'simalungun' ? '\u1BD9' : variant === 'mandailing' ? '\u1BDA' : '\u1BD8',
    c: variant === 'karo' ? '\u1BE1' : variant === 'mandailing' ? '\u1BDA\u1BE6' : '\u1BD8',
    y: variant === 'simalungun' ? '\u1BDC' : '\u1BDB',
    ng: '\u1BDD',
    l: variant === 'simalungun' ? '\u1BDF' : '\u1BDE',
    ny: '\u1BE0',
  };
  const vowMap: Record<string, string> = {
    a: '',
    i: variant === 'karo' ? '\u1BEB' : '\u1BEA',
    u: variant === 'simalungun' ? '\u1BEF' : '\u1BEE',
    e: variant === 'pakpak' ? '\u1BE8' : '\u1BE9',
    o: variant === 'karo' ? '\u1BED' : '\u1BEC',
  };

  const lower = text.trim().toLowerCase();
  let out = '';
  for (let i = 0; i < lower.length; ) {
    const ch = lower[i];
    if (ch === ' ' || ch === '-') {
      out += ' ';
      i++;
      continue;
    }
    if ('aiueo'.includes(ch)) {
      out += ch === 'i' ? '\u1BE4' : ch === 'u' ? '\u1BE5' : `${variant === 'simalungun' ? '\u1BC1' : '\u1BC0'}${vowMap[ch]}`;
      i++;
      continue;
    }
    const pair = lower.slice(i, i + 2);
    const onset = pair === 'ng' || pair === 'ny' ? pair : ch;
    const step = onset.length;
    const mapped = consMap[onset];
    if (!mapped) {
      i += step;
      continue;
    }
    const nxt = lower[i + step];
    if (onset === 'ng' && (!nxt || !'aiueo'.includes(nxt))) {
      out += '\u1BF0';
      i += step;
      continue;
    }
    if (onset === 'h' && (!nxt || !'aiueo'.includes(nxt)) && (variant === 'karo' || variant === 'pakpak' || variant === 'simalungun')) {
      out += '\u1BF1';
      i += step;
      continue;
    }
    out += mapped;
    i += step;
    if (lower[i] && 'aiueo'.includes(lower[i])) {
      out += vowMap[lower[i]];
      i++;
    } else {
      out += killer;
    }
  }
  const codepoints = [...out].filter((c) => c !== ' ').map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`);
  return { batak: out, codepoints, killerUsed };
}

const VARIANT_LABELS: Record<ScriptVariant, string> = {
  toba: 'Toba (Surat Toba)',
  karo: 'Karo (Surat Karo)',
  simalungun: 'Simalungun (Surat Timur)',
  pakpak: 'Pakpak (Surat Dairi)',
  mandailing: 'Angkola–Mandailing (dengan Tompi U+1BE6)',
};

export function ScriptConverterClient({ lang = 'id' }: { lang?: 'id' | 'en' }) {
  const [text, setText] = useState('horas');
  const [variant, setVariant] = useState<ScriptVariant>('toba');
  const [apiResult, setApiResult] = useState<{ batak: string; codepoints: string[]; killerUsed: string; engine?: string } | null>(null);

  const localRes = useMemo(() => convertBatakLocal(text, variant), [text, variant]);
  const shown = apiResult ?? localRes;
  const bcp47 = BATAK_BCP47_TAGS[variant].script;

  async function syncWithGoApi(nextText: string, nextVariant: ScriptVariant) {
    setApiResult(null);
    if (!nextText.trim()) return;
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';
      const res = await fetch(`${apiBase}/v1/script/convert?variant=${nextVariant}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: nextText, variant: nextVariant }),
      });
      if (res.ok) {
        setApiResult(await res.json());
      }
    } catch {
      // Uses deterministic logical-order local converter cleanly when offline
    }
  }

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="card-surface" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '16px' }}>
          {SCRIPT_VARIANTS.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                setVariant(v);
                void syncWithGoApi(text, v);
              }}
              className={variant === v ? 'btn-primary' : 'btn-secondary'}
              style={{ minHeight: '38px', fontSize: '0.84rem' }}
            >
              {VARIANT_LABELS[v]}
            </button>
          ))}
        </div>

        <label htmlFor="script-input" style={{ display: 'block', fontWeight: 700, marginBottom: '6px' }}>
          {lang === 'en' ? 'Latin Text (max 240 chars):' : 'Teks Latin (maks. 240 karakter):'}
        </label>
        <input
          id="script-input"
          value={text}
          maxLength={240}
          onChange={(e) => {
            const val = e.target.value;
            setText(val);
            void syncWithGoApi(val, variant);
          }}
          placeholder="Contoh: horas, mejuah, njuah, kacar..."
          style={{
            width: '100%',
            padding: '12px 14px',
            borderRadius: '10px',
            border: '1px solid var(--color-border-strong)',
            background: 'var(--color-surface-subtle)',
            color: 'var(--color-text-primary)',
            fontSize: '1.05rem',
          }}
        />

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '10px' }}>
          {[
            { label: 'Horas (Toba)', text: 'horas', v: 'toba' as const },
            { label: 'Mejuah-juah (Karo)', text: 'mejuah', v: 'karo' as const },
            { label: 'Habonaran (Simalungun)', text: 'habonaran', v: 'simalungun' as const },
            { label: 'Njuah (Pakpak)', text: 'njuah', v: 'pakpak' as const },
            { label: 'Kacar (Mandailing Tompi)', text: 'kacar', v: 'mandailing' as const },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              className="btn-secondary"
              style={{ minHeight: '32px', fontSize: '0.78rem', padding: '4px 10px' }}
              onClick={() => {
                setText(preset.text);
                setVariant(preset.v);
                void syncWithGoApi(preset.text, preset.v);
              }}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div
          style={{
            marginTop: '20px',
            padding: '24px',
            borderRadius: '12px',
            background: 'var(--color-surface-subtle)',
            border: '1px solid var(--color-border-subtle)',
          }}
        >
          <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
            Output Unicode Surat Batak · <code>lang=&quot;{bcp47}&quot;</code> · {shown.killerUsed}
          </div>
          <div
            lang={bcp47}
            style={{
              marginTop: '10px',
              fontSize: 'clamp(2rem, 5vw, 3rem)',
              lineHeight: 1.5,
              wordBreak: 'break-word',
              fontWeight: 600,
            }}
          >
            {shown.batak || '—'}
          </div>
          <div style={{ marginTop: '14px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {shown.codepoints.map((cp, i) => (
              <code
                key={`${cp}-${i}`}
                style={{
                  fontSize: '0.78rem',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  background: 'var(--color-surface-card)',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                {cp}
              </code>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
