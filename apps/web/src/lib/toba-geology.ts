import * as THREE from 'three';
import {
  getStoneTextures,
  getStrataWallTexture,
  getTerrainDetailTextures,
  getWaterNormalMap,
  getWoodTextures,
} from './toba-textures';

// Batas geografis wilayah geologi Cekungan Danau Toba -> Lembah Silindung & Pesisir Barus
export const TOBA_BOUNDS = {
  minLng: 98.36,
  maxLng: 99.22,
  minLat: 1.94,
  maxLat: 2.86,
  centerLng: 98.82,
  centerLat: 2.46,
  worldWidth: 48,
  worldDepth: 56,
};

export const WATER_LEVEL_M = 905;
const ELEV_SCALE = 0.0058;

// Lokasi landmark utama agar hutan, batu alam, & satwa tidak menabrak bangunan
export const LANDMARK_COORDS: ReadonlyArray<[number, number]> = [
  [98.92, 2.545], // danau-toba (perairan terbuka timur Danau Toba)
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
];

/**
 * Mengonversi koordinat WGS84 (lng, lat) menjadi posisi dunia 3D Three.js [x, z].
 * Utara mengarah ke -Z, Timur mengarah ke +X agar orientasi kompas akurat secara geografis.
 */
export function lngLatToWorld(lng: number, lat: number): { x: number; z: number } {
  const nx = (lng - TOBA_BOUNDS.minLng) / (TOBA_BOUNDS.maxLng - TOBA_BOUNDS.minLng);
  const nz = (lat - TOBA_BOUNDS.minLat) / (TOBA_BOUNDS.maxLat - TOBA_BOUNDS.minLat);
  const clampedX = Math.max(0.03, Math.min(0.97, nx));
  const clampedZ = Math.max(0.03, Math.min(0.97, nz));
  return {
    x: (clampedX - 0.5) * TOBA_BOUNDS.worldWidth,
    z: (0.5 - clampedZ) * TOBA_BOUNDS.worldDepth,
  };
}

export function worldToHeightY(elevMeters: number): number {
  return (elevMeters - WATER_LEVEL_M) * ELEV_SCALE;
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

function fbm(lng: number, lat: number): number {
  const s1 = Math.sin(lng * 28.0 + lat * 19.0) * Math.cos(lat * 31.0 - lng * 14.0);
  const s2 = Math.sin(lng * 57.0 - lat * 43.0) * 0.5;
  const s3 = Math.cos(lng * 104.0 + lat * 89.0) * 0.25;
  const s4 = Math.sin(lng * 188.0 - lat * 165.0) * 0.125;
  return (s1 + s2 + s3 + s4) / 1.875;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Teras datar alami di bawah masing-masing landmark agar bangunan menapak rata 100%
// (nol tepi mengambang dan nol lereng menembus halaman)
const LANDMARK_TERRACES: ReadonlyArray<{
  lng: number;
  lat: number;
  targetElev: number;
  innerR: number;
  outerR: number;
}> = [
  { lng: 98.79, lat: 2.6074, targetElev: 1145, innerR: 0.024, outerR: 0.042 }, // pulau-samosir
  { lng: 98.65, lat: 2.6, targetElev: 1935, innerR: 0.017, outerR: 0.038 }, // pusuk-buhit (puncak rata altar)
  { lng: 98.6959, lat: 2.6074, targetElev: 878, innerR: 0.012, outerR: 0.022 }, // pangururan (saluran air kanal Tano Ponggol)
  { lng: 98.732, lat: 2.6074, targetElev: 985, innerR: 0.014, outerR: 0.023 }, // tepian kota Pangururan (teras rata balai & alun-alun)
  { lng: 98.862, lat: 2.62, targetElev: 924, innerR: 0.026, outerR: 0.045 }, // tomok (teras penuh agar enclosure tidak terpotong lereng)
  { lng: 98.831, lat: 2.6795, targetElev: 932, innerR: 0.025, outerR: 0.043 }, // ambarita
  { lng: 98.8192, lat: 2.3211, targetElev: 965, innerR: 0.025, outerR: 0.043 }, // bakara
  { lng: 99.0653, lat: 2.3356, targetElev: 934, innerR: 0.017, outerR: 0.036 }, // balige
  { lng: 99.1267, lat: 2.3543, targetElev: 1005, innerR: 0.016, outerR: 0.032 }, // laguboti
  { lng: 98.9239, lat: 2.3553, targetElev: 922, innerR: 0.022, outerR: 0.038 }, // muara
  { lng: 98.9688, lat: 2.0167, targetElev: 995, innerR: 0.025, outerR: 0.042 }, // tarutung (teras rata Salib Kasih, gereja & kolam air soda)
  { lng: 98.3994, lat: 2.0124, targetElev: 668, innerR: 0.015, outerR: 0.03 }, // barus
];

function calderaDistanceFactor(lng: number, lat: number): number {
  const calderaAngle = -0.62;
  return (
    Math.pow(((lng - 98.83) * Math.cos(calderaAngle) + (lat - 2.57) * Math.sin(calderaAngle)) / 0.34, 2) +
    Math.pow((-(lng - 98.83) * Math.sin(calderaAngle) + (lat - 2.57) * Math.cos(calderaAngle)) / 0.17, 2)
  );
}

/**
 * Menghitung profil elevasi geologis nyata wilayah Toba (mdpl):
 * - Cekungan kaldera supervulkanik (~905 m permukaan danau, dasar < 720 m)
 * - Kubah kebangkitan (resurgent dome) Pulau Samosir miring ke timur + Danau Sidihoni
 * - Terusan Tano Ponggol pemisah sempit di Pangururan
 * - Kerucut vulkanik Pusuk Buhit (1.972 m) di bibir barat
 * - Lembah Bakara, Dataran Tinggi Balige-Laguboti, Teluk Muara, Lembah Silindung (Tarutung), dan pesisir Barus
 */
export function sampleTobaElevationMeters(lng: number, lat: number): number {
  // Dataran dasar Toba Plateau (~1.140 m) dengan relief erosi halus
  let elev = 1140 + 210 * fbm(lng, lat) * 0.36;

  // Dinding kaldera mengelilingi cekungan Toba (Bukit Barisan rim 1.380–1.650 m)
  const calderaAngle = -0.62;
  const calderaDist = calderaDistanceFactor(lng, lat);

  // Tanggul dinding kaldera curam di tepi cekungan
  const rimRing = Math.exp(-Math.pow(calderaDist - 1.25, 2) / 0.22);
  elev += 340 * rimRing;

  // Penurunan dasar kaldera supervulkanik (Danau Toba)
  const mainBasin = gaussian2D(lng, lat, 98.83, 2.58, 0.24, 0.13, calderaAngle);
  const northBasin = gaussian2D(lng, lat, 98.67, 2.75, 0.14, 0.085, -0.45);
  const southBasin = gaussian2D(lng, lat, 98.99, 2.43, 0.15, 0.085, -0.5);
  const lakeDepression = Math.min(1.0, mainBasin * 1.15 + northBasin * 0.9 + southBasin * 0.95);
  elev -= 520 * Math.pow(lakeDepression, 0.72);

  // Kubah Pulau Samosir (resurgent caldera island di tengah danau, lebih tinggi di barat)
  const samosirMask = gaussian2D(lng, lat, 98.795, 2.59, 0.095, 0.135, -0.55);
  if (samosirMask > 0.18) {
    const westTilt = Math.max(0, Math.min(1, (98.88 - lng) / 0.17));
    const samosirHeight = (440 + 260 * westTilt) * Math.pow((samosirMask - 0.16) / 0.84, 0.78);
    elev += samosirHeight;
    // Depresi lokal Danau Sidihoni di tengah dataran tinggi Samosir (~1.300 m)
    const sidihoni = gaussian2D(lng, lat, 98.79, 2.59, 0.018, 0.018);
    elev -= 115 * sidihoni;
  }

  // Terusan Tano Ponggol di Pangururan memisahkan Samosir dengan lereng Pusuk Buhit hingga menyambung ke teluk selatan
  const tanoPonggol = gaussian2D(lng, lat, 98.698, 2.585, 0.025, 0.098, 0.1);
  elev -= 600 * Math.pow(tanoPonggol, 0.72);

  // Gunung Pusuk Buhit (1.972 m mdpl) tepat di sebelah barat Pangururan
  const pusukBuhit = gaussian2D(lng, lat, 98.65, 2.6, 0.048, 0.048);
  elev += 920 * Math.pow(pusukBuhit, 0.85);

  // Lembah Bakara (Baktiraja) membelah dinding kaldera barat daya
  const bakaraCanyon = gaussian2D(lng, lat, 98.82, 2.32, 0.042, 0.055, 0.35);
  elev -= 240 * bakaraCanyon;

  // Teluk Muara & Dataran amfiteater terbuka Balige - Laguboti
  const muaraPromontory = gaussian2D(lng, lat, 98.924, 2.355, 0.035, 0.028);
  elev += 130 * muaraPromontory;
  const baligeFlat = gaussian2D(lng, lat, 99.065, 2.318, 0.088, 0.072);
  elev -= 155 * baligeFlat;

  // Lembah Silindung (Tarutung) di selatan + pematang pengapitnya
  const silindungValley = gaussian2D(lng, lat, 98.969, 2.017, 0.09, 0.075, -0.2);
  elev -= 220 * silindungValley;
  elev += 180 * gaussian2D(lng, lat, 98.81, 2.04, 0.07, 0.11);
  elev += 190 * gaussian2D(lng, lat, 99.12, 2.02, 0.07, 0.11);

  // Pesisir Barat Barus menurun menuju Samudra Hindia (pantai daratan Barus ~670 m, laut turun ke 570 m)
  const westCoastDrop = Math.max(0, (98.58 - lng) / 0.22);
  if (westCoastDrop > 0 && lat < 2.35) {
    elev -= 520 * Math.pow(westCoastDrop, 1.15);
  }
  const oceanShelf = Math.max(0, (98.392 - lng) / 0.045);
  if (oceanShelf > 0 && lat < 2.28) {
    elev -= 210 * Math.min(1, oceanShelf);
  }

  // Alur palung sungai dangkal agar sungai Asahan, Silang, Batang Toru, & Sirahar mengalir tepat di lekuk lembah
  const sigeaonBed = gaussian2D(lng, lat, 98.96, 2.04, 0.015, 0.095, -0.55);
  elev -= 42 * sigeaonBed;
  const bakaraBed = gaussian2D(lng, lat, 98.795, 2.285, 0.012, 0.048, -0.55);
  elev -= 40 * bakaraBed;
  const asahanBed = gaussian2D(lng, lat, 99.16, 2.435, 0.06, 0.014, 0.35);
  elev -= 48 * asahanBed;

  // Meratakan teras halus di titik landmark agar seluruh pondasi bangunan menapak presisi di tanah
  for (const pad of LANDMARK_TERRACES) {
    const dist = Math.hypot(lng - pad.lng, lat - pad.lat);
    if (dist < pad.outerR) {
      const w = 1 - smoothstep(pad.innerR, pad.outerR, dist);
      elev = elev * (1 - w) + pad.targetElev * w;
    }
  }

  return Math.max(570, Math.min(1975, elev));
}

const COLOR_STOPS: Array<{ elev: number; hex: string }> = [
  { elev: 820, hex: '#496E70' },
  { elev: 901, hex: '#9E9B7D' },
  { elev: 908, hex: '#CFC5A3' }, // Pasir pantai & batu tufa Toba pucat di garis air
  { elev: 938, hex: '#7F9954' }, // Sawah / Hauma lembah tepi danau
  { elev: 1080, hex: '#638348' }, // Sabana & ladang dataran tinggi Toba
  { elev: 1320, hex: '#48653A' }, // Hutan pinus Sumatera & lereng kaldera
  { elev: 1580, hex: '#5D5643' }, // Punggung batu vulkanik
  { elev: 1850, hex: '#887A6A' }, // Lereng atas Pusuk Buhit
  { elev: 1975, hex: '#ABA08A' }, // Kawah & belerang puncak Pusuk Buhit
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
  if (isWestCoast && elev < 780) {
    // Pantai berpasir emas Barus -> dataran hijau lembah Fansur
    const t = Math.max(0, Math.min(1, (elev - 615) / 165));
    const coastCol = new THREE.Color('#D4C396').lerp(new THREE.Color('#6F894F'), t);
    if (slope > 2200) {
      coastCol.lerp(new THREE.Color('#7C6D59'), 0.35);
    }
    return coastCol;
  }

  const color = new THREE.Color(COLOR_STOPS[0].hex);
  if (elev > COLOR_STOPS[0].elev) {
    let matched = false;
    for (let i = 1; i < COLOR_STOPS.length; i++) {
      const prev = COLOR_STOPS[i - 1];
      const curr = COLOR_STOPS[i];
      if (elev <= curr.elev) {
        const t = (elev - prev.elev) / (curr.elev - prev.elev);
        color.set(prev.hex).lerp(new THREE.Color(curr.hex), t);
        matched = true;
        break;
      }
    }
    if (!matched) color.set(COLOR_STOPS[COLOR_STOPS.length - 1].hex);
  }

  // Variasi pola terasering sawah (hauma) di lembah subur Balige-Laguboti, Bakara, Silindung, & tepi Samosir
  const inFertileValley =
    (lng > 98.9 && lng < 99.16 && lat > 2.28 && lat < 2.4 && elev > 908 && elev < 1040) || // Balige-Laguboti-Muara
    (lng > 98.89 && lng < 99.05 && lat > 1.97 && lat < 2.1 && elev < 1060) || // Silindung Tarutung
    (lng > 98.78 && lng < 98.85 && lat > 2.29 && lat < 2.36 && elev > 908 && elev < 1030) || // Bakara
    (isSamosir && elev > 908 && elev < 1040);
  if (inFertileValley) {
    const paddyBand = Math.sin((lng * 140 + lat * 90) * Math.PI) * 0.5 + 0.5;
    color.lerp(new THREE.Color('#8BA658'), paddyBand * 0.28);
  }

  // Tebing curam kaldera menampakkan batuan tufa & basal vulkanik hangat
  if (elev > WATER_LEVEL_M + 8 && slope > 2400) {
    const cliffFactor = Math.min(0.68, (slope - 2400) / 3800);
    const rockHex = elev > 1350 ? '#6A5B4B' : '#96866A';
    color.lerp(new THREE.Color(rockHex), cliffFactor);
  }

  // Jalur jalan lingkar pantai Samosir & rute pesisir selatan Toba yang lembut
  const distSamosirTrail = Math.abs(gaussian2D(lng, lat, 98.795, 2.59, 0.095, 0.135, -0.55) - 0.34);
  if (isSamosir && distSamosirTrail < 0.016 && elev > WATER_LEVEL_M + 6) {
    color.lerp(new THREE.Color('#BBA983'), 0.38);
  }

  return color;
}

function sampleWorldY(wx: number, wz: number): number {
  const nx = wx / TOBA_BOUNDS.worldWidth + 0.5;
  const nz = 0.5 - wz / TOBA_BOUNDS.worldDepth;
  const lng = TOBA_BOUNDS.minLng + nx * (TOBA_BOUNDS.maxLng - TOBA_BOUNDS.minLng);
  const lat = TOBA_BOUNDS.minLat + nz * (TOBA_BOUNDS.maxLat - TOBA_BOUNDS.minLat);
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
  const samples = 48;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const pt = baseCurve2D.getPoint(t);
    const tan = baseCurve2D.getTangent(t);
    const len = Math.hypot(tan.x, tan.z) || 1;
    const px = -tan.z / len;
    const pz = tan.x / len;

    // Lebar sungai sedikit menyempit dari hulu ke muara
    const hw = widthWorld * (0.72 + 0.48 * t);
    const lx = pt.x + px * hw;
    const lz = pt.z + pz * hw;
    const rx = pt.x - px * hw;
    const rz = pt.z - pz * hw;

    // Muara hilir sungai melandai masuk ke permukaan air danau/laut
    const mouthDip = t > 0.88 ? ((t - 0.88) / 0.12) * 0.07 : 0;
    const riverY = Math.max(sampleWorldY(pt.x, pt.z), sampleWorldY(lx, lz), sampleWorldY(rx, rz)) + 0.055 - mouthDip;
    positions.push(lx, riverY, lz);
    positions.push(rx, riverY, rz);
    uvs.push(0, t * 4);
    uvs.push(1, t * 4);

    if (i < samples) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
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
} {
  const group = new THREE.Group();
  const segX = 220;
  const segZ = 256;
  const w = TOBA_BOUNDS.worldWidth;
  const d = TOBA_BOUNDS.worldDepth;

  const terrainGeo = new THREE.PlaneGeometry(w, d, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / w + 0.5;
    const nz = 0.5 - z / d;
    const lng = TOBA_BOUNDS.minLng + nx * (TOBA_BOUNDS.maxLng - TOBA_BOUNDS.minLng);
    const lat = TOBA_BOUNDS.minLat + nz * (TOBA_BOUNDS.maxLat - TOBA_BOUNDS.minLat);

    const elev = sampleTobaElevationMeters(lng, lat);
    const slope = sampleSlopeMagnitude(lng, lat);
    let worldY = worldToHeightY(elev);

    // Skirt halus di tepi lempeng diorama menyatu ke dasar sayatan strata (y = -2.05)
    const edgeFactor = Math.max(Math.abs(nx - 0.5) * 2, Math.abs(nz - 0.5) * 2);
    if (edgeFactor > 0.96) {
      const t = (edgeFactor - 0.96) / 0.04;
      worldY = worldY * (1 - t) + -2.05 * t;
    }

    pos.setY(i, worldY);
    const isSamosir = lng > 98.71 && lng < 98.9 && lat > 2.44 && lat < 2.74;
    const isWestCoast = lng < 98.58 && lat < 2.35;
    const c = elevationAndSlopeToColor(elev, slope, lng, lat, isSamosir, isWestCoast);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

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

  // Permukaan Air Kaldera Danau Toba dengan Pewarnaan Kedalaman Batimetri + Riak Normal (resolusi tinggi agar tepi kanal halus)
  const waterGeo = new THREE.PlaneGeometry(36, 38, 160, 160);
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.translate(0.5, 0, -6.2);
  const wPos = waterGeo.attributes.position;
  const wColors = new Float32Array(wPos.count * 3);

  const shallowCol = new THREE.Color('#42A3B3');
  const midCol = new THREE.Color('#257A8C');
  const deepCol = new THREE.Color('#14495E');

  for (let i = 0; i < wPos.count; i++) {
    const wx = wPos.getX(i);
    const wz = wPos.getZ(i);
    const nx = wx / w + 0.5;
    const nz = 0.5 - wz / d;
    const lng = TOBA_BOUNDS.minLng + nx * (TOBA_BOUNDS.maxLng - TOBA_BOUNDS.minLng);
    const lat = TOBA_BOUNDS.minLat + nz * (TOBA_BOUNDS.maxLat - TOBA_BOUNDS.minLat);
    // Seluruh permukaan Danau Toba & Terusan Tano Ponggol rata sempurna pada y=0 (hanya sudut barat daya ke Barus yang diturunkan di bawah tanah)
    const inBarusWestCorner = lng < 98.56 && lat < 2.42;
    if (inBarusWestCorner) {
      wPos.setY(i, -2.25);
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
  const sidihoniGeo = new THREE.CircleGeometry(0.46, 28);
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

  // Samudra Hindia di kaki pesisir barat Barus bergradien pantai dangkal -> laut dalam (tepi rata dengan sayatan blok)
  const oceanGeo = new THREE.PlaneGeometry(3.4, 16.4, 24, 32);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanCenterX = -22.05;
  const oceanCenterZ = 18.8;
  const oPos = oceanGeo.attributes.position;
  const oColors = new Float32Array(oPos.count * 3);
  for (let i = 0; i < oPos.count; i++) {
    const ox = oPos.getX(i); // -1.7 .. +1.7 (ke kanan mendekati pantai)
    const wx = ox + oceanCenterX;
    const wz = oPos.getZ(i) + oceanCenterZ;
    const edgeFactor = Math.max(Math.abs((wx / w) * 2), Math.abs((wz / d) * 2));
    if (edgeFactor > 0.96) {
      const k = Math.min(1, (edgeFactor - 0.96) / 0.04);
      oPos.setY(i, -0.5 * k);
    }
    const shoreT = Math.max(0, Math.min(1, (ox + 1.7) / 3.4));
    const oc = deepCol.clone().lerp(shallowCol, Math.pow(shoreT, 1.5));
    oColors[i * 3] = oc.r;
    oColors[i * 3 + 1] = oc.g;
    oColors[i * 3 + 2] = oc.b;
  }
  oceanGeo.setAttribute('color', new THREE.BufferAttribute(oColors, 3));
  oceanGeo.computeVertexNormals();
  const oceanMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFFFFF'),
    vertexColors: true,
    roughness: 0.18,
    clearcoat: 0.55,
    ...(waterNormal ? { normalMap: waterNormal, normalScale: new THREE.Vector2(0.26, 0.26) } : {}),
    transparent: true,
    opacity: 0.93,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(oceanCenterX, -1.55, oceanCenterZ);
  group.add(oceanMesh);

  // 4 Sungai utama wilayah Toba-Silindung-Barus mengikuti kontur permukaan tanah secara rapat
  const riverMat = new THREE.MeshPhysicalMaterial({
    color: '#3A9CAD',
    roughness: 0.16,
    clearcoat: 0.5,
    ...(waterNormal ? { normalMap: waterNormal, normalScale: new THREE.Vector2(0.22, 0.22) } : {}),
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
  );

  // Hutan Pinus Sumatera (Tusam) bertingkat halus Instanced dengan variasi warna daun alami
  const maxTrees = 240;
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
  for (let i = 0; i < 1100 && placedTrees < maxTrees; i++) {
    const lng = TOBA_BOUNDS.minLng + 0.04 + seedRand(i, 1) * (TOBA_BOUNDS.maxLng - TOBA_BOUNDS.minLng - 0.08);
    const lat = TOBA_BOUNDS.minLat + 0.04 + seedRand(i, 2) * (TOBA_BOUNDS.maxLat - TOBA_BOUNDS.minLat - 0.08);
    const elev = sampleTobaElevationMeters(lng, lat);
    if (elev < WATER_LEVEL_M + 35 || elev > 1680) continue;

    // Hindari jarak dekat bangunan landmark
    const posW = lngLatToWorld(lng, lat);
    let nearLandmark = false;
    for (const [lLng, lLat] of LANDMARK_COORDS) {
      const lp = lngLatToWorld(lLng, lLat);
      if (Math.hypot(posW.x - lp.x, posW.z - lp.z) < 2.15) {
        nearLandmark = true;
        break;
      }
    }
    if (nearLandmark) continue;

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

  // Gugus Batu Vulkanik Halus Instanced di lereng Pusuk Buhit, ngarai Bakara, & punggung Samosir
  const maxRocks = 72;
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
  for (let i = 0; i < 700 && placedRocks < maxRocks; i++) {
    const lng = TOBA_BOUNDS.minLng + 0.05 + seedRand(i, 11) * (TOBA_BOUNDS.maxLng - TOBA_BOUNDS.minLng - 0.1);
    const lat = TOBA_BOUNDS.minLat + 0.05 + seedRand(i, 12) * (TOBA_BOUNDS.maxLat - TOBA_BOUNDS.minLat - 0.1);
    const elev = sampleTobaElevationMeters(lng, lat);
    const slope = sampleSlopeMagnitude(lng, lat);
    if (elev < WATER_LEVEL_M + 15 || (slope < 2200 && elev < 1460)) continue;

    const posW = lngLatToWorld(lng, lat);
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
    placedRocks++;
  }
  rockInstances.count = placedRocks;
  rockInstances.instanceMatrix.needsUpdate = true;
  if (rockInstances.instanceColor) rockInstances.instanceColor.needsUpdate = true;
  group.add(rockInstances);

  // Dinding Sayatan Strata Geologi Toba (lapisan tanah -> tufa krem -> ignimbrit -> basal) di sekeliling diorama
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

  return { group, waterMesh };
}
