'use client';

import React, { useState } from 'react';
import { Volume2, Square } from 'lucide-react';

export function GalleryAudioPreview({ label }: { label: string }) {
  const [playing, setPlaying] = useState(false);

  function togglePlay() {
    if (playing) {
      setPlaying(false);
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    setPlaying(true);
    // Synthesizes brief pentatonic gondang/taganing educational study notes cleanly (0.9s total)
    const freqs = [293.66, 329.63, 392.0, 440.0, 523.25];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.16);
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.15);
    });
    setTimeout(() => {
      setPlaying(false);
      void ctx.close();
    }, 900);
  }

  return (
    <button type="button" onClick={togglePlay} className="btn-secondary" style={{ minHeight: '36px', fontSize: '0.82rem' }}>
      {playing ? <Square size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
      {playing ? 'Memutar Studi Ritme…' : label}
    </button>
  );
}
