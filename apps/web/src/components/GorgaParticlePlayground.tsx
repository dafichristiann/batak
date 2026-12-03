'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';

interface MotifBody {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  vrot: number;
  kind: 'gorga' | 'ulos' | 'star';
  color: string;
  alpha: number;
  born: number;
}

const LIGHT_MOTIF_COLORS = ['#9E2A22', '#C89B3C', '#235E6E', '#1F1A17', '#A34E12'];
const DARK_MOTIF_COLORS = ['#EB7368', '#E5B84B', '#6BB6C8', '#F5EFE6', '#F0944D'];

export function GorgaParticlePlayground({
  lang,
  darkMode,
}: {
  lang: 'id' | 'en';
  darkMode: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bodiesRef = useRef<MotifBody[]>([]);
  const rafRef = useRef<number>(0);
  const darkRef = useRef(darkMode);
  const [tapCount, setTapCount] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  darkRef.current = darkMode;

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv || reducedMotion) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    function syncSize() {
      if (!cv || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth || 880;
      const h = cv.clientHeight || 300;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    syncSize();
    window.addEventListener('resize', syncSize);

    return () => {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.removeEventListener('resize', syncSize);
    };
  }, [reducedMotion]);

  function drawMotif(c: CanvasRenderingContext2D, b: MotifBody) {
    c.save();
    c.translate(b.x, b.y);
    c.rotate(b.rot);
    c.globalAlpha = b.alpha;
    c.fillStyle = b.color;
    c.strokeStyle = b.color;
    c.lineWidth = 2;

    if (b.kind === 'ulos') {
      c.beginPath();
      c.moveTo(0, -b.r);
      c.lineTo(b.r * 0.85, 0);
      c.lineTo(0, b.r);
      c.lineTo(-b.r * 0.85, 0);
      c.closePath();
      c.fill();
      c.strokeStyle = darkRef.current ? '#141210' : '#FBF7F0';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(0, -b.r * 0.45);
      c.lineTo(b.r * 0.38, 0);
      c.lineTo(0, b.r * 0.45);
      c.lineTo(-b.r * 0.38, 0);
      c.closePath();
      c.stroke();
    } else if (b.kind === 'gorga') {
      c.beginPath();
      c.arc(0, 0, b.r * 0.85, 0, Math.PI * 2);
      c.stroke();
      c.beginPath();
      c.arc(0, 0, b.r * 0.42, 0, Math.PI * 2);
      c.fill();
    } else {
      c.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? b.r : b.r * 0.45;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
    }
    c.restore();
  }

  function startLoop() {
    if (rafRef.current) return;
    const step = () => {
      const cv = canvasRef.current;
      const ctx = cv?.getContext('2d');
      if (!cv || !ctx) {
        rafRef.current = 0;
        return;
      }

      const w = cv.clientWidth || 880;
      const h = cv.clientHeight || 300;
      ctx.clearRect(0, 0, w, h);

      const now = Date.now();
      const list = bodiesRef.current;

      for (let i = list.length - 1; i >= 0; i--) {
        const b = list[i];
        const age = now - b.born;
        if (age > 6500) {
          b.alpha -= 0.03;
          if (b.alpha <= 0) {
            list.splice(i, 1);
            continue;
          }
        }

        b.vy += 0.24;
        b.vx *= 0.992;
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vrot;

        if (b.y + b.r > h - 6) {
          b.y = h - 6 - b.r;
          b.vy *= -0.56;
          b.vx *= 0.94;
          b.vrot *= 0.9;
        }
        if (b.x - b.r < 6) {
          b.x = 6 + b.r;
          b.vx *= -0.7;
        } else if (b.x + b.r > w - 6) {
          b.x = w - 6 - b.r;
          b.vx *= -0.7;
        }

        drawMotif(ctx, b);
      }

      if (list.length > 0) {
        rafRef.current = window.requestAnimationFrame(step);
      } else {
        ctx.clearRect(0, 0, w, h);
        rafRef.current = 0;
      }
    };

    rafRef.current = window.requestAnimationFrame(step);
  }

  function spawnBurst() {
    setTapCount((n) => n + 1);
    if (reducedMotion) return;

    const cv = canvasRef.current;
    const w = cv?.clientWidth || 880;
    const palette = darkRef.current ? DARK_MOTIF_COLORS : LIGHT_MOTIF_COLORS;
    const kinds: MotifBody['kind'][] = ['ulos', 'gorga', 'star'];

    const spawned: MotifBody[] = [];
    for (let i = 0; i < 16; i++) {
      // Spawn toward left/right flanks on desktop so motifs frame the readable center card
      const side = i % 2 === 0 ? -1 : 1;
      const spread = w > 640 ? side * (160 + Math.random() * Math.max(80, w * 0.25)) : (Math.random() - 0.5) * (w * 0.7);
      spawned.push({
        x: Math.max(24, Math.min(w - 24, w * 0.5 + spread)),
        y: 22 + Math.random() * 24,
        vx: (Math.random() - 0.5) * 5.2,
        vy: -0.8 - Math.random() * 2.5,
        r: 10 + Math.random() * 11,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.08,
        kind: kinds[i % kinds.length],
        color: palette[i % palette.length],
        alpha: 0.92,
        born: Date.now(),
      });
    }

    bodiesRef.current = [...bodiesRef.current.slice(-96), ...spawned];
    startLoop();
  }

  return (
    <section className="tb-dropfun" id="interaksi" aria-labelledby="tb-dropfun-title">
      <div className="tb-wrap">
        <div className="tb-dropfun-box">
          {!reducedMotion && (
            <canvas ref={canvasRef} className="tb-dropfun-canvas" aria-hidden="true" />
          )}
          <div className="tb-dropfun-inner">
            <span className="tb-eyebrow">
              {lang === 'en' ? 'Desa Na Ualu & Ulos Geometry' : 'Ornamen Desa Na Ualu & Tenun Ulos'}
            </span>
            <h2 id="tb-dropfun-title" className="tb-section-title">
              {lang === 'en'
                ? 'This button drops Ulos & Gorga motifs'
                : 'Sentuh ornamen Gorga & tenun Ulos'}
            </h2>
            <p className="tb-dropfun-sub">
              {lang === 'en'
                ? 'Eight-point Desa Na Ualu compass stars and diamond Ulos weaves bounce across the archive stage.'
                : 'Bintang delapan penjuru Desa Na Ualu dan motif belah ketupat Ulos berjatuhan di atas kanvas arsip.'}
            </p>
            <button
              type="button"
              onClick={spawnBurst}
              className="btn-primary tb-dropfun-btn"
            >
              <Sparkles size={16} aria-hidden="true" />
              <span>
                {tapCount === 0
                  ? lang === 'en'
                    ? 'Drop motifs'
                    : 'Taburkan ornamen'
                  : lang === 'en'
                    ? `Drop again (${tapCount})`
                    : `Taburkan lagi (${tapCount})`}
              </span>
            </button>
            {reducedMotion && tapCount > 0 && (
              <p role="status" className="tb-dropfun-reduced-note">
                {lang === 'en'
                  ? `Motif tribute triggered ${tapCount}× (motion reduced).`
                  : `Ornamen ditandai ${tapCount}× (animasi diredam sesuai preferensi perangkat).`}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
