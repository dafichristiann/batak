import * as THREE from 'three';
import {
  getStoneTextures,
  getStrataWallTexture,
  getTerrainDetailTextures,
  getWaterNormalMap,
  getWoodTextures,
} from './toba-textures';
import {
  DEM_GRID_BOUNDS,
  SDF_GRID_BOUNDS,
  SIDIHONI_LAKE_RING,
  TOBA_DEM_METERS,
  TOBA_LAKE_SDF,
} from './toba-geodata';

// Skala seragam 1:1 penuh (~70 unit/derajat di sumbu E-W dan N-S) mencakup seluruh 6 Puak Tanah Batak tanpa pemadatan (Karo s.d. Mandailing)
const CENTER_LAT_DEG = 1.92;
const COS_CENTER_LAT = Math.cos((CENTER_LAT_DEG * Math.PI) / 180);
const CORE_MIN_LNG = 98.20;
const CORE_MAX_LNG = 99.78;
const CORE_MIN_LAT = 0.54;
const CORE_MAX_LAT = 3.30;
const CORE_DLNG = CORE_MAX_LNG - CORE_MIN_LNG; // 1.58 deg
const CORE_DLAT = CORE_MAX_LAT - CORE_MIN_LAT; // 2.76 deg
const CORE_WORLD_W = 110.6;
// 110.6 / (1.58 * cos(1.92 deg)) * 2.76 = 193.317 -> rasio 1:1 sejati dari Berastagi s.d. Huta Godang
const CORE_WORLD_D = (CORE_DLAT / (CORE_DLNG * COS_CENTER_LAT)) * CORE_WORLD_W;

export const TOBA_BOUNDS = {
  minLng: CORE_MIN_LNG,
  maxLng: CORE_MAX_LNG,
  minLat: CORE_MIN_LAT,
  maxLat: CORE_MAX_LAT,
  centerLng: 98.99,
  centerLat: CENTER_LAT_DEG,
  worldWidth: CORE_WORLD_W,
  worldDepth: CORE_WORLD_D,
};

export const DIORAMA_BOUNDS = {
  worldWidth: 112,
  worldDepth: 196,
};

export interface TerrainCollider {
  x: number;
  z: number;
  radius: number;
}

export const WATER_LEVEL_M = 905;
export const ELEV_SCALE = 0.0042;

// Lokasi seluruh 23 landmark lintas 6 Puak agar hutan, batu alam, & satwa tidak menabrak bangunan
export const LANDMARK_COORDS: ReadonlyArray<[number, number]> = [
  [98.98, 2.40], // danau-toba
  [98.79, 2.6074], // pulau-samosir
  [98.65, 2.6], // pusuk-buhit
  [98.6959, 2.6074], // pangururan
  [98.862, 2.62], // tomok
  [98.831, 2.6795], // ambarita
  [98.8192, 2.3211], // bakara
  [99.0653, 2.3356], // balige
  [99.1267, 2.3543], // laguboti
  [98.9688, 2.0167], // tarutung
  [98.9239, 2.3553], // muara
  [98.3994, 2.0124], // barus
  [98.508, 3.192], // berastagi (Karo)
  [98.481, 3.1536], // desa-lingga (Karo)
  [98.532, 2.968], // desa-dokan (Karo)
  [98.685, 2.905], // pematang-purba (Simalungun)
  [98.85, 2.9667], // pematang-raya (Simalungun)
  [98.9167, 2.8667], // sidamanik (Simalungun)
  [98.316, 2.7495], // sidikalang (Pakpak)
  [98.327, 2.559], // salak-pakpak (Pakpak)
  [99.2725, 1.3775], // padangsidimpuan (Angkola)
  [99.558, 0.855], // panyabungan (Mandailing)
  [99.648, 0.654], // huta-godang (Mandailing)
];

const HALF_CORE_W = CORE_WORLD_W * 0.5;
const HALF_CORE_D = CORE_WORLD_D * 0.5;
const UNITS_PER_DEG_LNG = CORE_WORLD_W / CORE_DLNG;
const UNITS_PER_DEG_LAT = CORE_WORLD_D / CORE_DLAT;

/**
 * Proyeksi 1:1 sejati koordinat WGS84 (lng, lat) ke ruang dunia 3D Three.js [x, z]
 * pada skala metrik seragam (~70 unit/deg) mencakup seluruh 6 Puak Tanah Batak dari Karo ke Mandailing.
 */
export function lngLatToWorld(lng: number, lat: number): { x: number; z: number } {
  const x = ((lng - CORE_MIN_LNG) / CORE_DLNG - 0.5) * CORE_WORLD_W;
  const z = (0.5 - (lat - CORE_MIN_LAT) / CORE_DLAT) * CORE_WORLD_D;
  return { x, z };
}

/**
 * Invers presisi dari koordinat dunia 3D [x, z] kembali ke WGS84 (lng, lat).
 */
export function worldToLngLat(x: number, z: number): { lng: number; lat: number } {
  const lng = CORE_MIN_LNG + (x / CORE_WORLD_W + 0.5) * CORE_DLNG;
  const lat = CORE_MIN_LAT + (0.5 - z / CORE_WORLD_D) * CORE_DLAT;
  return { lng, lat };
}

/**
 * Mengidentifikasi perairan laut asli (Samudra Hindia di pesisir barat Barus–Sibolga–Natal
 * dan Selat Malaka di sudut timur laut Serdang/Asahan) berdasarkan data DEM nyata.
 */
export function isCoastalOcean(lng: number, lat: number, rawDemMeters: number): boolean {
  if (rawDemMeters > 2.5) return false;
  if (lng < 99.32 && lat < 2.32) return true;
  if (lng > 99.18 && lat > 2.95) return true;
  return false;
}

export function worldToHeightY(elevMeters: number): number {
  if (elevMeters >= 880) {
    if (elevMeters <= 1240) {
      return (elevMeters - WATER_LEVEL_M) * ELEV_SCALE;
    }
    // Lengkung halus di atas 1.240 mdpl agar gunung berapi padam Danau Toba tampak membulat alami sekaligus memberi ruang tinggi puncak Pusuk Buhit
    const base = (1240 - WATER_LEVEL_M) * ELEV_SCALE;
    const excess = elevMeters - 1240;
    const smoothedExcess = (excess / (1 + excess / 2600)) * ELEV_SCALE * 0.92;
    return base + smoothedExcess;
  }
  if (elevMeters <= 0) {
    return -1.56 + Math.max(-0.18, elevMeters * 0.01);
  }
  // Transisi lembut lereng barat Barus (0..880 m) -> (-1.56..-0.105) agar pantai ~12m berada jelas di atas laut (-1.55)
  const frac = Math.pow(elevMeters / 880, 0.55);
  return -1.56 + frac * 1.455;
}

export function sampleLakeSdfDeg(lng: number, lat: number): number {
  if (
    lng < SDF_GRID_BOUNDS.minLng ||
    lng > SDF_GRID_BOUNDS.maxLng ||
    lat < SDF_GRID_BOUNDS.minLat ||
    lat > SDF_GRID_BOUNDS.maxLat
  ) {
    return 0.1;
  }
  const fx = ((lng - SDF_GRID_BOUNDS.minLng) / (SDF_GRID_BOUNDS.maxLng - SDF_GRID_BOUNDS.minLng)) * (SDF_GRID_BOUNDS.width - 1);
  const fy = ((lat - SDF_GRID_BOUNDS.minLat) / (SDF_GRID_BOUNDS.maxLat - SDF_GRID_BOUNDS.minLat)) * (SDF_GRID_BOUNDS.height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(SDF_GRID_BOUNDS.width - 1, x0 + 1);
  const y1 = Math.min(SDF_GRID_BOUNDS.height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const w = SDF_GRID_BOUNDS.width;
  const v00 = TOBA_LAKE_SDF[y0 * w + x0];
  const v10 = TOBA_LAKE_SDF[y0 * w + x1];
  const v01 = TOBA_LAKE_SDF[y1 * w + x0];
  const v11 = TOBA_LAKE_SDF[y1 * w + x1];
  const top = v00 * (1 - tx) + v10 * tx;
  const bot = v01 * (1 - tx) + v11 * tx;
  return (top * (1 - ty) + bot * ty) / 10000;
}

function sampleDemMeters(lng: number, lat: number): number {
  const cLng = Math.max(DEM_GRID_BOUNDS.minLng, Math.min(DEM_GRID_BOUNDS.maxLng, lng));
  const cLat = Math.max(DEM_GRID_BOUNDS.minLat, Math.min(DEM_GRID_BOUNDS.maxLat, lat));
  const fx = ((cLng - DEM_GRID_BOUNDS.minLng) / (DEM_GRID_BOUNDS.maxLng - DEM_GRID_BOUNDS.minLng)) * (DEM_GRID_BOUNDS.width - 1);
  const fy = ((cLat - DEM_GRID_BOUNDS.minLat) / (DEM_GRID_BOUNDS.maxLat - DEM_GRID_BOUNDS.minLat)) * (DEM_GRID_BOUNDS.height - 1);
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(DEM_GRID_BOUNDS.width - 1, x0 + 1);
  const y1 = Math.min(DEM_GRID_BOUNDS.height - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const w = DEM_GRID_BOUNDS.width;
  const v00 = TOBA_DEM_METERS[y0 * w + x0];
  const v10 = TOBA_DEM_METERS[y0 * w + x1];
  const v01 = TOBA_DEM_METERS[y1 * w + x0];
  const v11 = TOBA_DEM_METERS[y1 * w + x1];
  const top = v00 * (1 - tx) + v10 * tx;
  const bot = v01 * (1 - tx) + v11 * tx;
  return top * (1 - ty) + bot * ty;
}

/**
 * Menghaluskan puncak & punggungan pegunungan SRTM dengan tapis Gaussian 9 titik
 * agar bukit kaldera Danau Toba tampil membulat alami (gunung padam), bukan gerigi tajam.
 */
function sampleSmoothMountainDem(lng: number, lat: number): number {
  const raw = sampleDemMeters(lng, lat);
  if (raw < 120) return raw;
  const r = 0.014;
  let weighted = raw * 2.4;
  let totalW = 2.4;
  for (const [dx, dy, wt] of [
    [-r, 0, 1.0],
    [r, 0, 1.0],
    [0, -r, 1.0],
    [0, r, 1.0],
    [-r * 0.85, -r * 0.85, 0.7],
    [r * 0.85, -r * 0.85, 0.7],
    [-r * 0.85, r * 0.85, 0.7],
    [r * 0.85, r * 0.85, 0.7],
  ] as const) {
    const s = sampleDemMeters(lng + dx, lat + dy);
    // Jaga agar puncak di dekat pesisir tidak tercampur nilai laut 0 m
    if (s > 40) {
      weighted += s * wt;
      totalW += wt;
    }
  }
  const smoothVal = weighted / totalW;
  const blend = smoothstep(140, 820, raw);
  return raw * (1 - blend) + smoothVal * blend;
}

function gaussian2D(
  lng: number,
  lat: number,
  cLng: number,
  cLat: number,
  rx: number,
  ry: number,
  angleRad = 0,
): number {
  const dx = lng - cLng;
  const dy = lat - cLat;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  const u = (dx * cos + dy * sin) / rx;
  const v = (-dx * sin + dy * cos) / ry;
  return Math.exp(-(u * u + v * v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Teras kompak di bawah pondasi landmark agar bangunan menapak 100% rata tanpa merusak garis pantai 1:1
const LANDMARK_TERRACES: ReadonlyArray<{
  lng: number;
  lat: number;
  targetElev: number;
  innerR: number;
  outerR: number;
}> = [
  { lng: 98.79, lat: 2.6074, targetElev: 1220, innerR: 0.02, outerR: 0.036 }, // pulau-samosir
  { lng: 98.65, lat: 2.6, targetElev: 2560, innerR: 0.015, outerR: 0.025 }, // pusuk-buhit (puncak menjulang)
  { lng: 98.671, lat: 2.6074, targetElev: 1005, innerR: 0.004, outerR: 0.009 }, // pangkal barat Jembatan Tano Ponggol
  { lng: 98.725, lat: 2.6074, targetElev: 1005, innerR: 0.009, outerR: 0.018 }, // tepian kota Pangururan (pangkal timur Samosir)
  { lng: 98.862, lat: 2.62, targetElev: 945, innerR: 0.014, outerR: 0.026 }, // tomok
  { lng: 98.831, lat: 2.6795, targetElev: 924, innerR: 0.014, outerR: 0.026 }, // ambarita
  { lng: 98.8192, lat: 2.3211, targetElev: 930, innerR: 0.014, outerR: 0.026 }, // bakara
  { lng: 99.0653, lat: 2.3356, targetElev: 922, innerR: 0.014, outerR: 0.026 }, // balige
  { lng: 99.1267, lat: 2.3543, targetElev: 938, innerR: 0.019, outerR: 0.034 }, // laguboti
  { lng: 98.9239, lat: 2.3553, targetElev: 922, innerR: 0.014, outerR: 0.026 }, // muara
  { lng: 98.9688, lat: 2.0167, targetElev: 949, innerR: 0.02, outerR: 0.038 }, // tarutung
  { lng: 98.3994, lat: 2.0124, targetElev: 18, innerR: 0.014, outerR: 0.026 }, // barus
  { lng: 98.508, lat: 3.192, targetElev: 1397, innerR: 0.02, outerR: 0.038 }, // berastagi
  { lng: 98.481, lat: 3.1536, targetElev: 1298, innerR: 0.019, outerR: 0.035 }, // desa-lingga
  { lng: 98.532, lat: 2.968, targetElev: 1362, innerR: 0.02, outerR: 0.038 }, // desa-dokan
  { lng: 98.685, lat: 2.905, targetElev: 1359, innerR: 0.02, outerR: 0.038 }, // pematang-purba
  { lng: 98.85, lat: 2.9667, targetElev: 1003, innerR: 0.02, outerR: 0.038 }, // pematang-raya
  { lng: 98.9167, lat: 2.8667, targetElev: 852, innerR: 0.02, outerR: 0.038 }, // sidamanik
  { lng: 98.316, lat: 2.7495, targetElev: 1066, innerR: 0.02, outerR: 0.038 }, // sidikalang
  { lng: 98.327, lat: 2.559, targetElev: 869, innerR: 0.02, outerR: 0.038 }, // salak-pakpak
  { lng: 99.2725, lat: 1.3775, targetElev: 307, innerR: 0.022, outerR: 0.042 }, // padangsidimpuan
  { lng: 99.558, lat: 0.855, targetElev: 216, innerR: 0.022, outerR: 0.042 }, // panyabungan
  { lng: 99.648, lat: 0.654, targetElev: 719, innerR: 0.022, outerR: 0.042 }, // huta-godang
];

/**
 * Mengambil elevasi geospasial nyata 1:1 seluruh 6 Puak Tanah Batak (Karo, Simalungun, Pakpak,
 * Toba, Silindung-Barus, Angkola, hingga Mandailing) dari SDF pantai OSM & SRTM DEM nyata (240x360).
 */
export function sampleTobaElevationMeters(lng: number, lat: number): number {
  const sdfDeg = sampleLakeSdfDeg(lng, lat);

  // 1. Wilayah Perairan Danau Toba + Selat Tano Ponggol–Silimapuluh + Teluk Selatan & Porsea
  if (sdfDeg <= 0) {
    const depthRatio = Math.min(1, (-sdfDeg) / 0.048);
    return WATER_LEVEL_M - 14 - 356 * Math.pow(depthRatio, 0.56);
  }

  // 2. Daratan & Laut Pesisir nyata (berbasis SRTM DEM 240x360 dengan tapis halus punggungan gunung padam)
  let elev = sampleSmoothMountainDem(lng, lat);
  if (isCoastalOcean(lng, lat, elev)) {
    elev = -5;
  } else {
    // Pastikan seluruh pesisir danau & pulau tetap jelas di atas permukaan danau (905 m)
    const nearCoastLowland = (lng < 98.58 && lat < 2.34) || (lng > 99.18 && lat > 2.95) || lat < 2.22;
    if (!nearCoastLowland && sdfDeg < 0.08) {
      const shoreLift = WATER_LEVEL_M + 3.5 + Math.min(24, sdfDeg * 1400);
      if (elev < shoreLift) elev = shoreLift;
    }

    // Kubah gunung api padam Pusuk Buhit dibuat menjulang lebih tinggi (~2.560 mdpl) dengan profil kubah halus alami & cekungan Danau Sidihoni
    const pusukShoreMask = smoothstep(0.004, 0.013, sdfDeg);
    const pusukShoulder = gaussian2D(lng, lat, 98.65, 2.6, 0.034, 0.034);
    const pusukDome = gaussian2D(lng, lat, 98.65, 2.6, 0.02, 0.02);
    elev = elev + (1860 - elev) * Math.pow(pusukShoulder, 0.88) * 0.65;
    elev = elev + (2620 - elev) * Math.pow(pusukDome, 0.9) * 0.88 * pusukShoreMask;

    const sidihoniCenter = SIDIHONI_LAKE_RING[0];
    const sidihoniDip = gaussian2D(lng, lat, sidihoniCenter ? 98.79 : 98.79, 2.59, 0.011, 0.01);
    elev -= 95 * sidihoniDip;
  }

  // Meratakan teras landasan bangunan secara lokal hanya pada daratan kering
  for (const pad of LANDMARK_TERRACES) {
    const dist = Math.hypot(lng - pad.lng, lat - pad.lat);
    if (dist < pad.outerR) {
      const w = (1 - smoothstep(pad.innerR, pad.outerR, dist)) * smoothstep(0.0004, 0.0028, sdfDeg);
      elev = elev * (1 - w) + pad.targetElev * w;
    }
  }

  return Math.max(-10, Math.min(2800, elev));
}

void HALF_CORE_W;
void HALF_CORE_D;
void UNITS_PER_DEG_LNG;
void UNITS_PER_DEG_LAT;

const COLOR_STOPS: Array<{ elev: number; hex: string }> = [
  { elev: 820, hex: '#496E70' },
  { elev: 901, hex: '#9E9B7D' },
  { elev: 908, hex: '#CFC5A3' }, // Pasir pantai & batu tufa Toba pucat di garis air
  { elev: 938, hex: '#7F9954' }, // Sawah / Hauma lembah tepi danau
  { elev: 1120, hex: '#638348' }, // Sabana & bukit hijau lembut Toba
  { elev: 1420, hex: '#4F6C3F' }, // Lereng gunung berhutan pinus & padang rumput
  { elev: 1720, hex: '#5D6E48' }, // Punggungan bukit sabana gunung padam
  { elev: 2150, hex: '#727858' }, // Kubah gunung padam bervegetasi halus
  { elev: 2800, hex: '#8F8A74' }, // Puncak tertinggi berbatu lembut
];

function sampleSlopeMagnitude(lng: number, lat: number): number {
  const dl = 0.0045;
  const eX = sampleTobaElevationMeters(lng + dl, lat) - sampleTobaElevationMeters(lng - dl, lat);
  const eY = sampleTobaElevationMeters(lng, lat + dl) - sampleTobaElevationMeters(lng, lat - dl);
  return Math.sqrt(eX * eX + eY * eY) / (dl * 2);
}

function elevationAndSlopeToColor(
  elev: number,
  slope: number,
  lng: number,
  lat: number,
  isSamosir: boolean,
  isWestCoast: boolean,
): THREE.Color {
  const isCoastBeach = (isWestCoast || (lng > 99.18 && lat > 2.95)) && elev < 28;
  if (isCoastBeach) {
    // Pasir pantai pesisir Barus–Sibolga–Natal & pantai timur menuju hutan tropis
    const t = Math.max(0, Math.min(1, (elev - 2) / 26));
    const coastCol = new THREE.Color('#D4C396').lerp(new THREE.Color('#6F894F'), Math.pow(t, 0.72));
    if (slope > 2200) {
      coastCol.lerp(new THREE.Color('#7C6D59'), 0.35);
    }
    return coastCol;
  }

  // Lembah dan dataran rendah subur di luar Cekungan Danau Toba (Siantar, Angkola, Mandailing, Pakpak) tetap hijau tropis
  const sdfDeg = sampleLakeSdfDeg(lng, lat);
  const effectiveElev = sdfDeg > 0.006 && elev < 912 ? 914 + Math.max(0, elev / 912) * 32 : elev;

  const color = new THREE.Color(COLOR_STOPS[0].hex);
  if (effectiveElev > COLOR_STOPS[0].elev) {
    let matched = false;
    for (let i = 1; i < COLOR_STOPS.length; i++) {
      const prev = COLOR_STOPS[i - 1];
      const curr = COLOR_STOPS[i];
      if (effectiveElev <= curr.elev) {
        const t = (effectiveElev - prev.elev) / (curr.elev - prev.elev);
        color.set(prev.hex).lerp(new THREE.Color(curr.hex), t);
        matched = true;
        break;
      }
    }
    if (!matched) color.set(COLOR_STOPS[COLOR_STOPS.length - 1].hex);
  }

  // Variasi pola terasering sawah (hauma) di lembah subur Balige-Laguboti, Bakara, Silindung, Angkola, Mandailing, & Samosir
  const inFertileValley =
    (lng > 98.9 && lng < 99.16 && lat > 2.28 && lat < 2.4 && elev > 908 && elev < 1040) || // Balige-Laguboti-Muara
    (lng > 98.89 && lng < 99.05 && lat > 1.97 && lat < 2.1 && elev < 1060) || // Silindung Tarutung
    (lng > 98.78 && lng < 98.85 && lat > 2.29 && lat < 2.36 && elev > 908 && elev < 1030) || // Bakara
    (lng > 99.22 && lng < 99.65 && lat > 0.72 && lat < 1.52 && elev > 120 && elev < 550) || // Angkola & Mandailing
    (isSamosir && elev > 908 && elev < 1040);
  if (inFertileValley) {
    const paddyBand = Math.sin((lng * 140 + lat * 90) * Math.PI) * 0.5 + 0.5;
    color.lerp(new THREE.Color('#8BA658'), paddyBand * 0.28);
  }

  // Lereng curam kaldera menampakkan batuan tufa & sabana lembut tanpa kontras tajam
  if (elev > WATER_LEVEL_M + 16 && slope > 3400) {
    const cliffFactor = Math.min(0.42, (slope - 3400) / 5200);
    const rockHex = elev > 1450 ? '#74725B' : '#8D896B';
    color.lerp(new THREE.Color(rockHex), cliffFactor);
  }

  return color;
}

function sampleWorldY(wx: number, wz: number): number {
  const { lng, lat } = worldToLngLat(wx, wz);
  return Math.max(-1.53, worldToHeightY(sampleTobaElevationMeters(lng, lat)));
}

function createRiverRibbon(
  pointsLngLat: ReadonlyArray<[number, number]>,
  widthWorld: number,
  mat: THREE.Material,
): THREE.Mesh {
  const controlVecs = pointsLngLat.map(([lng, lat]) => {
    const { x, z } = lngLatToWorld(lng, lat);
    return new THREE.Vector3(x, 0, z);
  });
  const baseCurve2D = new THREE.CatmullRomCurve3(controlVecs);
  const samples = 72;
  const cols = 5; // tepi kiri (kerikil/tanah) -> dangkal kiri -> tengah dalam -> dangkal kanan -> tepi kanan
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const bankCol = new THREE.Color('#776B56');
  const shallowCol = new THREE.Color('#47AAB8');
  const deepCol = new THREE.Color('#1D687B');
  const tmpCol = new THREE.Color();

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = baseCurve2D.getPoint(t);
    const tan = baseCurve2D.getTangent(t);
    const len = Math.hypot(tan.x, tan.z) || 1;
    const px = -tan.z / len;
    const pz = tan.x / len;

    // Kelokan meander halus alami & pelebaran bertahap menuju muara
    const meander = Math.sin(t * Math.PI * 3.2) * widthWorld * 0.24 * Math.sin(t * Math.PI);
    const cx = pt.x + px * meander;
    const cz = pt.z + pz * meander;
    const hw = widthWorld * (0.64 + 0.68 * t);
    const mouthDip = t > 0.86 ? ((t - 0.86) / 0.14) * 0.065 : 0;

    const offsets = [-1.42, -0.78, 0, 0.78, 1.42];
    const centerGroundY = sampleWorldY(cx, cz);
    const leftGroundY = sampleWorldY(cx + px * hw, cz + pz * hw);
    const rightGroundY = sampleWorldY(cx - px * hw, cz - pz * hw);
    const waterBaseY = Math.max(centerGroundY, leftGroundY, rightGroundY) + 0.048 - mouthDip;

    for (let c = 0; c < cols; c++) {
      const ox = cx + px * hw * offsets[c];
      const oz = cz + pz * hw * offsets[c];
      const localTerrainY = sampleWorldY(ox, oz);

      let vy: number;
      if (c === 0 || c === 4) {
        // Tepian batu/pasir sungai menempel ke lereng tanah agar tidak mengambang
        vy = Math.min(waterBaseY - 0.015, localTerrainY + 0.008);
        tmpCol.copy(bankCol);
      } else if (c === 1 || c === 3) {
        vy = waterBaseY;
        tmpCol.copy(shallowCol);
      } else {
        vy = waterBaseY + 0.008;
        tmpCol.copy(deepCol);
      }

      positions.push(ox, vy, oz);
      colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      uvs.push(c / (cols - 1), t * 6.5);
    }

    if (i < samples) {
      for (let c = 0; c < cols - 1; c++) {
        const a = i * cols + c;
        const b = a + 1;
        const d = a + cols;
        const e = d + 1;
        indices.push(a, d, b);
        indices.push(b, d, e);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function seedRand(i: number, salt: number): number {
  const n = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return n - Math.floor(n);
}

/**
 * Membangun mesh diorama geologi Toba lengkap:
 * - Terrain beresolusi tinggi dengan gradien kemiringan lereng, tebing tufa, & terasering lembah
 * - Permukaan air Danau Toba & Samudra Hindia bertingkat kedalaman batimetri + Danau Sidihoni
 * - 4 Aliran sungai alami (Asahan, Aek Silang Bakara, Batang Toru Silindung, Aek Sirahar Barus)
 * - Hutan pinus tusam & gugus batu vulkanik instanced
 * - Dinding sayatan strata geologi Toba di atas bingkai museum
 */
export function buildTobaDioramaGroup(): {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  colliders: TerrainCollider[];
  sampleSurfaceY: (wx: number, wz: number) => number;
  updateEnvironment: (elapsedTime: number, timeOfDay: string, reducedMotion: boolean) => void;
} {
  const group = new THREE.Group();
  const colliders: TerrainCollider[] = [];
  const segX = 320;
  const segZ = 440;
  const w = DIORAMA_BOUNDS.worldWidth;
  const d = DIORAMA_BOUNDS.worldDepth;

  const terrainGeo = new THREE.PlaneGeometry(w, d, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / w + 0.5;
    const nz = 0.5 - z / d;
    const { lng, lat } = worldToLngLat(x, z);

    const elev = sampleTobaElevationMeters(lng, lat);
    const slope = sampleSlopeMagnitude(lng, lat);
    let worldY = worldToHeightY(elev);

    // Skirt halus di tepi lempeng diorama menyatu ke dasar sayatan strata (y = -2.05)
    const edgeFactor = Math.max(Math.abs(nx - 0.5) * 2, Math.abs(nz - 0.5) * 2);
    if (edgeFactor > 0.97) {
      const t = (edgeFactor - 0.97) / 0.03;
      worldY = worldY * (1 - t) + -2.05 * t;
    }

    pos.setY(i, worldY);
    const isSamosir = lng > 98.71 && lng < 98.9 && lat > 2.44 && lat < 2.74;
    const isWestCoast = lng < 99.18 && lat < 2.34;
    const c = elevationAndSlopeToColor(elev, slope, lng, lat, isSamosir, isWestCoast);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  // Penghalusan Laplacian 2 lapis khusus punggungan & puncak bukit agar kontur pegunungan membulat lembut, sambil menjaga teras landmark tetap rata
  const stride = segX + 1;
  const terraceLock = new Float32Array(pos.count);
  for (let iz = 0; iz <= segZ; iz++) {
    for (let ix = 0; ix <= segX; ix++) {
      const idx = iz * stride + ix;
      const { lng, lat } = worldToLngLat(pos.getX(idx), pos.getZ(idx));
      let lock = 0;
      for (const pad of LANDMARK_TERRACES) {
        const dist = Math.hypot(lng - pad.lng, lat - pad.lat);
        if (dist < pad.outerR) {
          lock = Math.max(lock, 1 - smoothstep(pad.innerR, pad.outerR, dist));
        }
      }
      terraceLock[idx] = lock;
    }
  }

  const smoothBuffer = new Float32Array(pos.count);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < pos.count; i++) {
      smoothBuffer[i] = pos.getY(i);
    }
    for (let iz = 2; iz < segZ - 1; iz++) {
      for (let ix = 2; ix < segX - 1; ix++) {
        const idx = iz * stride + ix;
        const curY = smoothBuffer[idx];
        if (curY <= 0.36 || terraceLock[idx] >= 0.99) continue;
        const avg =
          (smoothBuffer[idx - 1] +
            smoothBuffer[idx + 1] +
            smoothBuffer[idx - stride] +
            smoothBuffer[idx + stride] +
            (smoothBuffer[idx - stride - 1] +
              smoothBuffer[idx - stride + 1] +
              smoothBuffer[idx + stride - 1] +
              smoothBuffer[idx + stride + 1]) *
              0.5) /
          6.0;
        const blend = 0.54 * (1 - terraceLock[idx]);
        pos.setY(idx, curY * (1 - blend) + avg * blend);
      }
    }
  }

  const sampleSurfaceY = (wx: number, wz: number): number => {
    const fx = Math.max(0, Math.min(segX - 0.001, (wx / w + 0.5) * segX));
    const fz = Math.max(0, Math.min(segZ - 0.001, (wz / d + 0.5) * segZ));
    const ix = Math.floor(fx);
    const iz = Math.floor(fz);
    const tx = fx - ix;
    const tz = fz - iz;
    const i00 = iz * stride + ix;
    const i10 = i00 + 1;
    const i01 = i00 + stride;
    const i11 = i01 + 1;
    const y0 = pos.getY(i00) * (1 - tx) + pos.getY(i10) * tx;
    const y1 = pos.getY(i01) * (1 - tx) + pos.getY(i11) * tx;
    return y0 * (1 - tz) + y1 * tz;
  };

  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainTex = getTerrainDetailTextures();
  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.03,
    ...(terrainTex.map ? { map: terrainTex.map } : {}),
    ...(terrainTex.bumpMap ? { bumpMap: terrainTex.bumpMap, bumpScale: 0.14 } : {}),
    flatShading: false,
  });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  group.add(terrainMesh);

  // Permukaan Air Kaldera Danau Toba skala 1:1 penuh (terpusat akurat di Cekungan Toba-Samosir-Porsea-Balige-Singkam)
  const lakeCenter = lngLatToWorld(98.835, 2.61);
  const waterGeo = new THREE.PlaneGeometry(54, 50, 230, 230);
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.translate(lakeCenter.x, 0, lakeCenter.z);
  const wPos = waterGeo.attributes.position;
  const wColors = new Float32Array(wPos.count * 3);

  const shallowCol = new THREE.Color('#42A3B3');
  const midCol = new THREE.Color('#257A8C');
  const deepCol = new THREE.Color('#14495E');

  for (let i = 0; i < wPos.count; i++) {
    const wx = wPos.getX(i);
    const wz = wPos.getZ(i);
    const { lng, lat } = worldToLngLat(wx, wz);
    const sdfDeg = sampleLakeSdfDeg(lng, lat);
    // Turunkan titik di luar cekungan danau agar riak air tidak pernah bocor keluar garis pantai
    if (sdfDeg > 0.015) {
      wPos.setY(i, -2.35);
    } else {
      wPos.setY(i, 0);
    }

    const bedElev = sampleTobaElevationMeters(lng, lat);
    const depthM = Math.max(0, WATER_LEVEL_M - bedElev);
    const wc =
      depthM < 25
        ? shallowCol.clone().lerp(midCol, depthM / 25)
        : midCol.clone().lerp(deepCol, Math.min(1, (depthM - 25) / 140));
    wColors[i * 3] = wc.r;
    wColors[i * 3 + 1] = wc.g;
    wColors[i * 3 + 2] = wc.b;
  }
  waterGeo.setAttribute('color', new THREE.BufferAttribute(wColors, 3));
  waterGeo.computeVertexNormals();

  const waterNormal = getWaterNormalMap();
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    vertexColors: true,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
    ...(waterNormal ? { normalMap: waterNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
    transparent: true,
    opacity: 0.97,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.y = 0;
  waterMesh.receiveShadow = true;
  group.add(waterMesh);

  // Danau Sidihoni di atas dataran tinggi Samosir (~1.300 m)
  const sidihoniPos = lngLatToWorld(98.79, 2.59);
  const sidihoniGeo = new THREE.CircleGeometry(0.56, 28);
  sidihoniGeo.rotateX(-Math.PI / 2);
  const sidihoniMesh = new THREE.Mesh(
    sidihoniGeo,
    new THREE.MeshPhysicalMaterial({
      color: '#3CA4B2',
      roughness: 0.15,
      clearcoat: 0.5,
      ...(waterNormal ? { normalMap: waterNormal, normalScale: new THREE.Vector2(0.2, 0.2) } : {}),
      transparent: true,
      opacity: 0.94,
    }),
  );
  const sidihoniY = worldToHeightY(sampleTobaElevationMeters(98.79, 2.59)) + 0.08;
  sidihoniMesh.position.set(sidihoniPos.x, sidihoniY, sidihoniPos.z);
  group.add(sidihoniMesh);

  // Samudra Hindia (Barus–Sibolga–Mursala–Natal) & Selat Malaka (sudut timur laut Deli/Asahan) tepat mengikuti DEM nyata
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    vertexColors: true,
    roughness: 0.18,
    clearcoat: 0.55,
    ...(waterNormal ? { normalMap: waterNormal, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
    transparent: true,
    opacity: 0.93,
  });
  const createMaskedOceanPlane = (minLng: number, maxLng: number, minLat: number, maxLat: number, segU: number, segV: number) => {
    const pMin = lngLatToWorld(minLng, maxLat);
    const pMax = lngLatToWorld(maxLng, minLat);
    const pw = Math.abs(pMax.x - pMin.x);
    const pd = Math.abs(pMax.z - pMin.z);
    const cx = (pMin.x + pMax.x) * 0.5;
    const cz = (pMin.z + pMax.z) * 0.5;
    const geo = new THREE.PlaneGeometry(pw, pd, segU, segV);
    geo.rotateX(-Math.PI / 2);
    geo.translate(cx, 0, cz);
    const oPos = geo.attributes.position;
    const oCols = new Float32Array(oPos.count * 3);
    for (let i = 0; i < oPos.count; i++) {
      const wx = oPos.getX(i);
      const wz = oPos.getZ(i);
      const { lng, lat } = worldToLngLat(wx, wz);
      const rawDem = sampleDemMeters(lng, lat);
      const edgeFactor = Math.max(Math.abs((wx / w) * 2), Math.abs((wz / d) * 2));
      if (!isCoastalOcean(lng, lat, rawDem)) {
        oPos.setY(i, -0.85);
      } else if (edgeFactor > 0.97) {
        const k = Math.min(1, (edgeFactor - 0.97) / 0.03);
        oPos.setY(i, -0.5 * k);
      }
      const oc = deepCol.clone().lerp(shallowCol, rawDem > 0 ? 0.85 : 0.42);
      oCols[i * 3] = oc.r;
      oCols[i * 3 + 1] = oc.g;
      oCols[i * 3 + 2] = oc.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(oCols, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, oceanMat);
    m.position.y = -1.55;
    return m;
  };
  group.add(
    createMaskedOceanPlane(98.205, 99.18, 0.55, 2.28, 120, 170), // Samudra Hindia Barat
    createMaskedOceanPlane(99.18, 99.775, 2.95, 3.295, 56, 36), // Selat Malaka Timur Laut
  );

  // 4 Sungai utama wilayah Toba-Silindung-Barus-Karo-Mandailing dengan tepian alami, gradasi kedalaman, & arus mengalir
  const riverNormal = waterNormal ? waterNormal.clone() : null;
  if (riverNormal) {
    riverNormal.wrapS = THREE.RepeatWrapping;
    riverNormal.wrapT = THREE.RepeatWrapping;
    riverNormal.repeat.set(2, 6);
  }
  const riverMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    vertexColors: true,
    roughness: 0.14,
    metalness: 0.04,
    clearcoat: 0.65,
    clearcoatRoughness: 0.16,
    ...(riverNormal ? { normalMap: riverNormal, normalScale: new THREE.Vector2(0.32, 0.32) } : {}),
  });
  group.add(
    // Sungai Asahan keluar dari teluk tenggara Porsea/Laguboti
    createRiverRibbon(
      [
        [99.105, 2.405],
        [99.135, 2.42],
        [99.17, 2.435],
        [99.205, 2.455],
      ],
      0.16,
      riverMat,
    ),
    // Sungai Aek Silang menuruni Lembah Bakara di sisi barat air terjun lalu bermuara ke teluk danau
    createRiverRibbon(
      [
        [98.75, 2.245],
        [98.768, 2.285],
        [98.784, 2.322],
        [98.806, 2.348],
        [98.852, 2.384],
      ],
      0.12,
      riverMat,
    ),
    // Sungai Batang Toru / Aek Sigeaon membelah Lembah Silindung di samping timur kompleks Tarutung
    createRiverRibbon(
      [
        [98.94, 2.13],
        [98.975, 2.075],
        [98.998, 2.032],
        [99.018, 1.992],
        [99.05, 1.955],
      ],
      0.16,
      riverMat,
    ),
    // Sungai Aek Sirahar mengalir di sisi utara pelabuhan Barus menuju muara (tanpa memotong gudang)
    createRiverRibbon(
      [
        [98.495, 2.12],
        [98.46, 2.075],
        [98.425, 2.045],
        [98.392, 2.032],
      ],
      0.11,
      riverMat,
    ),
    // Sungai Lau Biang mengalir dari dataran tinggi Karo menuju barat daya
    createRiverRibbon(
      [
        [98.508, 3.165],
        [98.47, 3.12],
        [98.43, 3.07],
        [98.395, 3.035],
      ],
      0.16,
      riverMat,
    ),
    // Sungai Batang Gadis menuruni Lembah Mandailing melewati Panyabungan ke pantai barat
    createRiverRibbon(
      [
        [99.63, 0.72],
        [99.585, 0.81],
        [99.535, 0.91],
        [99.47, 1.015],
        [99.41, 1.115],
      ],
      0.18,
      riverMat,
    ),
  );

  // Hutan Pinus Sumatera (Tusam) bertingkat halus Instanced di seluruh 6 Puak + pencatatan collider fisik (tanpa jaringan jalan penghubung antarsitus)
  const maxTrees = 560;
  const trunkGeo = new THREE.CylinderGeometry(0.028, 0.048, 0.28, 10);
  const lowerCrownGeo = new THREE.ConeGeometry(0.21, 0.36, 14);
  const upperCrownGeo = new THREE.ConeGeometry(0.145, 0.32, 14);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#4B3224', roughness: 0.9 });
  const crownMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.85 });

  const trunkInstances = new THREE.InstancedMesh(trunkGeo, trunkMat, maxTrees);
  const lowerCrownInstances = new THREE.InstancedMesh(lowerCrownGeo, crownMat, maxTrees);
  const upperCrownInstances = new THREE.InstancedMesh(upperCrownGeo, crownMat, maxTrees);
  trunkInstances.castShadow = true;
  lowerCrownInstances.castShadow = true;
  lowerCrownInstances.receiveShadow = true;
  upperCrownInstances.castShadow = true;
  upperCrownInstances.receiveShadow = true;

  const treePalette = [new THREE.Color('#2E4F2F'), new THREE.Color('#395F36'), new THREE.Color('#476D3C')];
  const dummy = new THREE.Object3D();
  let placedTrees = 0;
  const halfPlaceW = w * 0.455;
  const halfPlaceD = d * 0.455;
  for (let i = 0; i < 2400 && placedTrees < maxTrees; i++) {
    const px = (seedRand(i, 1) * 2 - 1) * halfPlaceW;
    const pz = (seedRand(i, 2) * 2 - 1) * halfPlaceD;
    const { lng, lat } = worldToLngLat(px, pz);
    const elev = sampleTobaElevationMeters(lng, lat);
    const lakeSdf = sampleLakeSdfDeg(lng, lat);
    // Hanya di daratan hijau (di luar danau, di luar laut pesisir, & di bawah puncak gunung api)
    if (lakeSdf <= 0.008 || elev < 65 || (elev > WATER_LEVEL_M - 30 && elev < WATER_LEVEL_M + 26) || elev > 1920) continue;

    // Hindari jarak dekat bangunan landmark
    const posW = { x: px, z: pz };
    let blocked = false;
    for (const [lLng, lLat] of LANDMARK_COORDS) {
      const lp = lngLatToWorld(lLng, lLat);
      if (Math.hypot(posW.x - lp.x, posW.z - lp.z) < 2.2) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    const scale = 0.74 + seedRand(i, 3) * 0.64;
    const baseY = worldToHeightY(elev);

    dummy.position.set(posW.x, baseY + 0.12 * scale, posW.z);
    dummy.rotation.set(0, seedRand(i, 4) * Math.PI * 2, 0);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    trunkInstances.setMatrixAt(placedTrees, dummy.matrix);

    dummy.position.set(posW.x, baseY + 0.34 * scale, posW.z);
    dummy.updateMatrix();
    lowerCrownInstances.setMatrixAt(placedTrees, dummy.matrix);

    dummy.position.set(posW.x, baseY + 0.52 * scale, posW.z);
    dummy.updateMatrix();
    upperCrownInstances.setMatrixAt(placedTrees, dummy.matrix);

    const tint = treePalette[Math.floor(seedRand(i, 5) * treePalette.length)];
    lowerCrownInstances.setColorAt(placedTrees, tint);
    upperCrownInstances.setColorAt(placedTrees, tint.clone().offsetHSL(0, 0.02, 0.04));
    colliders.push({ x: posW.x, z: posW.z, radius: 0.17 * scale });
    placedTrees++;
  }
  trunkInstances.count = placedTrees;
  lowerCrownInstances.count = placedTrees;
  upperCrownInstances.count = placedTrees;
  trunkInstances.instanceMatrix.needsUpdate = true;
  lowerCrownInstances.instanceMatrix.needsUpdate = true;
  upperCrownInstances.instanceMatrix.needsUpdate = true;
  if (lowerCrownInstances.instanceColor) lowerCrownInstances.instanceColor.needsUpdate = true;
  if (upperCrownInstances.instanceColor) upperCrownInstances.instanceColor.needsUpdate = true;
  group.add(trunkInstances, lowerCrownInstances, upperCrownInstances);

  // Gugus Batu Vulkanik Halus Instanced + pencatatan collider fisik batu
  const maxRocks = 90;
  const rockGeo = new THREE.IcosahedronGeometry(0.16, 1);
  const stoneTex = getStoneTextures();
  const rockMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    ...(stoneTex.map ? { map: stoneTex.map } : {}),
    ...(stoneTex.bumpMap ? { bumpMap: stoneTex.bumpMap, bumpScale: 0.04 } : {}),
    roughness: 0.92,
  });
  const rockInstances = new THREE.InstancedMesh(rockGeo, rockMat, maxRocks);
  rockInstances.castShadow = true;
  rockInstances.receiveShadow = true;

  const rockPalette = [new THREE.Color('#7B7368'), new THREE.Color('#8E8578'), new THREE.Color('#6C655B')];
  let placedRocks = 0;
  for (let i = 0; i < 950 && placedRocks < maxRocks; i++) {
    const px = (seedRand(i, 11) * 2 - 1) * halfPlaceW;
    const pz = (seedRand(i, 12) * 2 - 1) * halfPlaceD;
    const { lng, lat } = worldToLngLat(px, pz);
    const elev = sampleTobaElevationMeters(lng, lat);
    const slope = sampleSlopeMagnitude(lng, lat);
    if (sampleLakeSdfDeg(lng, lat) <= 0.008 || elev < WATER_LEVEL_M + 15 || (slope < 2200 && elev < 1460)) continue;

    const posW = { x: px, z: pz };
    let nearLandmark = false;
    for (const [lLng, lLat] of LANDMARK_COORDS) {
      const lp = lngLatToWorld(lLng, lLat);
      if (Math.hypot(posW.x - lp.x, posW.z - lp.z) < 2.0) {
        nearLandmark = true;
        break;
      }
    }
    if (nearLandmark) continue;

    const s = 0.65 + seedRand(i, 13) * 0.85;
    dummy.position.set(posW.x, worldToHeightY(elev) + 0.04, posW.z);
    dummy.rotation.set(seedRand(i, 14) * 0.5, seedRand(i, 15) * Math.PI * 2, seedRand(i, 16) * 0.5);
    dummy.scale.set(s * 1.2, s * 0.72, s);
    dummy.updateMatrix();
    rockInstances.setMatrixAt(placedRocks, dummy.matrix);
    rockInstances.setColorAt(placedRocks, rockPalette[Math.floor(seedRand(i, 17) * rockPalette.length)]);
    colliders.push({ x: posW.x, z: posW.z, radius: 0.2 * s });
    placedRocks++;
  }
  rockInstances.count = placedRocks;
  rockInstances.instanceMatrix.needsUpdate = true;
  if (rockInstances.instanceColor) rockInstances.instanceColor.needsUpdate = true;
  group.add(rockInstances);

  // Dinding Sayatan Strata Geologi Toba (lapisan tanah -> tufa krem -> ignimbrit -> basal) di sekeliling diorama 60x72
  const strataTex = getStrataWallTexture();
  const strataGeo = new THREE.BoxGeometry(w + 0.04, 1.35, d + 0.04);
  const strataMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    ...(strataTex ? { map: strataTex } : {}),
    roughness: 0.9,
  });
  const strataMesh = new THREE.Mesh(strataGeo, strataMat);
  strataMesh.position.y = -2.68;
  strataMesh.receiveShadow = true;
  group.add(strataMesh);

  // Lempeng Alas Kayu Museum & Aksen Tenun Ulos di bawah sayatan strata geologi
  const woodTex = getWoodTextures();
  const plinthGeo = new THREE.BoxGeometry(w + 0.55, 0.9, d + 0.55);
  const plinthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#35261D'),
    ...(woodTex.map ? { map: woodTex.map } : {}),
    ...(woodTex.bumpMap ? { bumpMap: woodTex.bumpMap, bumpScale: 0.04 } : {}),
    roughness: 0.85,
    metalness: 0.06,
  });
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.y = -3.72;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);

  const trimGeo = new THREE.BoxGeometry(w + 0.68, 0.2, d + 0.68);
  const trimMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#9E2A22'),
    roughness: 0.6,
  });
  const trimMesh = new THREE.Mesh(trimGeo, trimMat);
  trimMesh.position.y = -4.22;
  group.add(trimMesh);

  // =========================================================================
  // AWAN KALDERA, KABUT PAGI DANAU, AIR TERJUN SIPISO-PISO & KAWAH KARO
  // =========================================================================
  const envFxGroup = new THREE.Group();
  envFxGroup.name = 'toba-atmosphere-landmarks';
  group.add(envFxGroup);

  // 1. Awan melayang lembut di ketinggian jelajah pesawat (y = 10.2..13.5)
  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#FFFDF8',
    roughness: 0.95,
    metalness: 0,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const cloudPuffGeo = new THREE.SphereGeometry(1, 10, 8);
  const clouds: Array<{ mesh: THREE.Group; baseX: number; baseZ: number; speed: number }> = [];
  for (let i = 0; i < 14; i++) {
    const cg = new THREE.Group();
    const puffCount = 3 + (i % 2);
    for (let p = 0; p < puffCount; p++) {
      const puff = new THREE.Mesh(cloudPuffGeo, cloudMat);
      const rx = (p - (puffCount - 1) * 0.5) * 1.45;
      const sy = 0.55 + (p === 1 ? 0.28 : 0);
      puff.scale.set(1.5 + (p % 2) * 0.45, sy, 1.15);
      puff.position.set(rx, p === 1 ? 0.25 : 0, ((p * 7) % 3 - 1) * 0.35);
      cg.add(puff);
    }
    const cx = (seedRand(i, 31) * 2 - 1) * (w * 0.42);
    const cz = (seedRand(i, 32) * 2 - 1) * (d * 0.44);
    const cy = 10.4 + seedRand(i, 33) * 3.1;
    cg.position.set(cx, cy, cz);
    envFxGroup.add(cg);
    clouds.push({ mesh: cg, baseX: cx, baseZ: cz, speed: 0.22 + seedRand(i, 34) * 0.24 });
  }

  // 2. Air Terjun Sipiso-piso (ujung utara Danau Toba dekat Tongging)
  const sipisoPos = lngLatToWorld(98.52, 2.915);
  const sipisoTopY = sampleSurfaceY(sipisoPos.x, sipisoPos.z);
  const waterfallStreamMat = new THREE.MeshBasicMaterial({
    color: '#E6FAFF',
    transparent: true,
    opacity: 0.85,
  });
  const waterfallHeight = Math.max(1.2, sipisoTopY - 0.02);
  const waterfallStream = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.17, waterfallHeight, 10),
    waterfallStreamMat,
  );
  waterfallStream.position.set(sipisoPos.x + 0.16, 0.02 + waterfallHeight * 0.5, sipisoPos.z + 0.22);
  waterfallStream.rotation.x = 0.16;
  envFxGroup.add(waterfallStream);

  const waterfallSprayMat = new THREE.MeshBasicMaterial({
    color: '#F2FCFF',
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  const waterfallSpray = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 8), waterfallSprayMat);
  waterfallSpray.scale.set(1.4, 0.55, 1.4);
  waterfallSpray.position.set(sipisoPos.x + 0.16, 0.14, sipisoPos.z + 0.34);
  envFxGroup.add(waterfallSpray);

  // 4. Uap kawah Gunung Sinabung & Gunung Sibayak di dataran tinggi Karo
  const craterSteamPuffs: Array<{ mesh: THREE.Mesh; baseX: number; baseY: number; baseZ: number; phase: number }> = [];
  const steamGeo = new THREE.SphereGeometry(0.24, 10, 8);
  const steamMat = new THREE.MeshBasicMaterial({
    color: '#F7F5F0',
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  for (const [kLng, kLat] of [
    [98.392, 3.17],
    [98.504, 3.24],
  ] as const) {
    const kp = lngLatToWorld(kLng, kLat);
    const ky = sampleSurfaceY(kp.x, kp.z);
    for (let s = 0; s < 3; s++) {
      const sm = new THREE.Mesh(steamGeo, steamMat);
      sm.position.set(kp.x, ky + 0.18 + s * 0.35, kp.z);
      envFxGroup.add(sm);
      craterSteamPuffs.push({ mesh: sm, baseX: kp.x, baseY: ky + 0.15, baseZ: kp.z, phase: s * 0.33 });
    }
  }

  const updateEnvironment = (elapsedTime: number, timeOfDay: string, reducedMotion: boolean) => {
    const halfSpanX = w * 0.46;
    for (const c of clouds) {
      if (!reducedMotion) {
        const span = halfSpanX * 2;
        const shifted = ((((c.baseX + elapsedTime * c.speed + halfSpanX) % span) + span) % span) - halfSpanX;
        c.mesh.position.x = shifted;
      }
    }
    cloudMat.color.set(
      timeOfDay === 'senja' ? '#FFD7B8' : timeOfDay === 'malam' ? '#3B4D6E' : timeOfDay === 'pagi' ? '#FFF1E2' : '#FFFDF8',
    );
    cloudMat.opacity = timeOfDay === 'malam' ? 0.35 : 0.72;

    if (!reducedMotion) {
      if (riverNormal) {
        riverNormal.offset.y = -((elapsedTime * 0.16) % 1);
      }
      const pulse = 1 + Math.sin(elapsedTime * 5.2) * 0.14;
      waterfallSpray.scale.set(1.4 * pulse, 0.55 * pulse, 1.4 * pulse);
      waterfallStreamMat.opacity = 0.78 + Math.sin(elapsedTime * 7.5) * 0.08;

      for (const st of craterSteamPuffs) {
        const p = (elapsedTime * 0.22 + st.phase) % 1;
        st.mesh.position.set(st.baseX + Math.sin(p * 4) * 0.18, st.baseY + p * 1.45, st.baseZ + p * 0.25);
        st.mesh.scale.setScalar(0.65 + p * 1.55);
      }
    }
  };

  return { group, waterMesh, colliders, sampleSurfaceY, updateEnvironment };
}
