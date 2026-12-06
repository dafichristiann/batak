'use client';

import React, { useEffect, useRef, useState } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  colorIdx: number;
}

const LIGHT_PALETTE = ['#9E2A22', '#1F1A17', '#235E6E', '#7A540B', '#9E2A22'];
const DARK_PALETTE = ['#EB7368', '#F5EFE6', '#6BB6C8', '#E5B84B', '#EB7368'];

export function HeroParticleWordmark({ darkMode }: { darkMode: boolean }) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const darkRef = useRef(darkMode);
  const wakeRef = useRef<(() => void) | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);

  darkRef.current = darkMode;

  useEffect(() => {
    wakeRef.current?.();
  }, [darkMode]);

  useEffect(() => {
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqMobile = window.matchMedia('(max-width: 680px)');
    const syncMotion = () => setReducedMotion(mqMotion.matches);
    const syncMobile = () => setIsMobile(mqMobile.matches);
    syncMotion();
    syncMobile();
    mqMotion.addEventListener('change', syncMotion);
    mqMobile.addEventListener('change', syncMobile);
    return () => {
      mqMotion.removeEventListener('change', syncMotion);
      mqMobile.removeEventListener('change', syncMobile);
    };
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    const cv = canvasRef.current;
    if (!stage || !cv || reducedMotion || isMobile) {
      setCanvasReady(false);
      return;
    }

    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let pSize = 2.4;
    let particles: Particle[] = [];
    let buckets: Particle[][] = [[], [], [], [], []];
    let rafId = 0;
    let inView = true;
    let docVisible = typeof document !== 'undefined' ? !document.hidden : true;
    let lastDrawnDark = darkRef.current;
    const mouse = { x: -9999, y: -9999 };

    const lines = ['TANAH', 'BATAK'];

    function sizeCanvas() {
      if (!cv || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth || 1200;
      H = cv.clientHeight || 420;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function buildParticles() {
      if (W <= 0 || H <= 0) return;
      const off = document.createElement('canvas');
      off.width = W;
      off.height = H;
      const octx = off.getContext('2d');
      if (!octx) return;

      octx.textAlign = 'center';
      octx.textBaseline = 'middle';
      octx.font = '800 100px "Plus Jakarta Sans", system-ui, sans-serif';
      let maxW = 1;
      for (const line of lines) {
        maxW = Math.max(maxW, octx.measureText(line).width);
      }

      const fs = Math.min(((W * 0.93) / maxW) * 100, H * 0.50);
      octx.font = `800 ${fs}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const lh = fs * 0.90;
      octx.fillStyle = '#000';
      octx.fillText(lines[0], W / 2, H / 2 - lh / 2);
      octx.fillText(lines[1], W / 2, H / 2 + lh / 2);

      const data = octx.getImageData(0, 0, W, H).data;
      const step = Math.max(2, Math.min(3, Math.round(fs / 54)));
      pSize = Math.max(2.2, Math.min(2.85, fs / 72));

      const targets: number[] = [];
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          if (data[(y * W + x) * 4 + 3] > 128) {
            targets.push(x + (y << 16));
          }
        }
      }

      const next: Particle[] = [];
      const nextBuckets: Particle[][] = [[], [], [], [], []];
      for (let k = 0; k < targets.length; k++) {
        const tx = targets[k] & 0xffff;
        const ty = targets[k] >> 16;
        const prev = particles[k];
        const band = Math.floor(ty / (step * 4));
        const loomDir = band % 2 === 0 ? -1 : 1;
        const loomSpread = loomDir * (48 + ((k * 7) % 64));
        const verticalOffset = ((k % 5) - 2) * 5;
        const colorIdx = (k + Math.floor(tx / 22)) % LIGHT_PALETTE.length;
        const p: Particle = {
          x: prev ? prev.x : tx + loomSpread,
          y: prev ? prev.y : ty + verticalOffset,
          vx: prev ? prev.vx : -loomDir * 1.4,
          vy: prev ? prev.vy : 0,
          tx,
          ty,
          colorIdx,
        };
        next.push(p);
        nextBuckets[colorIdx].push(p);
      }
      particles = next;
      buckets = nextBuckets;
    }

    function scheduleTick() {
      if (cancelled || rafId || !inView || !docVisible || particles.length === 0) return;
      rafId = window.requestAnimationFrame(tick);
    }

    function tick() {
      rafId = 0;
      if (!ctx || cancelled || !inView || !docVisible) return;
      ctx.clearRect(0, 0, W, H);

      const isDark = darkRef.current;
      const palette = isDark ? DARK_PALETTE : LIGHT_PALETTE;
      const radius = 98;
      const radiusSq = radius * radius;
      const pointerActive = finePointer && mouse.x > -9000 && mouse.y > -9000;
      let maxMotion = isDark !== lastDrawnDark ? 1 : 0;
      lastDrawnDark = isDark;

      for (let c = 0; c < buckets.length; c++) {
        const group = buckets[c];
        if (group.length === 0) continue;
        ctx.fillStyle = palette[c];

        for (let i = 0; i < group.length; i++) {
          const p = group[i];
          let ax = (p.tx - p.x) * 0.042;
          let ay = (p.ty - p.y) * 0.042;

          if (pointerActive) {
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < radiusSq) {
              const d = Math.sqrt(d2) || 1;
              const force = ((radius - d) / radius) * 4.8;
              ax += (dx / d) * force;
              ay += (dy / d) * force;
            }
          }

          p.vx = (p.vx + ax) * 0.83;
          p.vy = (p.vy + ay) * 0.83;
          p.x += p.vx;
          p.y += p.vy;

          const motion = Math.abs(p.tx - p.x) + Math.abs(p.ty - p.y) + Math.abs(p.vx) + Math.abs(p.vy);
          if (motion > maxMotion) maxMotion = motion;

          ctx.fillRect(p.x, p.y, pSize, pSize);
        }
      }

      if (maxMotion > 0.06 || pointerActive) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        // Snap cleanly to targets and sleep until next pointer/resize/visibility trigger
        ctx.clearRect(0, 0, W, H);
        for (let c = 0; c < buckets.length; c++) {
          const group = buckets[c];
          if (group.length === 0) continue;
          ctx.fillStyle = palette[c];
          for (let i = 0; i < group.length; i++) {
            const p = group[i];
            p.x = p.tx;
            p.y = p.ty;
            p.vx = 0;
            p.vy = 0;
            ctx.fillRect(p.tx, p.ty, pSize, pSize);
          }
        }
      }
    }

    wakeRef.current = scheduleTick;

    const emitPulse = (cx: number, cy: number) => {
      const pulseRadius = 175;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const dx = p.x - cx;
        const dy = p.y - cy;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        if (dist < pulseRadius) {
          const impulse = ((pulseRadius - dist) / pulseRadius) * 11;
          p.vx += (dx / dist) * impulse;
          p.vy += (dy / dist) * impulse;
        }
      }
      scheduleTick();
    };

    const onMove = (e: PointerEvent) => {
      if (!finePointer) return;
      const rect = cv.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      scheduleTick();
    };
    const onDown = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      emitPulse(e.clientX - rect.left, e.clientY - rect.top);
    };
    const onLeave = () => {
      mouse.x = -9999;
      mouse.y = -9999;
    };

    let resizeTimer = 0;
    const onResize = () => {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (cancelled) return;
        sizeCanvas();
        buildParticles();
        scheduleTick();
      }, 160);
    };

    const onVisibility = () => {
      docVisible = !document.hidden;
      if (!docVisible && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else if (docVisible && inView) {
        scheduleTick();
      }
    };

    const observer =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const entry = entries[0];
              inView = Boolean(entry?.isIntersecting);
              if (!inView && rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
              } else if (inView && docVisible) {
                scheduleTick();
              }
            },
            { threshold: 0.05 },
          )
        : null;

    if (observer) observer.observe(stage);

    const start = () => {
      if (cancelled) return;
      sizeCanvas();
      buildParticles();
      setCanvasReady(true);
      scheduleTick();
    };

    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);
    document.addEventListener('visibilitychange', onVisibility);

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) start();
        })
        .catch(() => {
          if (!cancelled) start();
        });
    } else {
      start();
    }

    return () => {
      cancelled = true;
      wakeRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      observer?.disconnect();
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [reducedMotion, isMobile]);

  const showStaticAlways = reducedMotion || isMobile;

  return (
    <div ref={stageRef} className="tb-wordmark-stage">
      {!showStaticAlways && (
        <canvas
          ref={canvasRef}
          className={`tb-particle-canvas ${canvasReady ? 'is-ready' : ''}`}
          aria-hidden="true"
        />
      )}
      <h1
        className={
          showStaticAlways
            ? 'tb-wordmark-fallback tb-wordmark-fallback--always'
            : canvasReady
              ? 'tb-wordmark-fallback tb-wordmark-fallback--sr'
              : 'tb-wordmark-fallback tb-wordmark-fallback--ssr'
        }
      >
        TANAH{' '}
        <br />
        <span className="tb-wordmark-accent">BATAK</span>
      </h1>
    </div>
  );
}
