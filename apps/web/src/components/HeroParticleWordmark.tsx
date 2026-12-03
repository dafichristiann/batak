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
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const darkRef = useRef(darkMode);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  darkRef.current = darkMode;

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
    const cv = canvasRef.current;
    if (!cv || reducedMotion || isMobile) return;

    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    const finePointer = window.matchMedia('(pointer: fine)').matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let pSize = 2.4;
    let particles: Particle[] = [];
    let rafId = 0;
    const mouse = { x: -9999, y: -9999 };

    const lines = ['TANAH', 'BATAK'];

    function sizeCanvas() {
      if (!cv || !ctx) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth || 1040;
      H = cv.clientHeight || 280;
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

      const fs = Math.min(((W * 0.88) / maxW) * 100, H * 0.45);
      octx.font = `800 ${fs}px "Plus Jakarta Sans", system-ui, sans-serif`;
      const lh = fs * 0.94;
      octx.fillStyle = '#000';
      octx.fillText(lines[0], W / 2, H / 2 - lh / 2);
      octx.fillText(lines[1], W / 2, H / 2 + lh / 2);

      const data = octx.getImageData(0, 0, W, H).data;
      const step = Math.max(2, Math.min(3, Math.round(fs / 46)));
      pSize = Math.max(2.15, Math.min(2.65, fs / 68));

      const targets: number[] = [];
      for (let y = 0; y < H; y += step) {
        for (let x = 0; x < W; x += step) {
          if (data[(y * W + x) * 4 + 3] > 128) {
            targets.push(x + (y << 16));
          }
        }
      }

      const next: Particle[] = [];
      for (let k = 0; k < targets.length; k++) {
        const tx = targets[k] & 0xffff;
        const ty = targets[k] >> 16;
        const prev = particles[k];
        next.push({
          x: prev ? prev.x : tx + (Math.random() - 0.5) * 32,
          y: prev ? prev.y : ty + (Math.random() - 0.5) * 32,
          vx: prev ? prev.vx : 0,
          vy: prev ? prev.vy : 0,
          tx,
          ty,
          colorIdx: (k + Math.floor(tx / 22)) % LIGHT_PALETTE.length,
        });
      }
      particles = next;
    }

    function tick() {
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      const palette = darkRef.current ? DARK_PALETTE : LIGHT_PALETTE;
      const radius = 92;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        let ax = (p.tx - p.x) * 0.032;
        let ay = (p.ty - p.y) * 0.032;

        if (finePointer) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < radius * radius) {
            const d = Math.sqrt(d2) || 1;
            const force = ((radius - d) / radius) * 4.5;
            ax += (dx / d) * force;
            ay += (dy / d) * force;
          }
        }

        p.vx = (p.vx + ax) * 0.85;
        p.vy = (p.vy + ay) * 0.85;
        p.x += p.vx;
        p.y += p.vy;

        ctx.fillStyle = palette[p.colorIdx];
        ctx.fillRect(p.x, p.y, pSize, pSize);
      }

      rafId = window.requestAnimationFrame(tick);
    }

    const onMove = (e: PointerEvent) => {
      const rect = cv.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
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
      }, 160);
    };

    const start = () => {
      if (cancelled) return;
      sizeCanvas();
      buildParticles();
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerleave', onLeave);
    window.addEventListener('resize', onResize);

    start();
    if (document.fonts && document.fonts.load) {
      document.fonts
        .load('800 100px "Plus Jakarta Sans"')
        .then(() => document.fonts.ready)
        .then(() => {
          if (!cancelled) {
            sizeCanvas();
            buildParticles();
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(resizeTimer);
      cv.removeEventListener('pointermove', onMove);
      cv.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion, isMobile]);

  const showStaticFallback = reducedMotion || isMobile;

  return (
    <div className="tb-wordmark-stage">
      {!showStaticFallback && (
        <canvas
          ref={canvasRef}
          className="tb-particle-canvas"
          aria-hidden="true"
        />
      )}
      <h1 className={showStaticFallback ? 'tb-wordmark-fallback tb-wordmark-fallback--always' : 'tb-wordmark-fallback'}>
        TANAH{' '}
        <br />
        <span className="tb-wordmark-accent">BATAK</span>
      </h1>
    </div>
  );
}
