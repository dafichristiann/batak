import * as THREE from 'three';
import {
  LANDMARK_COORDS,
  WATER_LEVEL_M,
  isCoastalOcean,
  lngLatToWorld,
  sampleLakeSdfDeg,
  sampleTobaElevationMeters,
  worldToHeightY,
  worldToLngLat,
  type TerrainCollider,
} from './toba-geology';
import type { CharacterViewMode, VehicleKind } from './store';

export interface SurfaceSample {
  y: number;
  elevationMeters: number;
  isWater: boolean;
  isBridgeDeck: boolean;
  waterBody: 'none' | 'toba' | 'sidihoni' | 'barus-ocean';
  normal: THREE.Vector3;
}

export interface ExplorerControlInput {
  forward: number; // -1..+1
  steer: number; // -1..+1 (positive = turn left)
  boost: boolean;
  brake?: boolean;
  lookDeltaYaw: number;
  lookDeltaPitch: number;
  headlightOn?: boolean;
}

export interface ExplorerTelemetry {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speedKmh: number;
  elevationMeters: number;
  vehicle: VehicleKind;
  isBridgeDeck: boolean;
  waterBody: SurfaceSample['waterBody'];
  justTransformed: boolean;
}

export interface TobaCharacterRig {
  group: THREE.Group;
  vfxGroup: THREE.Group;
  update: (
    dt: number,
    elapsedTime: number,
    input: ExplorerControlInput,
    viewMode: CharacterViewMode,
    camera: THREE.PerspectiveCamera,
    reducedMotion: boolean,
  ) => ExplorerTelemetry;
  teleportTo: (x: number, z: number, yaw?: number) => ExplorerTelemetry;
  resetCameraPitch: () => void;
  getTelemetry: () => ExplorerTelemetry;
}

const ELEV_SCALE = 0.0058;
const WORLD_LIMIT_X = 54.0;
const WORLD_LIMIT_Z = 95.5;

// Koordinat acuan air lokal (selaras 1:1 dengan toba-geology.ts & toba-landmarks.ts)
const PANGURURAN_POS = lngLatToWorld(98.6959, 2.6074);
const SIDIHONI_POS = lngLatToWorld(98.79, 2.59);
const BARUS_OCEAN_Y = -1.55;

const LANDMARK_WORLD_CORES: ReadonlyArray<{ x: number; z: number; radius: number }> = LANDMARK_COORDS.map(
  ([lng, lat], idx) => {
    const pos = lngLatToWorld(lng, lat);
    // 0 = danau-toba (perairan terbuka), 3 = pangururan (ditangani koridor jembatan)
    const radius = idx === 0 || idx === 3 ? 0 : idx === 2 ? 0.65 : 0.48;
    return { x: pos.x, z: pos.z, radius };
  },
);

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export { worldToLngLat };

function sampleRawTerrainY(x: number, z: number): { elev: number; y: number; lng: number; lat: number } {
  const { lng, lat } = worldToLngLat(x, z);
  const elev = sampleTobaElevationMeters(lng, lat);
  return { elev, y: worldToHeightY(elev), lng, lat };
}

/**
 * Menyelaraskan permukaan pijakan (daratan, bukit, jembatan Tano Ponggol, Danau Toba,
 * Danau Sidihoni, & Samudra Hindia Barus) persis mengikuti geometri peta 3D.
 */
export function sampleExplorerSurface(
  x: number,
  z: number,
  currentVehicle: VehicleKind,
  currentY: number,
): SurfaceSample {
  const { elev, y: terrainY, lng, lat } = sampleRawTerrainY(x, z);
  const up = new THREE.Vector3(0, 1, 0);

  // 1. Koridor Jembatan Aek Tano Ponggol di Pangururan (lantai atas aspal untuk Motor, kolong untuk Perahu)
  const bx = x - PANGURURAN_POS.x;
  const bz = z - PANGURURAN_POS.z;
  const absBx = Math.abs(bx);
  const absBz = Math.abs(bz);
  const onDeckCorridor = absBx <= 1.52 && absBz <= 0.31;
  const approachingBridge = currentVehicle === 'motor' || currentY > 0.28;

  if (onDeckCorridor && approachingBridge) {
    let bridgeY = 0.608;
    if (absBx > 1.08) {
      const rampT = smoothstep(1.08, 1.52, absBx);
      const endGround = Math.max(terrainY, 0.05);
      bridgeY = 0.608 * (1 - rampT) + endGround * rampT;
    }
    if (bridgeY >= terrainY - 0.02) {
      const slopeStep = 0.1;
      const sampleEnd = (tx: number) => {
        const ax = Math.abs(tx - PANGURURAN_POS.x);
        if (ax <= 1.08) return 0.608;
        const rt = smoothstep(1.08, 1.52, ax);
        const eg = Math.max(sampleRawTerrainY(tx, z).y, 0.05);
        return 0.608 * (1 - rt) + eg * rt;
      };
      const yL = sampleEnd(x - slopeStep);
      const yR = sampleEnd(x + slopeStep);
      const normal = new THREE.Vector3(yL - yR, slopeStep * 2, 0).normalize();
      return {
        y: bridgeY,
        elevationMeters: Math.round(WATER_LEVEL_M + bridgeY / ELEV_SCALE),
        isWater: false,
        isBridgeDeck: true,
        waterBody: 'none',
        normal,
      };
    }
  }

  // 2. Danau Sidihoni di dataran tinggi Samosir
  const sidDist = Math.hypot(x - SIDIHONI_POS.x, z - SIDIHONI_POS.z);
  if (sidDist < 0.54) {
    const sidElev = sampleTobaElevationMeters(98.79, 2.59);
    return {
      y: worldToHeightY(sidElev) + 0.08,
      elevationMeters: Math.round(sidElev),
      isWater: true,
      isBridgeDeck: false,
      waterBody: 'sidihoni',
      normal: up,
    };
  }

  // 3. Perairan Laut Pesisir Nyata (Samudra Hindia Barus–Sibolga–Natal & Selat Malaka Timur Laut)
  const inOcean = isCoastalOcean(lng, lat, elev);
  if (inOcean) {
    return {
      y: BARUS_OCEAN_Y,
      elevationMeters: 0,
      isWater: true,
      isBridgeDeck: false,
      waterBody: 'barus-ocean',
      normal: up,
    };
  }

  // 4. Permukaan Utama 1:1 Danau Toba, Selat Tano Ponggol–Silimapuluh–Nainggolan & Teluk Selatan (SDF <= 0)
  const sdfDeg = sampleLakeSdfDeg(lng, lat);
  if (sdfDeg <= 0 || (terrainY <= 0 && sdfDeg <= 0.015)) {
    return {
      y: 0,
      elevationMeters: WATER_LEVEL_M,
      isWater: true,
      isBridgeDeck: false,
      waterBody: 'toba',
      normal: up,
    };
  }

  // 5. Daratan Toba (lembah, tepian danau, bukit Samosir, Pusuk Buhit, Silindung, Barus)
  const eps = 0.14;
  const hL = sampleRawTerrainY(x - eps, z).y;
  const hR = sampleRawTerrainY(x + eps, z).y;
  const hU = sampleRawTerrainY(x, z - eps).y;
  const hD = sampleRawTerrainY(x, z + eps).y;
  const normal = new THREE.Vector3(hL - hR, eps * 2, hU - hD).normalize();

  return {
    y: terrainY,
    elevationMeters: Math.round(elev),
    isWater: false,
    isBridgeDeck: false,
    waterBody: 'none',
    normal,
  };
}

/**
 * Menjaga karakter tetap di dalam lempeng diorama dan mencegah menembus inti bangunan landmark.
 */
function resolveCollisions(
  x: number,
  z: number,
  vehicle: VehicleKind,
  isBridgeDeck: boolean,
  envColliders: ReadonlyArray<TerrainCollider>,
): { x: number; z: number } {
  let rx = Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, x));
  let rz = Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, z));

  // Di atas dek Jembatan Tano Ponggol: jaga di jalur aspal agar tidak menembus pagar samping jembatan
  const bx = rx - PANGURURAN_POS.x;
  const bz = rz - PANGURURAN_POS.z;
  if (isBridgeDeck && Math.abs(bx) < 1.12) {
    rz = PANGURURAN_POS.z + Math.max(-0.21, Math.min(0.21, bz));
  } else if (vehicle === 'perahu') {
    // Saat berlayar di kanal Pangururan, hindari dua pangkal beton jembatan di bx = +-1.08
    for (const px of [-1.08, 1.08]) {
      const abX = PANGURURAN_POS.x + px;
      const dx = rx - abX;
      const dz = rz - PANGURURAN_POS.z;
      const dist = Math.hypot(dx, dz * 0.55);
      if (dist < 0.34 && dist > 1e-4) {
        const push = (0.34 - dist) / dist;
        rx += dx * push;
        rz += dz * push;
      }
    }
  }

  // Dorongan halus keluar dari inti bangunan utama agar tidak klip dinding Ruma Bolon / tugu
  for (const core of LANDMARK_WORLD_CORES) {
    if (core.radius <= 0) continue;
    const dx = rx - core.x;
    const dz = rz - core.z;
    const dist = Math.hypot(dx, dz);
    if (dist < core.radius && dist > 1e-4) {
      const scale = core.radius / dist;
      rx = core.x + dx * scale;
      rz = core.z + dz * scale;
    }
  }

  // Dorongan fisik dari pohon pinus & batu vulkanik saat melaju di daratan
  if (vehicle === 'motor' && envColliders.length > 0) {
    const riderMargin = 0.08;
    for (const col of envColliders) {
      const dx = rx - col.x;
      const dz = rz - col.z;
      const minDist = col.radius + riderMargin;
      if (Math.abs(dx) > minDist || Math.abs(dz) > minDist) continue;
      const dist = Math.hypot(dx, dz);
      if (dist < minDist && dist > 1e-4) {
        const scale = minDist / dist;
        rx = col.x + dx * scale;
        rz = col.z + dz * scale;
      }
    }
  }

  return {
    x: Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, rx)),
    z: Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, rz)),
  };
}

/**
 * Menentukan titik spawn terbaik di peta (default: tepian Pangururan menghadap jembatan & danau).
 */
export function getSpawnCoordinatesForPlace(placeSlug?: string | null): { x: number; z: number; yaw: number } {
  if (!placeSlug || placeSlug === 'pangururan') {
    // Tepat di atas bentang tengah Jembatan Aek Tano Ponggol menghadap ke barat (gerbang & Pusuk Buhit) dengan kamera TPP di pangkal timur
    return {
      x: PANGURURAN_POS.x - 0.16,
      z: PANGURURAN_POS.z,
      yaw: Math.PI * 0.5,
    };
  }

  if (placeSlug === 'danau-toba') {
    const pos = lngLatToWorld(98.92, 2.545);
    return { x: pos.x, z: pos.z, yaw: Math.PI * 0.25 };
  }

  const idxMap: Record<string, [number, number, number]> = {
    'pulau-samosir': [98.79, 2.6074, 0.72],
    'pusuk-buhit': [98.65, 2.6, 0.92],
    tomok: [98.862, 2.62, 0.75],
    ambarita: [98.831, 2.6795, 0.75],
    bakara: [98.8192, 2.3211, 0.78],
    balige: [99.0653, 2.3356, 0.78],
    laguboti: [99.1267, 2.3543, 0.76],
    muara: [98.9239, 2.3553, 0.72],
    tarutung: [98.9688, 2.0167, 0.76],
    barus: [98.3994, 2.0124, 0.72],
    berastagi: [98.508, 3.192, 0.78],
    'desa-lingga': [98.481, 3.1536, 0.78],
    'desa-dokan': [98.532, 2.968, 0.76],
    'pematang-purba': [98.685, 2.905, 0.8],
    'pematang-raya': [98.85, 2.9667, 0.78],
    sidamanik: [98.9167, 2.8667, 0.78],
    sidikalang: [98.316, 2.7495, 0.76],
    'salak-pakpak': [98.327, 2.559, 0.76],
    padangsidimpuan: [99.2725, 1.3775, 0.82],
    panyabungan: [99.558, 0.855, 0.82],
    'huta-godang': [99.648, 0.654, 0.82],
  };

  const entry = idxMap[placeSlug];
  if (entry) {
    const p = lngLatToWorld(entry[0], entry[1]);
    return {
      x: Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, p.x + entry[2])),
      z: Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, p.z + entry[2] * 0.7)),
      yaw: Math.PI * 0.22,
    };
  }

  return {
    x: PANGURURAN_POS.x - 0.16,
    z: PANGURURAN_POS.z,
    yaw: Math.PI * 0.5,
  };
}

/**
 * Membangun Rig Karakter Penjelajah Tanah Batak Amfibi 3D:
 * - Daratan: Motor Trail/Touring Batak lengkap dengan suspensi, setang, lampu sorot, spidometer & roda berputar
 * - Perairan: Transformasi mulus menjadi Perahu Solu Batak berukir Ulu ni Solu, dayung/baling & riak air
 * - Kamera: Mendukung FPP (Sudut Orang Pertama + kokpit/haluan) & TPP (Orang Ketiga dinamis)
 */
export function buildTobaCharacterRig(envColliders: ReadonlyArray<TerrainCollider> = []): TobaCharacterRig {
  const root = new THREE.Group();
  root.name = 'toba-character-explorer';

  const vfxGroup = new THREE.Group();
  vfxGroup.name = 'toba-character-vfx';

  const tiltPivot = new THREE.Group();
  root.add(tiltPivot);

  // Palet material Batak autentik & mekanik kendaraan
  const M = {
    crimson: new THREE.MeshStandardMaterial({ color: '#9E2A22', roughness: 0.42, metalness: 0.18 }),
    gold: new THREE.MeshStandardMaterial({ color: '#E5B84B', roughness: 0.34, metalness: 0.58 }),
    charcoal: new THREE.MeshStandardMaterial({ color: '#242220', roughness: 0.58, metalness: 0.35 }),
    rubber: new THREE.MeshStandardMaterial({ color: '#171717', roughness: 0.9, metalness: 0.04 }),
    chrome: new THREE.MeshStandardMaterial({ color: '#D6D9DE', roughness: 0.24, metalness: 0.85 }),
    headlight: new THREE.MeshStandardMaterial({
      color: '#FFF8DF',
      emissive: '#FFE18C',
      emissiveIntensity: 1.1,
      roughness: 0.2,
    }),
    dashGlow: new THREE.MeshStandardMaterial({
      color: '#193542',
      emissive: '#58D3E6',
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
    woodHull: new THREE.MeshStandardMaterial({ color: '#4B2E1E', roughness: 0.68 }),
    woodDeck: new THREE.MeshStandardMaterial({ color: '#6E452B', roughness: 0.74 }),
    skin: new THREE.MeshStandardMaterial({ color: '#C99068', roughness: 0.76 }),
    jacket: new THREE.MeshStandardMaterial({ color: '#2B2B2D', roughness: 0.78 }),
    pants: new THREE.MeshStandardMaterial({ color: '#25313E', roughness: 0.84 }),
    ulosRed: new THREE.MeshStandardMaterial({ color: '#B02A22', roughness: 0.66, side: THREE.DoubleSide }),
    helmet: new THREE.MeshStandardMaterial({ color: '#F6F2E9', roughness: 0.32, metalness: 0.15 }),
    visor: new THREE.MeshStandardMaterial({ color: '#1B2D38', roughness: 0.12, metalness: 0.75 }),
  };

  // =========================================================================
  // 1. MODEL MOTOR BATAK (Hadap lokal ke -Z)
  // =========================================================================
  const motorGroup = new THREE.Group();
  motorGroup.name = 'explorer-motor';

  const makeWheel = () => {
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.022, 12, 24), M.rubber);
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.026, 16), M.chrome);
    rim.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.036, 10), M.gold);
    hub.rotation.z = Math.PI / 2;
    for (let s = 0; s < 3; s++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.092, 0.008), M.charcoal);
      spoke.rotation.x = (s * Math.PI) / 3;
      wheelGroup.add(spoke);
    }
    wheelGroup.add(tire, rim, hub);
    return wheelGroup;
  };

  const rearWheel = makeWheel();
  rearWheel.position.set(0, 0.09, 0.18);
  motorGroup.add(rearWheel);

  // Rangka utama, mesin, knalpot, tangki, jok & boks belakang berornamen ulos
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.085, 0.28), M.charcoal);
  chassis.position.set(0, 0.155, 0.04);
  const rearSwingarm = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.028, 0.16), M.chrome);
  rearSwingarm.position.set(0, 0.105, 0.13);
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.22, 10), M.chrome);
  exhaust.rotation.x = Math.PI / 2 - 0.16;
  exhaust.position.set(0.055, 0.125, 0.14);
  const rearFender = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.018, 0.14), M.crimson);
  rearFender.rotation.x = -0.34;
  rearFender.position.set(0, 0.19, 0.21);

  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.072, 0.14), M.crimson);
  tank.position.set(0, 0.235, -0.045);
  const tankStripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.11), M.gold);
  tankStripe.position.set(0, 0.252, -0.045);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.044, 0.18), M.charcoal);
  seat.position.set(0, 0.215, 0.095);
  const rearCase = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.065, 0.085), M.charcoal);
  rearCase.position.set(0, 0.255, 0.22);
  const rearCaseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.108, 0.015, 0.088), M.crimson);
  rearCaseTrim.position.set(0, 0.275, 0.22);

  motorGroup.add(chassis, rearSwingarm, exhaust, rearFender, tank, tankStripe, seat, rearCase, rearCaseTrim);

  // Garpu depan kemudi (berputar saat belok & terlihat jelas di kamera FPP!)
  const frontForkGroup = new THREE.Group();
  frontForkGroup.position.set(0, 0.24, -0.115);

  const frontWheel = makeWheel();
  frontWheel.position.set(0, -0.15, -0.065);
  frontForkGroup.add(frontWheel);

  for (const fx of [-0.032, 0.032]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.01, 0.22, 8), M.chrome);
    fork.rotation.x = -0.35;
    fork.position.set(fx, -0.055, -0.032);
    frontForkGroup.add(fork);
  }
  const frontFender = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.018, 0.13), M.crimson);
  frontFender.rotation.x = 0.28;
  frontFender.position.set(0, -0.04, -0.055);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 8), M.charcoal);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.072, 0.015);
  for (const gx of [-0.118, 0.118]) {
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.052, 8), M.crimson);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(gx, 0.072, 0.015);
    frontForkGroup.add(grip);
  }
  const speedo = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.028, 0.036), M.dashGlow);
  speedo.rotation.x = 0.65;
  speedo.position.set(0, 0.078, -0.018);

  const cowl = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.078, 0.075), M.crimson);
  cowl.position.set(0, 0.032, -0.055);
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.055, 0.012), M.visor);
  windshield.rotation.x = 0.55;
  windshield.position.set(0, 0.088, -0.048);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.025, 14), M.headlight);
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 0.028, -0.092);

  frontForkGroup.add(frontFender, handlebar, speedo, cowl, windshield, lamp);
  motorGroup.add(frontForkGroup);
  tiltPivot.add(motorGroup);

  // =========================================================================
  // 2. MODEL PERAHU SOLU BATAK (Hadap lokal ke -Z)
  // =========================================================================
  const boatGroup = new THREE.Group();
  boatGroup.name = 'explorer-perahu';

  const hullPoints: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = (i / 16) * 2 - 1;
    const r = Math.max(0.014, 0.13 * Math.cos((u * Math.PI) / 2.12));
    hullPoints.push(new THREE.Vector2(r, u * 0.42));
  }
  const hullGeo = new THREE.LatheGeometry(hullPoints, 20);
  hullGeo.rotateX(Math.PI / 2); // Menjajar di sumbu Z (-0.42 depan .. +0.42 belakang)
  const hull = new THREE.Mesh(hullGeo, M.woodHull);
  hull.scale.set(1.18, 0.58, 1);
  hull.position.y = 0.07;
  boatGroup.add(hull);

  // Dek papan dalam & rel ulos kanan-kiri perahu
  const boatDeck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.46), M.woodDeck);
  boatDeck.position.set(0, 0.11, 0.02);
  const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.026, 0.54), M.crimson);
  gunwale.position.set(0, 0.125, 0);
  const boatSeat = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.12), M.woodDeck);
  boatSeat.position.set(0, 0.145, 0.09);
  boatGroup.add(boatDeck, gunwale, boatSeat);

  // Haluan berukir khas Ulu ni Solu di ujung depan (-Z) agar gagah & terlihat dari FPP
  const prowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.1, -0.34),
    new THREE.Vector3(0, 0.22, -0.44),
    new THREE.Vector3(0, 0.34, -0.48),
  ]);
  const prowStem = new THREE.Mesh(new THREE.TubeGeometry(prowCurve, 14, 0.024, 10, false), M.crimson);
  const prowFinial = new THREE.Mesh(new THREE.SphereGeometry(0.038, 12, 10), M.gold);
  prowFinial.position.set(0, 0.355, -0.48);
  const prowPennant = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.16), M.ulosRed);
  prowPennant.rotation.y = Math.PI / 2;
  prowPennant.position.set(0, 0.27, -0.43);

  // Buritan (-/+Z) + mesin tempel/kemudi baling kecil
  const sternCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.1, 0.34),
    new THREE.Vector3(0, 0.21, 0.43),
    new THREE.Vector3(0, 0.29, 0.45),
  ]);
  const sternStem = new THREE.Mesh(new THREE.TubeGeometry(sternCurve, 10, 0.02, 8, false), M.gold);

  const rudderGroup = new THREE.Group();
  rudderGroup.position.set(0, 0.11, 0.39);
  const propHub = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 8), M.chrome);
  propHub.rotation.x = Math.PI / 2;
  const propBlade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.018, 0.012), M.gold);
  propBlade.position.z = 0.045;
  rudderGroup.add(propHub, propBlade);

  // Dayung pendayung kiri-kanan bergerak ritmis
  const paddleLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.28, 8), M.woodDeck);
  paddleLeft.rotation.z = -0.78;
  paddleLeft.position.set(-0.15, 0.12, -0.02);
  const paddleRight = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.28, 8), M.woodDeck);
  paddleRight.rotation.z = 0.78;
  paddleRight.position.set(0.15, 0.12, -0.02);

  boatGroup.add(prowStem, prowFinial, prowPennant, sternStem, rudderGroup, paddleLeft, paddleRight);
  boatGroup.scale.setScalar(0.001);
  boatGroup.visible = false;
  tiltPivot.add(boatGroup);

  // =========================================================================
  // 3. KARAKTER PENJELAJAH BATAK (Duduk mengemudi + Syal Ulos berkibar)
  // =========================================================================
  const riderGroup = new THREE.Group();
  riderGroup.name = 'explorer-rider';
  riderGroup.position.set(0, 0.23, 0.085);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.085, 6, 12), M.jacket);
  torso.position.set(0, 0.085, 0);
  riderGroup.add(torso);

  // Selendang Ulos Batak menyilang + ujung berkibar di punggung
  const ulosSash = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.04, 12), M.ulosRed);
  ulosSash.rotation.z = 0.25;
  ulosSash.position.set(0, 0.125, 0);
  const scarfTail = new THREE.Mesh(new THREE.PlaneGeometry(0.055, 0.15), M.ulosRed);
  scarfTail.rotation.x = 0.75;
  scarfTail.position.set(0.018, 0.12, 0.09);
  riderGroup.add(ulosSash, scarfTail);

  // Kaki kiri-kanan mengapit kendaraan
  const makeLeg = (sx: number) => {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.1, 4, 8), M.pants);
    leg.rotation.x = -0.58;
    leg.rotation.z = sx * 0.18;
    leg.position.set(sx * 0.068, -0.035, -0.03);
    return leg;
  };
  const legLeft = makeLeg(-1);
  const legRight = makeLeg(1);
  riderGroup.add(legLeft, legRight);

  // Lengan kiri-kanan memegang setang / kemudi
  const makeArm = (sx: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(sx * 0.068, 0.125, -0.015);
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.11, 4, 8), M.jacket);
    armMesh.rotation.x = 1.05;
    armMesh.rotation.z = -sx * 0.22;
    armMesh.position.set(sx * 0.018, -0.028, -0.072);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), M.crimson);
    glove.position.set(sx * 0.035, -0.052, -0.14);
    armPivot.add(armMesh, glove);
    return armPivot;
  };
  const armLeft = makeArm(-1);
  const armRight = makeArm(1);
  riderGroup.add(armLeft, armRight);

  // Kepala & Helm Petualang berhias garis Ulos + Visor (disembunyikan saat FPP agar tidak menghalangi lensa)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.205, -0.005);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 14), M.helmet);
  const helmetStripe = new THREE.Mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.018, 16), M.crimson);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.028, 0.034), M.visor);
  visor.position.set(0, 0.002, -0.044);
  headGroup.add(helmet, helmetStripe, visor);
  riderGroup.add(headGroup);

  tiltPivot.add(riderGroup);

  // Sorot lampu depan kendaraan aktif saat Senja & Malam menyinari jalan dan danau di depan
  const headlightTarget = new THREE.Object3D();
  headlightTarget.position.set(0, 0.02, -4.5);
  const headlightSpot = new THREE.SpotLight('#FFF0C2', 0, 12, Math.PI * 0.24, 0.55, 1.4);
  headlightSpot.position.set(0, 0.34, -0.24);
  headlightSpot.target = headlightTarget;
  tiltPivot.add(headlightSpot, headlightTarget);

  // Bayangan aktif & VFX Gelombang Transformasi
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  // Cincin percikan transformasi Motor <-> Perahu
  const splashMat = new THREE.MeshBasicMaterial({
    color: '#AEEBF5',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const splashRing = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.34, 28), splashMat);
  splashRing.rotation.x = -Math.PI / 2;
  splashRing.visible = false;
  vfxGroup.add(splashRing);

  const droplets: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3 }> = [];
  const dropMat = new THREE.MeshStandardMaterial({
    color: '#DDF7FC',
    emissive: '#4DC4D9',
    emissiveIntensity: 0.45,
    roughness: 0.2,
    transparent: true,
    opacity: 0,
  });
  const dropGeo = new THREE.SphereGeometry(0.022, 8, 6);
  for (let i = 0; i < 14; i++) {
    const dMesh = new THREE.Mesh(dropGeo, dropMat);
    dMesh.visible = false;
    vfxGroup.add(dMesh);
    droplets.push({ mesh: dMesh, vel: new THREE.Vector3() });
  }

  // Pool jejak riak air / kepulan debu daratan (zero-allocation di render loop)
  const wakePool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    age: number;
    life: number;
    isWaterWake: boolean;
  }> = [];
  const wakeGeo = new THREE.RingGeometry(0.05, 0.11, 16);
  wakeGeo.rotateX(-Math.PI / 2);
  for (let i = 0; i < 18; i++) {
    const wMat = new THREE.MeshBasicMaterial({
      color: '#DDF6FA',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const wMesh = new THREE.Mesh(wakeGeo, wMat);
    wMesh.visible = false;
    vfxGroup.add(wMesh);
    wakePool.push({ mesh: wMesh, mat: wMat, age: 1, life: 0.8, isWaterWake: true });
  }

  // =========================================================================
  // 4. STATE FISIKA & KAMERA
  // =========================================================================
  const initSpawn = getSpawnCoordinatesForPlace('pangururan');
  let posX = initSpawn.x;
  let posZ = initSpawn.z;
  let posY = sampleExplorerSurface(posX, posZ, 'motor', 0.4).y;
  let yaw = initSpawn.yaw;
  let camPitch = -0.14;
  let speed = 0;
  let currentVehicle: VehicleKind = 'motor';
  let morphProgress = 0; // 0 = full motor, 1 = full perahu
  let transformPulse = 0;
  let splashTimer = 0;
  let wakeSpawnAccum = 0;
  let wakePoolCursor = 0;
  let wheelAngle = 0;
  let smoothedNormal = new THREE.Vector3(0, 1, 0);
  const smoothedCamPos = new THREE.Vector3(posX, posY + 1, posZ + 1.8);
  const smoothedCamLook = new THREE.Vector3(posX, posY + 0.3, posZ);
  let camInitialized = false;

  const triggerSplash = (x: number, y: number, z: number, intoWater: boolean) => {
    splashTimer = 0.55;
    transformPulse = 1;
    splashRing.position.set(x, y + 0.04, z);
    splashRing.scale.setScalar(1);
    splashMat.color.set(intoWater ? '#7CE2F2' : '#E8C472');
    splashRing.visible = true;
    dropMat.color.set(intoWater ? '#E2FAFF' : '#F2D07E');

    for (let i = 0; i < droplets.length; i++) {
      const ang = (i / droplets.length) * Math.PI * 2 + (i % 2) * 0.15;
      const spd = 0.9 + (i % 3) * 0.45;
      droplets[i].mesh.position.set(x, y + 0.12, z);
      droplets[i].vel.set(Math.cos(ang) * spd, 1.3 + (i % 4) * 0.25, Math.sin(ang) * spd);
      droplets[i].mesh.visible = true;
    }
  };

  let lastTelemetry: ExplorerTelemetry = {
    x: posX,
    y: posY,
    z: posZ,
    yaw,
    speedKmh: 0,
    elevationMeters: WATER_LEVEL_M,
    vehicle: currentVehicle,
    isBridgeDeck: false,
    waterBody: 'none',
    justTransformed: false,
  };

  const applyTransformInstant = (x: number, z: number, newYaw?: number) => {
    posX = x;
    posZ = z;
    if (typeof newYaw === 'number') yaw = newYaw;
    const probe = sampleExplorerSurface(posX, posZ, 'motor', 1.5);
    currentVehicle = probe.isWater ? 'perahu' : 'motor';
    const surface = sampleExplorerSurface(posX, posZ, currentVehicle, probe.y);
    posY = surface.y;
    speed = 0;
    morphProgress = currentVehicle === 'perahu' ? 1 : 0;
    smoothedNormal.copy(surface.normal);
    camInitialized = false;
    root.position.set(posX, posY, posZ);
    root.rotation.set(0, yaw, 0);

    lastTelemetry = {
      x: posX,
      y: posY,
      z: posZ,
      yaw,
      speedKmh: 0,
      elevationMeters: surface.elevationMeters,
      vehicle: currentVehicle,
      isBridgeDeck: surface.isBridgeDeck,
      waterBody: surface.waterBody,
      justTransformed: false,
    };
    return lastTelemetry;
  };

  applyTransformInstant(initSpawn.x, initSpawn.z, initSpawn.yaw);

  return {
    group: root,
    vfxGroup,
    resetCameraPitch: () => {
      camPitch = -0.14;
    },
    getTelemetry: () => lastTelemetry,
    teleportTo: (x: number, z: number, newYaw?: number) => applyTransformInstant(x, z, newYaw),
    update: (dt, elapsedTime, input, viewMode, camera, reducedMotion) => {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.05);

      // 1. Rotasi arah FPS & kemudi A/D (keduanya mengendalikan heading yaw secara mulus)
      yaw += input.lookDeltaYaw;
      camPitch = Math.max(-0.55, Math.min(0.68, camPitch + input.lookDeltaPitch));

      const turnRate = currentVehicle === 'perahu' ? 1.85 : 2.35;
      const steerFactor = Math.abs(speed) > 0.15 ? Math.sign(speed) : 1;
      yaw += input.steer * turnRate * steerFactor * safeDt;

      // Kontrol lampu sorot senja/malam
      headlightSpot.intensity = input.headlightOn ? 3.2 : 0;

      // Akselerasi, rem Space & gesekan darat / air
      const maxForward =
        (currentVehicle === 'perahu' ? 4.8 : 5.4) * (input.boost ? 1.65 : 1.0);
      const maxReverse = -1.6;
      const accel = currentVehicle === 'perahu' ? 6.4 : 8.8;
      const drag = input.brake ? 14.0 : currentVehicle === 'perahu' ? 2.4 : 4.2;

      if (input.brake) {
        speed *= Math.exp(-drag * safeDt);
        if (Math.abs(speed) < 0.03) speed = 0;
      } else if (Math.abs(input.forward) > 0.05) {
        const targetSpd = input.forward > 0 ? maxForward : maxReverse;
        const rate = input.forward > 0 ? accel : accel * 1.1;
        speed += (targetSpd - speed) * Math.min(1, rate * safeDt);
      } else {
        speed *= Math.exp(-drag * safeDt);
        if (Math.abs(speed) < 0.02) speed = 0;
      }

      // 3. Integrasi posisi pada bidang XZ (maju lokal = -Z)
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const nextX = posX + fwdX * speed * safeDt;
      const nextZ = posZ + fwdZ * speed * safeDt;

      const preSurf = sampleExplorerSurface(nextX, nextZ, currentVehicle, posY);
      const resolved = resolveCollisions(nextX, nextZ, currentVehicle, preSurf.isBridgeDeck, envColliders);
      posX = resolved.x;
      posZ = resolved.z;

      const surf = sampleExplorerSurface(posX, posZ, currentVehicle, posY);
      const targetVehicle: VehicleKind = surf.isWater ? 'perahu' : 'motor';
      const justTransformed = targetVehicle !== currentVehicle;

      if (justTransformed) {
        currentVehicle = targetVehicle;
        triggerSplash(posX, surf.y, posZ, targetVehicle === 'perahu');
      }

      // 4. Interpolasi tinggi permukaan + efek bobbing air / suspensi tanah
      posY += (surf.y - posY) * Math.min(1, 16 * safeDt);
      const bobOffset =
        currentVehicle === 'perahu' && !reducedMotion
          ? Math.sin(elapsedTime * 2.5) * 0.018 + Math.cos(elapsedTime * 1.7) * 0.008
          : 0;
      const hopArc =
        splashTimer > 0 && !reducedMotion ? Math.sin((splashTimer / 0.55) * Math.PI) * 0.11 : 0;

      root.position.set(posX, posY + bobOffset + hopArc, posZ);
      root.rotation.set(0, yaw, 0);

      // 5. Kemiringan lereng geologi (pitch/roll) & banking saat belok
      smoothedNormal.lerp(surf.normal, Math.min(1, 11 * safeDt)).normalize();
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const pitchSlope = Math.asin(
        Math.max(-0.55, Math.min(0.55, -(smoothedNormal.x * fwdX + smoothedNormal.z * fwdZ))),
      );
      const rollSlope = Math.asin(
        Math.max(-0.45, Math.min(0.45, smoothedNormal.x * rightX + smoothedNormal.z * rightZ)),
      );
      const turnBank = input.steer * Math.min(1, Math.abs(speed) / 3.2) * (currentVehicle === 'perahu' ? 0.14 : 0.24);
      const waveRoll =
        currentVehicle === 'perahu' && !reducedMotion ? Math.sin(elapsedTime * 2.1) * 0.035 : 0;

      tiltPivot.rotation.set(-pitchSlope, 0, rollSlope + turnBank + waveRoll);

      // 6. Animasi Transisi Morph Motor <-> Perahu Solu
      const morphTarget = currentVehicle === 'perahu' ? 1 : 0;
      const morphStep = reducedMotion ? 1 : Math.min(1, 7.5 * safeDt);
      morphProgress += (morphTarget - morphProgress) * morphStep;
      if (Math.abs(morphProgress - morphTarget) < 0.005) morphProgress = morphTarget;

      const motorScale = Math.max(0.001, 1 - morphProgress);
      const boatScale = Math.max(0.001, morphProgress);
      motorGroup.scale.setScalar(motorScale);
      motorGroup.visible = motorScale > 0.015;
      boatGroup.scale.setScalar(boatScale);
      boatGroup.visible = boatScale > 0.015;

      // Sesuaikan ketinggian duduk pengendara & posisi kaki di Motor vs di dalam lambung Perahu
      riderGroup.position.y = 0.23 * (1 - morphProgress) + 0.165 * morphProgress;
      legLeft.rotation.z = -0.18 * (1 - morphProgress) - 0.08 * morphProgress;
      legRight.rotation.z = 0.18 * (1 - morphProgress) + 0.08 * morphProgress;

      // 7. Animasi bagian bergerak (roda motor, setang, baling & dayung perahu, syal ulos)
      wheelAngle -= (speed * safeDt) / 0.085;
      frontWheel.rotation.x = wheelAngle;
      rearWheel.rotation.x = wheelAngle;
      frontForkGroup.rotation.y = input.steer * 0.42;

      propBlade.rotation.z += (2.5 + Math.abs(speed) * 4.5) * safeDt;
      rudderGroup.rotation.y = -input.steer * 0.45;
      prowPennant.rotation.y = Math.PI / 2 + Math.sin(elapsedTime * 5.2 + Math.abs(speed)) * 0.22;

      const paddleWave = Math.sin(elapsedTime * (3.2 + Math.abs(speed) * 1.4));
      paddleLeft.rotation.x = paddleWave * (Math.abs(speed) > 0.2 ? 0.35 : 0.06);
      paddleRight.rotation.x = -paddleWave * (Math.abs(speed) > 0.2 ? 0.35 : 0.06);

      scarfTail.rotation.x = 0.65 + Math.min(0.65, Math.abs(speed) * 0.14) + Math.sin(elapsedTime * 7.5) * 0.14;
      armLeft.rotation.y = input.steer * 0.22;
      armRight.rotation.y = input.steer * 0.22;

      // Visibilitas kepala hanya di TPP agar FPP murni melihat ke depan lewat setang / haluan
      headGroup.visible = viewMode === 'tpp';

      // 8. VFX Percikan Transformasi & Jejak Roda / Buih Perahu
      if (splashTimer > 0) {
        splashTimer = Math.max(0, splashTimer - safeDt);
        const prog = 1 - splashTimer / 0.55;
        splashRing.scale.setScalar(1 + prog * 3.4);
        splashMat.opacity = (1 - prog) * 0.82;
        dropMat.opacity = 1 - prog;
        for (const d of droplets) {
          d.vel.y -= 5.8 * safeDt;
          d.mesh.position.addScaledVector(d.vel, safeDt);
        }
        if (splashTimer === 0) {
          splashRing.visible = false;
          for (const d of droplets) d.mesh.visible = false;
        }
      }
      if (transformPulse > 0) {
        transformPulse = Math.max(0, transformPulse - safeDt * 2.2);
      }

      // Jejak debu / buih ombak saat bergerak cukup cepat
      if (!reducedMotion && Math.abs(speed) > 0.45) {
        wakeSpawnAccum += safeDt * (currentVehicle === 'perahu' ? 14 : 9);
        if (wakeSpawnAccum >= 1) {
          wakeSpawnAccum = 0;
          const slot = wakePool[wakePoolCursor];
          wakePoolCursor = (wakePoolCursor + 1) % wakePool.length;
          slot.age = 0;
          slot.life = currentVehicle === 'perahu' ? 0.85 : 0.45;
          slot.isWaterWake = currentVehicle === 'perahu';
          const trailBack = currentVehicle === 'perahu' ? 0.36 : 0.22;
          slot.mesh.position.set(posX - fwdX * trailBack, posY + 0.028, posZ - fwdZ * trailBack);
          slot.mesh.scale.setScalar(currentVehicle === 'perahu' ? 1.0 : 0.65);
          slot.mat.color.set(currentVehicle === 'perahu' ? '#E4F9FC' : '#C9B38C');
          slot.mesh.visible = true;
        }
      }
      for (const w of wakePool) {
        if (!w.mesh.visible) continue;
        w.age += safeDt;
        const p = w.age / w.life;
        if (p >= 1) {
          w.mesh.visible = false;
          continue;
        }
        const grow = w.isWaterWake ? 1 + p * 2.5 : 0.65 + p * 1.4;
        w.mesh.scale.setScalar(grow);
        w.mat.opacity = (1 - p) * (w.isWaterWake ? 0.56 : 0.38);
      }

      // 9. Penempatan Kamera FPS/FPP dan TPP
      if (viewMode === 'fpp') {
        // Duduk di kursi penjelajah melihat melewati setang spidometer (Motor) atau haluan Ulu ni Solu (Perahu)
        const seatEyeLocal = new THREE.Vector3(
          0,
          0.425 * (1 - morphProgress) + 0.365 * morphProgress,
          0.075 * (1 - morphProgress) + 0.04 * morphProgress,
        );
        seatEyeLocal.applyEuler(tiltPivot.rotation);
        seatEyeLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

        const eyePos = new THREE.Vector3(posX, posY + bobOffset + hopArc, posZ).add(seatEyeLocal);
        const cosPitch = Math.cos(camPitch);
        const lookDir = new THREE.Vector3(
          -Math.sin(yaw) * cosPitch,
          Math.sin(camPitch),
          -Math.cos(yaw) * cosPitch,
        );
        camera.position.copy(eyePos);
        camera.lookAt(eyePos.clone().add(lookDir));
      } else {
        // TPP: Kamera kejar halus di belakang karakter & di atas permukaan tanah/air
        const chaseDist = currentVehicle === 'perahu' ? 1.85 : 1.55;
        const pitchAdj = -camPitch; // camPitch negatif = melihat ke bawah dari atas belakang
        const camHeight = Math.max(0.28, 0.72 + Math.sin(Math.max(-0.2, pitchAdj)) * 1.15);
        const backDist = chaseDist * Math.max(0.6, Math.cos(Math.max(-0.2, pitchAdj)));

        const desiredCamPos = new THREE.Vector3(
          posX - fwdX * backDist,
          posY + camHeight + bobOffset * 0.4,
          posZ - fwdZ * backDist,
        );
        // Cegah kamera TPP terhalang lereng bukit atau menembus tanah di belakang pengendara
        for (const frac of [0.55, 0.82, 1.0]) {
          const sx = posX - fwdX * backDist * frac;
          const sz = posZ - fwdZ * backDist * frac;
          const sampleSurf = sampleExplorerSurface(sx, sz, 'motor', posY + camHeight);
          const minY = sampleSurf.y + 0.26;
          if (desiredCamPos.y < minY) {
            desiredCamPos.y = minY;
          }
        }

        const desiredLook = new THREE.Vector3(
          posX + fwdX * 0.42,
          posY + 0.3 + Math.sin(camPitch) * 0.45,
          posZ + fwdZ * 0.42,
        );

        if (!camInitialized || reducedMotion) {
          smoothedCamPos.copy(desiredCamPos);
          smoothedCamLook.copy(desiredLook);
          camInitialized = true;
        } else {
          const followAlpha = 1 - Math.exp(-10.5 * safeDt);
          smoothedCamPos.lerp(desiredCamPos, followAlpha);
          smoothedCamLook.lerp(desiredLook, followAlpha);
        }
        camera.position.copy(smoothedCamPos);
        camera.lookAt(smoothedCamLook);
      }

      lastTelemetry = {
        x: posX,
        y: posY,
        z: posZ,
        yaw,
        speedKmh: Math.round(Math.abs(speed) * 14),
        elevationMeters: surf.elevationMeters,
        vehicle: currentVehicle,
        isBridgeDeck: surf.isBridgeDeck,
        waterBody: surf.waterBody,
        justTransformed,
      };
      return lastTelemetry;
    },
  };
}
