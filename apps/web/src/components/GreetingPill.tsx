'use client';

import React, { useEffect, useState } from 'react';
import type { AppLocale } from '../lib/locale';

const PUAK_GREETINGS: Array<{
  slug: string;
  puak: string;
  greeting: string;
  color: string;
}> = [
  { slug: 'toba', puak: 'Toba', greeting: 'Horas', color: '#9E3124' },
  { slug: 'karo', puak: 'Karo', greeting: 'Mejuah-juah', color: '#2F6F6D' },
  { slug: 'pakpak', puak: 'Pakpak', greeting: 'Njuah-juah', color: '#7A542E' },
  { slug: 'simalungun', puak: 'Simalungun', greeting: 'Horas', color: '#A36A1F' },
  { slug: 'angkola', puak: 'Angkola', greeting: 'Horas', color: '#4B5E3C' },
  { slug: 'mandailing', puak: 'Mandailing', greeting: 'Horas', color: '#6E3B4B' },
];

export function GreetingPill({ lang }: { lang: AppLocale }) {
  const [greetingIdx, setGreetingIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);

  const active = PUAK_GREETINGS[greetingIdx];
  const cycleGreeting = () => setGreetingIdx((idx) => (idx + 1) % PUAK_GREETINGS.length);

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (paused || hidden) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      setGreetingIdx((idx) => (idx + 1) % PUAK_GREETINGS.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [paused, hidden]);

  return (
    <div
      className="tb-pill tb-status-pill tb-greeting-pill"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <button
        type="button"
        className="tb-greeting-btn"
        onClick={cycleGreeting}
        aria-label={
          lang === 'en'
            ? `Batak greeting: ${active.greeting} (${active.puak}). Click to switch region.`
            : `Sapaan khas ${active.puak}: ${active.greeting}. Klik untuk ganti puak.`
        }
        title={
          lang === 'en'
            ? 'Horas · Mejuah-juah · Njuah-juah (Click to switch)'
            : 'Horas · Mejuah-juah · Njuah-juah (Klik untuk ganti puak)'
        }
      >
        <span
          className="tb-status-dot"
          style={{ backgroundColor: active.color }}
          aria-hidden="true"
        />
        <span key={greetingIdx} className="tb-greeting-track">
          <span className="tb-greeting-word">{active.greeting}</span>
          <span className="tb-greeting-puak">· {active.puak}</span>
        </span>
      </button>
    </div>
  );
}
