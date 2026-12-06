import * as THREE from 'three';

type TextureKey =
  | 'gorga'
  | 'gorgaBump'
  | 'ijuk'
  | 'ijukBump'
  | 'wood'
  | 'woodBump'
  | 'stone'
  | 'stoneBump'
  | 'ulosRed'
  | 'ulosGold'
  | 'terrainMap'
  | 'terrainBump'
  | 'strataWall'
  | 'waterNormal'
  | 'binduMatogu';

const cache = new Map<TextureKey, THREE.Texture>();

function makeCanvas(size: number, draw: (ctx: CanvasRenderingContext2D, s: number) => void): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, size);
  return canvas;
}

function buildTexture(
  key: TextureKey,
  size: number,
  repeatX: number,
  repeatY: number,
  isColor: boolean,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
): THREE.Texture | null {
  const existing = cache.get(key);
  if (existing) return existing;
  const canvas = makeCanvas(size, draw);
  if (!canvas) return null;
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

/** Deterministic PRNG untuk noise tekstur agar konsisten tiap render. */
function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

export function getGorgaTextures(): { map: THREE.Texture | null; bumpMap: THREE.Texture | null } {
  const map = buildTexture('gorga', 256, 1, 1, true, (ctx, s) => {
    ctx.fillStyle = '#533022';
    ctx.fillRect(0, 0, s, s);

    // Serat papan kayu horizontal
    for (let y = 0; y < s; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? 'rgba(30, 16, 10, 0.25)' : 'rgba(130, 82, 56, 0.14)';
      ctx.fillRect(0, y, s, 4);
    }

    // Sabuk Gorga Tri-Warna (Hitam, Putih Kapur, Merah Ulos, Emas)
    ctx.fillStyle = '#1D1816';
    ctx.fillRect(0, 36, s, 184);
    ctx.fillStyle = '#9E2A22';
    ctx.fillRect(0, 50, s, 156);

    // Motif segitiga Ipon-ipon putih & emas di atas dan bawah
    for (let x = 0; x < s; x += 32) {
      ctx.fillStyle = '#F5EDE0';
      ctx.beginPath();
      ctx.moveTo(x, 50);
      ctx.lineTo(x + 16, 76);
      ctx.lineTo(x + 32, 50);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(x, 206);
      ctx.lineTo(x + 16, 180);
      ctx.lineTo(x + 32, 206);
      ctx.closePath();
      ctx.fill();

      // Motif belah ketupat Desa Na Ualu di tengah
      ctx.strokeStyle = '#F5EDE0';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + 16, 88);
      ctx.lineTo(x + 30, 128);
      ctx.lineTo(x + 16, 168);
      ctx.lineTo(x + 2, 128);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#D19938';
      ctx.beginPath();
      ctx.arc(x + 16, 128, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const bumpMap = buildTexture('gorgaBump', 256, 1, 1, false, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#404040';
    ctx.fillRect(0, 48, s, 160);
    for (let x = 0; x < s; x += 32) {
      ctx.strokeStyle = '#E8E8E8';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x + 16, 88);
      ctx.lineTo(x + 30, 128);
      ctx.lineTo(x + 16, 168);
      ctx.lineTo(x + 2, 128);
      ctx.closePath();
      ctx.stroke();
    }
  });

  return { map, bumpMap };
}

export function getIjukTextures(): { map: THREE.Texture | null; bumpMap: THREE.Texture | null } {
  const map = buildTexture('ijuk', 256, 3, 2, true, (ctx, s) => {
    ctx.fillStyle = '#362D2A';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = hash2d(i, 1) * s;
      const y = hash2d(i, 2) * s;
      const len = 14 + hash2d(i, 3) * 28;
      const bright = hash2d(i, 4);
      ctx.strokeStyle = bright > 0.6 ? '#544741' : bright > 0.25 ? '#403632' : '#221C1A';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (hash2d(i, 5) - 0.5) * 2.5, y + len);
      ctx.stroke();
    }
    // Jalur ikatan rotan horizontal tiap jenjang ijuk
    for (let y = 32; y < s; y += 64) {
      ctx.fillStyle = 'rgba(20, 15, 13, 0.5)';
      ctx.fillRect(0, y, s, 5);
    }
  });

  const bumpMap = buildTexture('ijukBump', 256, 3, 2, false, (ctx, s) => {
    ctx.fillStyle = '#707070';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = hash2d(i, 1) * s;
      const y = hash2d(i, 2) * s;
      const len = 14 + hash2d(i, 3) * 28;
      const v = Math.floor(85 + hash2d(i, 4) * 140);
      ctx.strokeStyle = `rgb(${v},${v},${v})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + len);
      ctx.stroke();
    }
    for (let y = 32; y < s; y += 64) {
      ctx.fillStyle = '#282828';
      ctx.fillRect(0, y, s, 5);
    }
  });

  return { map, bumpMap };
}

export function getWoodTextures(): { map: THREE.Texture | null; bumpMap: THREE.Texture | null } {
  const map = buildTexture('wood', 256, 2, 2, true, (ctx, s) => {
    ctx.fillStyle = '#6A422F';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 420; i++) {
      const y = hash2d(i, 11) * s;
      const w = 40 + hash2d(i, 12) * 180;
      const x = hash2d(i, 13) * s;
      ctx.fillStyle = hash2d(i, 14) > 0.5 ? 'rgba(42, 24, 15, 0.28)' : 'rgba(145, 98, 70, 0.18)';
      ctx.fillRect(x, y, w, 2.2);
    }
    for (let y = 0; y < s; y += 42) {
      ctx.fillStyle = 'rgba(28, 16, 10, 0.45)';
      ctx.fillRect(0, y, s, 2);
    }
  });

  const bumpMap = buildTexture('woodBump', 256, 2, 2, false, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 42) {
      ctx.fillStyle = '#2A2A2A';
      ctx.fillRect(0, y, s, 2);
    }
    for (let i = 0; i < 300; i++) {
      const y = hash2d(i, 11) * s;
      const x = hash2d(i, 13) * s;
      const w = 30 + hash2d(i, 12) * 140;
      ctx.fillStyle = hash2d(i, 14) > 0.5 ? '#9E9E9E' : '#656565';
      ctx.fillRect(x, y, w, 1.5);
    }
  });

  return { map, bumpMap };
}

export function getStoneTextures(): { map: THREE.Texture | null; bumpMap: THREE.Texture | null } {
  const map = buildTexture('stone', 256, 2, 2, true, (ctx, s) => {
    ctx.fillStyle = '#8E887C';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1400; i++) {
      const x = hash2d(i, 21) * s;
      const y = hash2d(i, 22) * s;
      const r = 1 + hash2d(i, 23) * 4.5;
      const tone = hash2d(i, 24);
      ctx.fillStyle =
        tone > 0.72
          ? 'rgba(210, 204, 192, 0.25)'
          : tone > 0.35
            ? 'rgba(92, 87, 78, 0.28)'
            : 'rgba(65, 84, 58, 0.16)'; // lumut halus pada batu vulkanik
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const bumpMap = buildTexture('stoneBump', 256, 2, 2, false, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 1100; i++) {
      const x = hash2d(i, 21) * s;
      const y = hash2d(i, 22) * s;
      const r = 1 + hash2d(i, 23) * 4;
      const g = Math.floor(60 + hash2d(i, 24) * 140);
      ctx.fillStyle = `rgb(${g},${g},${g})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  return { map, bumpMap };
}

export function getUlosTexture(variant: 'red' | 'gold'): THREE.Texture | null {
  const key = variant === 'red' ? 'ulosRed' : 'ulosGold';
  return buildTexture(key, 128, 1, 1, true, (ctx, s) => {
    ctx.fillStyle = variant === 'red' ? '#8C211B' : '#B57B24';
    ctx.fillRect(0, 0, s, s);

    // Lajur tenun hitam & putih tepi ulos
    ctx.fillStyle = '#1B1715';
    ctx.fillRect(10, 0, 14, s);
    ctx.fillRect(s - 24, 0, 14, s);

    ctx.fillStyle = '#F3ECE0';
    ctx.fillRect(26, 0, 6, s);
    ctx.fillRect(s - 32, 0, 6, s);

    // Pucuk rebung & ikat benang tengah
    ctx.fillStyle = variant === 'red' ? '#D69F3D' : '#9E2A22';
    for (let y = 0; y < s; y += 16) {
      ctx.beginPath();
      ctx.moveTo(s / 2, y);
      ctx.lineTo(s / 2 + 12, y + 8);
      ctx.lineTo(s / 2, y + 16);
      ctx.lineTo(s / 2 - 12, y + 8);
      ctx.closePath();
      ctx.fill();
    }
  });
}

export function getBinduMatoguTexture(): THREE.Texture | null {
  return buildTexture('binduMatogu', 256, 1, 1, true, (ctx, s) => {
    ctx.fillStyle = '#F3ECE0';
    ctx.fillRect(0, 0, s, s);

    // Pita geometris Mandailing: hitam (eboni), merah marun, putih gading, dan emas
    ctx.fillStyle = '#221C19';
    ctx.fillRect(0, 0, s, s * 0.24);
    ctx.fillStyle = '#9E2A22';
    ctx.fillRect(0, s * 0.24, s, s * 0.52);
    ctx.fillStyle = '#221C19';
    ctx.fillRect(0, s * 0.76, s, s * 0.24);

    // Belah ketupat berundak Bindu Matogu
    const cols = 4;
    const step = s / cols;
    for (let i = 0; i < cols; i++) {
      const cx = (i + 0.5) * step;
      const cy = s * 0.5;
      ctx.fillStyle = '#F3ECE0';
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.22);
      ctx.lineTo(cx + step * 0.38, cy);
      ctx.lineTo(cx, cy + s * 0.22);
      ctx.lineTo(cx - step * 0.38, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#D49A3A';
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.11);
      ctx.lineTo(cx + step * 0.19, cy);
      ctx.lineTo(cx, cy + s * 0.11);
      ctx.lineTo(cx - step * 0.19, cy);
      ctx.closePath();
      ctx.fill();
    }
  });
}

export function getTerrainDetailTextures(): {
  map: THREE.Texture | null;
  bumpMap: THREE.Texture | null;
} {
  const map = buildTexture('terrainMap', 512, 22, 32, true, (ctx, s) => {
    // Basis putih hangat netral agar vertexColors tampil cerah dan berdetail alami
    ctx.fillStyle = '#F5F4EE';
    ctx.fillRect(0, 0, s, s);

    // Garis kontur topografi & terasering halus (hauma / sabana)
    for (let y = 0; y < s; y += 24) {
      ctx.strokeStyle = y % 48 === 0 ? 'rgba(130, 126, 108, 0.09)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 32) {
        ctx.lineTo(x, y + Math.sin((x / s) * Math.PI * 2 + y * 0.05) * 3.5);
      }
      ctx.stroke();
    }

    // Serabut rumput halus & butiran mineral (bebas kotak piksel besar)
    for (let i = 0; i < 4200; i++) {
      const x = hash2d(i, 41) * s;
      const y = hash2d(i, 42) * s;
      const r = 0.8 + hash2d(i, 43) * 1.9;
      const tone = hash2d(i, 45);
      ctx.fillStyle =
        tone > 0.65
          ? 'rgba(255, 255, 248, 0.18)'
          : tone > 0.3
            ? 'rgba(155, 152, 128, 0.14)'
            : 'rgba(105, 102, 82, 0.12)';
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.3, r * 0.75, hash2d(i, 44) * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  const bumpMap = buildTexture('terrainBump', 512, 22, 32, false, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 20) {
      ctx.strokeStyle = 'rgba(105, 105, 105, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 32) {
        ctx.lineTo(x, y + Math.sin((x / s) * Math.PI * 4 + y * 0.08) * 5);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 3200; i++) {
      const x = hash2d(i, 41) * s;
      const y = hash2d(i, 42) * s;
      const rx = 1.5 + hash2d(i, 43) * 6;
      const ry = 1.2 + hash2d(i, 44) * 2.5;
      const v = Math.floor(85 + hash2d(i, 45) * 90);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, rx, ry);
    }
  });

  return { map, bumpMap };
}

export function getTerrainDetailBump(): THREE.Texture | null {
  return getTerrainDetailTextures().bumpMap;
}

export function getStrataWallTexture(): THREE.Texture | null {
  return buildTexture('strataWall', 512, 6, 1, true, (ctx, s) => {
    const h = s;
    // Lapisan atas: tanah subur & abu vulkanik muda Toba
    ctx.fillStyle = '#6D654E';
    ctx.fillRect(0, 0, s, h * 0.18);
    // Lapisan tufa asam Toba (krem pucat)
    ctx.fillStyle = '#C7BA9C';
    ctx.fillRect(0, h * 0.18, s, h * 0.24);
    // Lapisan ignimbrit cokelat hangat
    ctx.fillStyle = '#8C745D';
    ctx.fillRect(0, h * 0.42, s, h * 0.28);
    // Batuan dasar basal gelap Sumatera
    ctx.fillStyle = '#4B3E36';
    ctx.fillRect(0, h * 0.7, s, h * 0.3);

    // Goresan strata sedimen bergelombang halus
    for (let layer = 0; layer < 8; layer++) {
      const baseY = (layer + 0.5) * (h / 8);
      ctx.strokeStyle = layer % 2 === 0 ? 'rgba(30, 22, 16, 0.22)' : 'rgba(245, 238, 220, 0.18)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= s; x += 24) {
        ctx.lineTo(x, baseY + Math.sin((x / s) * Math.PI * 4 + layer) * 4);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 1400; i++) {
      const x = hash2d(i, 61) * s;
      const y = hash2d(i, 62) * h;
      const r = 1 + hash2d(i, 63) * 3;
      ctx.fillStyle = hash2d(i, 64) > 0.5 ? 'rgba(25, 18, 12, 0.2)' : 'rgba(240, 230, 205, 0.15)';
      ctx.fillRect(x, y, r * 1.6, r);
    }
  });
}

export function getWaterNormalMap(): THREE.Texture | null {
  return buildTexture('waterNormal', 512, 9, 9, false, (ctx, s) => {
    ctx.fillStyle = 'rgb(128, 128, 255)';
    ctx.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 4) {
      for (let x = 0; x < s; x += 4) {
        const u = (x / s) * Math.PI * 2;
        const v = (y / s) * Math.PI * 2;
        const w1 = Math.sin(u * 3 + v * 2);
        const w2 = Math.cos(u * 5 - v * 4) * 0.6;
        const w3 = Math.sin(u * 9 + v * 7) * 0.35;
        const nx = Math.floor(128 + (w1 + w2 + w3) * 14);
        const ny = Math.floor(128 + (Math.cos(v * 4 - u * 2) + w2 - w3) * 14);
        ctx.fillStyle = `rgb(${nx}, ${ny}, 249)`;
        ctx.fillRect(x, y, 4, 4);
      }
    }
  });
}
