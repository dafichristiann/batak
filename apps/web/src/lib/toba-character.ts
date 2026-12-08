import * as THREE from 'three';
import {
  ELEV_SCALE,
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
  jump?: boolean; // Spasi loncat (Motor/Pejalan) atau buka parasut saat terjun
  climb?: number; // -1..+1 (terbang naik/turun saat mode pesawat)
  aircraftMode?: boolean;
  onFoot?: boolean; // true = jalan kaki, false = naik motor di darat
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
  crashed?: boolean;
  justCrashed?: boolean;
  justRespawned?: boolean;
  justJumped?: boolean;
  parachuteOpen?: boolean;
  nearMotor?: boolean;
  motorDistanceM?: number;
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
  summonMotor: () => void;
  resetCameraPitch: () => void;
  getTelemetry: () => ExplorerTelemetry;
}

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

function buildCraftCapsuleColliders(
  cx: number,
  cz: number,
  rotY: number,
  spanHalfLen: number,
  radius: number,
): Array<{ x: number; z: number; radius: number }> {
  const fx = Math.cos(rotY);
  const fz = -Math.sin(rotY);
  return [-spanHalfLen, 0, spanHalfLen].map((offset) => ({
    x: cx + fx * offset,
    z: cz + fz * offset,
    radius,
  }));
}

// Collider perahu Solu Bolon, perahu wisata/dagang, & dermaga sepanjang lambung agar perahu pemain tidak tembus
const WATER_CRAFT_COLLIDERS: ReadonlyArray<{ x: number; z: number; radius: number }> = (() => {
  const danau = lngLatToWorld(98.98, 2.40);
  const tomok = lngLatToWorld(98.862, 2.62);
  const balige = lngLatToWorld(99.0653, 2.3356);
  const muara = lngLatToWorld(98.9239, 2.3553);
  const barus = lngLatToWorld(98.3994, 2.0124);
  return [
    // Armada Solu Bolon Danau Toba (lambung utama 2.44u + 2 pengawal V-formasi)
    ...buildCraftCapsuleColliders(danau.x, danau.z, Math.PI * 0.75, 0.78, 0.44),
    ...buildCraftCapsuleColliders(danau.x - 1.05, danau.z + 1.35, Math.PI * 0.75, 0.34, 0.28),
    ...buildCraftCapsuleColliders(danau.x + 1.35, danau.z - 1.05, Math.PI * 0.75, 0.34, 0.28),
    // Perahu kanal Pangururan
    ...buildCraftCapsuleColliders(PANGURURAN_POS.x + 0.12, PANGURURAN_POS.z + 1.52, Math.PI * 0.48, 0.34, 0.26),
    ...buildCraftCapsuleColliders(PANGURURAN_POS.x - 0.14, PANGURURAN_POS.z + 2.25, -Math.PI * 0.44, 0.3, 0.25),
    // Dermaga & perahu tepi danau/laut
    ...buildCraftCapsuleColliders(tomok.x + 2.26, tomok.z - 0.12, Math.PI * 0.38, 0.38, 0.28),
    ...buildCraftCapsuleColliders(balige.x - 0.36, balige.z - 1.72, 0.08, 0.42, 0.28),
    ...buildCraftCapsuleColliders(balige.x + 0.78, balige.z - 1.68, -0.35, 0.34, 0.26),
    ...buildCraftCapsuleColliders(muara.x + 1.26, muara.z - 1.08, Math.PI * 0.6, 0.44, 0.3),
    ...buildCraftCapsuleColliders(barus.x - 1.95, barus.z + 1.15, Math.PI * 0.18, 0.54, 0.36),
  ];
})();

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
  const approachingBridge = currentVehicle === 'motor' || currentVehicle === 'pejalan' || currentY > 0.28;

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
export function resolveCollisions(
  x: number,
  z: number,
  vehicle: VehicleKind,
  isBridgeDeck: boolean,
  envColliders: ReadonlyArray<TerrainCollider> = [],
): { x: number; z: number } {
  let rx = Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, x));
  let rz = Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, z));

  // Pesawat terbang bebas di udara di atas seluruh daratan, jembatan, dan puncak gunung
  if (vehicle === 'pesawat') {
    return { x: rx, z: rz };
  }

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

  // Dorongan halus keluar dari perahu Solu Bolon & perahu tambat (2 iterasi agar kapsul lambung kokoh dari segala arah)
  if (vehicle === 'perahu') {
    const playerBoatMargin = 0.44;
    for (let pass = 0; pass < 2; pass++) {
      for (const craft of WATER_CRAFT_COLLIDERS) {
        const dx = rx - craft.x;
        const dz = rz - craft.z;
        const minDist = craft.radius + playerBoatMargin;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist && dist > 1e-4) {
          const scale = minDist / dist;
          rx = craft.x + dx * scale;
          rz = craft.z + dz * scale;
        }
      }
    }
  }

  // Dorongan fisik dari pohon pinus & batu vulkanik saat melaju di daratan
  if ((vehicle === 'motor' || vehicle === 'pejalan') && envColliders.length > 0) {
    const riderMargin = vehicle === 'pejalan' ? 0.04 : 0.08;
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
    const pos = lngLatToWorld(98.98, 2.40);
    return { x: pos.x - 1.65, z: pos.z - 1.45, yaw: -Math.PI * 0.25 };
  }

  if (placeSlug === 'pematang-purba') {
    const pos = lngLatToWorld(98.685, 2.905);
    return {
      x: Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, pos.x + 2.45)),
      z: Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, pos.z + 1.05)),
      yaw: -2.69,
    };
  }

  if (placeSlug === 'tarutung') {
    const pos = lngLatToWorld(98.9688, 2.0167);
    return {
      x: Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, pos.x + 1.85)),
      z: Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, pos.z + 1.85)),
      yaw: Math.PI * 0.25,
    };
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
      x: Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, p.x + entry[2] * 2.2)),
      z: Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, p.z + entry[2] * 1.55)),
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
    planeWhite: new THREE.MeshStandardMaterial({ color: '#FBF8F1', roughness: 0.28, metalness: 0.22 }),
    planeGlass: new THREE.MeshStandardMaterial({
      color: '#9BE3F0',
      roughness: 0.08,
      metalness: 0.45,
      transparent: true,
      opacity: 0.55,
    }),
    navPort: new THREE.MeshStandardMaterial({
      color: '#FF4E42',
      emissive: '#FF3B2F',
      emissiveIntensity: 1.25,
      roughness: 0.2,
    }),
    navStarboard: new THREE.MeshStandardMaterial({
      color: '#4EE88A',
      emissive: '#2EDB73',
      emissiveIntensity: 1.25,
      roughness: 0.2,
    }),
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

  // Dayung pendayung kiri-kanan berengsel di tepi perahu (lengkap dengan bilah kayu lebar untuk animasi kayuh elips masuk-air)
  const makeArticulatedOar = (side: -1 | 1) => {
    const oarPivot = new THREE.Group();
    oarPivot.position.set(side * 0.118, 0.135, -0.01);

    const oarArm = new THREE.Group();
    oarArm.rotation.z = side * 0.72;

    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.008, 0.23, 8), M.woodDeck);
    handle.position.set(0, -0.045, 0);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.11, 0.009), M.woodHull);
    blade.position.set(0, -0.175, 0);
    const bladeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.014, 0.011), M.crimson);
    bladeTrim.position.set(0, -0.13, 0);

    oarArm.add(handle, blade, bladeTrim);
    oarPivot.add(oarArm);
    return oarPivot;
  };
  const paddleLeft = makeArticulatedOar(-1);
  const paddleRight = makeArticulatedOar(1);

  boatGroup.add(prowStem, prowFinial, prowPennant, sternStem, rudderGroup, paddleLeft, paddleRight);
  boatGroup.scale.setScalar(0.001);
  boatGroup.visible = false;
  tiltPivot.add(boatGroup);

  // =========================================================================
  // 2B. MODEL PESAWAT PERINTIS BATAK (Amfibi sayap tinggi & pelampung, hadap -Z)
  // =========================================================================
  const planeGroup = new THREE.Group();
  planeGroup.name = 'explorer-pesawat';

  // Grup eksterior lengkap (tampak pada TPP & animasi morphing)
  const planeExteriorGroup = new THREE.Group();

  // Badan pesawat utama + moncong aerodinamis + ekor tirus (-Y belakang +Z, +Y depan -Z)
  const fuselageMain = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.072, 0.54, 16), M.planeWhite);
  fuselageMain.rotation.x = -Math.PI / 2;
  fuselageMain.position.set(0, 0.265, 0.02);

  const fuselageNose = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.084, 0.2, 16), M.crimson);
  fuselageNose.rotation.x = -Math.PI / 2;
  fuselageNose.position.set(0, 0.258, -0.34);

  const fuselageTail = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.024, 0.32, 14), M.planeWhite);
  fuselageTail.rotation.x = -Math.PI / 2;
  fuselageTail.position.set(0, 0.275, 0.44);

  // Garis livery Ulos merah & emas sepanjang sisi badan pesawat
  const fuselageStripe = new THREE.Mesh(new THREE.BoxGeometry(0.182, 0.024, 0.62), M.gold);
  fuselageStripe.position.set(0, 0.25, 0.04);

  // Kanopi kaca kokpit TPP
  const canopyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.084, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), M.planeGlass);
  canopyMesh.scale.set(0.95, 0.86, 1.85);
  canopyMesh.position.set(0, 0.345, -0.04);

  // Sayap tinggi membentang lebar
  const mainWing = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.024, 0.22), M.planeWhite);
  mainWing.position.set(0, 0.455, 0.05);
  const wingStripe = new THREE.Mesh(new THREE.BoxGeometry(1.19, 0.026, 0.044), M.crimson);
  wingStripe.position.set(0, 0.456, -0.01);

  const wingTipL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.23), M.gold);
  wingTipL.position.set(-0.62, 0.46, 0.05);
  const wingTipR = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.028, 0.23), M.gold);
  wingTipR.position.set(0.62, 0.46, 0.05);

  const navLightPort = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), M.navPort);
  navLightPort.position.set(-0.665, 0.464, 0.0);
  const navLightStarboard = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), M.navStarboard);
  navLightStarboard.position.set(0.665, 0.464, 0.0);

  // Penyangga sayap (wing struts) kiri-kanan
  const makeStrut = (sx: number) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.36, 8), M.charcoal);
    strut.rotation.z = sx * -0.94;
    strut.position.set(sx * 0.22, 0.345, 0.03);
    return strut;
  };
  const wingStrutL = makeStrut(-1);
  const wingStrutR = makeStrut(1);

  // Stabilizer ekor vertikal & horizontal
  const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.19, 0.16), M.crimson);
  tailFin.position.set(0, 0.39, 0.54);
  const tailFinEmblem = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.055, 0.07), M.gold);
  tailFinEmblem.position.set(0, 0.42, 0.545);
  const tailPlane = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.018, 0.12), M.planeWhite);
  tailPlane.position.set(0, 0.31, 0.54);

  // Pelampung amfibi kembar di bawah badan pesawat
  const makeFloat = (sx: number) => {
    const floatGrp = new THREE.Group();
    const pontoon = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.52, 12), M.charcoal);
    pontoon.rotation.x = Math.PI / 2;
    pontoon.position.set(sx * 0.145, 0.075, -0.02);
    const pontoonNose = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 12), M.gold);
    pontoonNose.rotation.x = -Math.PI / 2;
    pontoonNose.position.set(sx * 0.145, 0.075, -0.325);
    const strutF = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 8), M.chrome);
    strutF.rotation.z = sx * 0.25;
    strutF.position.set(sx * 0.105, 0.165, -0.14);
    const strutR = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 8), M.chrome);
    strutR.rotation.z = sx * 0.25;
    strutR.position.set(sx * 0.105, 0.165, 0.11);
    floatGrp.add(pontoon, pontoonNose, strutF, strutR);
    return floatGrp;
  };
  const floatLeft = makeFloat(-1);
  const floatRight = makeFloat(1);

  // Baling-baling hidung pesawat ramping untuk eksterior TPP
  const planePropGroup = new THREE.Group();
  planePropGroup.position.set(0, 0.252, -0.455);
  const planeSpinner = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.068, 14), M.gold);
  planeSpinner.rotation.x = -Math.PI / 2;
  planeSpinner.position.z = -0.026;
  const planeBladeA = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.013, 0.005), M.charcoal);
  const planeBladeB = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.34, 0.005), M.charcoal);
  const planePropDiscMat = new THREE.MeshBasicMaterial({
    color: '#E6ECEF',
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const planePropDisc = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.14, 24), planePropDiscMat);
  planePropGroup.add(planeSpinner, planeBladeA, planeBladeB, planePropDisc);

  planeExteriorGroup.add(
    fuselageMain,
    fuselageNose,
    fuselageTail,
    fuselageStripe,
    canopyMesh,
    mainWing,
    wingStripe,
    wingTipL,
    wingTipR,
    navLightPort,
    navLightStarboard,
    wingStrutL,
    wingStrutR,
    tailFin,
    tailFinEmblem,
    tailPlane,
    floatLeft,
    floatRight,
    planePropGroup,
  );

  // Grup kokpit FPP terhubung rapi (kap mesin rendah menyatu ke moncong tirus + panel avionic bersih di atasnya)
  const planeFppCockpitGroup = new THREE.Group();
  planeFppCockpitGroup.name = 'explorer-pesawat-fpp-cockpit';
  const fppCowling = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.078, 0.3, 16), M.planeWhite);
  fppCowling.rotation.x = -Math.PI / 2 - 0.14;
  fppCowling.position.set(0, 0.248, -0.22);
  const fppNoseTip = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.054, 0.19, 16), M.crimson);
  fppNoseTip.rotation.x = -Math.PI / 2 - 0.16;
  fppNoseTip.position.set(0, 0.222, -0.45);
  const fppSpinnerCone = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.05, 14), M.gold);
  fppSpinnerCone.rotation.x = -Math.PI / 2 - 0.16;
  fppSpinnerCone.position.set(0, 0.205, -0.56);
  const fppGlareShield = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.026, 0.046), M.charcoal);
  fppGlareShield.position.set(0, 0.326, -0.26);
  const fppTrimGold = new THREE.Mesh(new THREE.BoxGeometry(0.184, 0.004, 0.012), M.gold);
  fppTrimGold.position.set(0, 0.34, -0.241);
  const fppAvionic = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.014, 0.008), M.dashGlow);
  fppAvionic.position.set(0, 0.328, -0.234);
  const fppDialL = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 12), M.gold);
  fppDialL.rotation.x = Math.PI / 2;
  fppDialL.position.set(-0.06, 0.328, -0.235);
  const fppDialR = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 12), M.gold);
  fppDialR.rotation.x = Math.PI / 2;
  fppDialR.position.set(0.06, 0.328, -0.235);
  planeFppCockpitGroup.add(
    fppCowling,
    fppNoseTip,
    fppSpinnerCone,
    fppGlareShield,
    fppTrimGold,
    fppAvionic,
    fppDialL,
    fppDialR,
  );
  planeFppCockpitGroup.visible = false;

  planeGroup.add(planeExteriorGroup, planeFppCockpitGroup);
  planeGroup.scale.setScalar(0.001);
  planeGroup.visible = false;
  tiltPivot.add(planeGroup);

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

  // Kaki kiri-kanan berengsel pinggul + sepatu bot (duduk di motor/perahu maupun melangkah natural saat jalan kaki)
  const makeLeg = (sx: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(sx * 0.048, 0.015, 0);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.095, 4, 8), M.pants);
    leg.position.set(0, -0.055, 0);
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, 0.056), M.visor);
    boot.position.set(0, -0.11, -0.012);
    legPivot.add(leg, boot);
    legPivot.rotation.x = -0.58;
    legPivot.rotation.z = sx * 0.18;
    return legPivot;
  };
  const legLeft = makeLeg(-1);
  const legRight = makeLeg(1);
  riderGroup.add(legLeft, legRight);

  // Lengan kiri-kanan berengsel bahu (menggantung lurus vertikal di sisi tubuh saat jalan kaki, meraih setang saat berkendara)
  const makeArm = (sx: number) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(sx * 0.072, 0.132, 0);
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.105, 4, 8), M.jacket);
    armMesh.position.set(0, -0.056, 0);
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), M.crimson);
    glove.position.set(0, -0.118, 0);
    armPivot.add(armMesh, glove);
    armPivot.rotation.x = 1.05;
    armPivot.rotation.z = -sx * 0.16;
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

  // =========================================================================
  // 3B. PARASUT TERJUN PAYUNG (Kanopi Ulos Batak Merah-Emas-Putih + Tali Pengikat)
  // =========================================================================
  const parachuteGroup = new THREE.Group();
  parachuteGroup.name = 'explorer-parachute';
  parachuteGroup.position.set(0, 0.28, 0.04);

  const chuteCanopyGeo = new THREE.SphereGeometry(0.52, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.46);
  const chuteCanopyMesh = new THREE.Mesh(
    chuteCanopyGeo,
    new THREE.MeshStandardMaterial({ color: '#9E2A22', roughness: 0.58, side: THREE.DoubleSide }),
  );
  chuteCanopyMesh.scale.set(1.12, 0.72, 0.94);
  chuteCanopyMesh.position.set(0, 0.68, 0);

  const chuteCanopyStripe = new THREE.Mesh(
    new THREE.SphereGeometry(0.525, 16, 8, -0.32, 0.64, 0, Math.PI * 0.46),
    new THREE.MeshStandardMaterial({ color: '#E5B84B', roughness: 0.46, side: THREE.DoubleSide }),
  );
  chuteCanopyStripe.scale.set(1.12, 0.725, 0.94);
  chuteCanopyStripe.position.set(0, 0.682, 0);

  const chuteCanopyTrim = new THREE.Mesh(
    new THREE.TorusGeometry(0.51, 0.014, 6, 20),
    new THREE.MeshStandardMaterial({ color: '#F4EFE6', roughness: 0.5 }),
  );
  chuteCanopyTrim.rotation.x = Math.PI / 2;
  chuteCanopyTrim.scale.set(1.12, 0.94, 1);
  chuteCanopyTrim.position.set(0, 0.74, 0);
  parachuteGroup.add(chuteCanopyMesh, chuteCanopyStripe, chuteCanopyTrim);

  const cordMat = new THREE.MeshBasicMaterial({ color: '#EDE7DC' });
  const riserAnchor = new THREE.Vector3(0, 0.06, 0.01);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rimPt = new THREE.Vector3(Math.cos(ang) * 0.54, 0.74, Math.sin(ang) * 0.45);
    const dir = rimPt.clone().sub(riserAnchor);
    const len = dir.length();
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, len, 4), cordMat);
    cord.position.copy(riserAnchor).addScaledVector(dir, 0.5);
    cord.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    parachuteGroup.add(cord);
  }
  parachuteGroup.scale.setScalar(0.001);
  parachuteGroup.visible = false;
  tiltPivot.add(parachuteGroup);

  // Motor terparkir di dunia saat penjelajah turun berjalan kaki
  const parkedMotorGroup = motorGroup.clone();
  parkedMotorGroup.name = 'explorer-parked-motor';
  parkedMotorGroup.scale.setScalar(1);
  parkedMotorGroup.visible = false;
  vfxGroup.add(parkedMotorGroup);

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
  canopyMesh.castShadow = false;
  planePropDisc.castShadow = false;
  planePropDisc.receiveShadow = false;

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

  // Pool kepulan asap knalpot motor, debu ban daratan, uap knalpot tempel & percikan dayung perahu (volumetric Fresnel shader)
  type SmokeKind = 'exhaust' | 'dust' | 'boatSteam' | 'spray';
  const smokePool: Array<{
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    vel: THREE.Vector3;
    age: number;
    life: number;
    baseScale: number;
    endScale: number;
    maxOpacity: number;
    kind: SmokeKind;
  }> = [];
  const smokePuffGeo = new THREE.SphereGeometry(0.052, 10, 8);
  const SMOKE_VERT = `
    varying vec3 vViewNorm;
    varying vec3 vViewDir;
    varying vec3 vLocalPos;
    void main() {
      vLocalPos = normalize(position);
      vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
      vViewNorm = normalize(normalMatrix * normal);
      vViewDir = normalize(-mvPos.xyz);
      gl_Position = projectionMatrix * mvPos;
    }
  `;
  const SMOKE_FRAG = `
    varying vec3 vViewNorm;
    varying vec3 vViewDir;
    varying vec3 vLocalPos;
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uSeed;
    void main() {
      float ndv = abs(dot(normalize(vViewNorm), normalize(vViewDir)));
      float edgeSoft = pow(clamp(ndv, 0.0, 1.0), 1.85);
      float wisp = 0.78 + 0.22 * sin(vLocalPos.x * 6.5 + uSeed) * cos(vLocalPos.y * 5.8 - uSeed * 0.7) * sin(vLocalPos.z * 6.2 + uSeed * 0.4);
      float alpha = clamp(edgeSoft * wisp * uOpacity, 0.0, 1.0);
      gl_FragColor = vec4(uColor, alpha);
    }
  `;
  for (let i = 0; i < 34; i++) {
    const sMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uColor: { value: new THREE.Color('#D5D2CD') },
        uOpacity: { value: 0 },
        uSeed: { value: i * 1.37 },
      },
      vertexShader: SMOKE_VERT,
      fragmentShader: SMOKE_FRAG,
    });
    const sMesh = new THREE.Mesh(smokePuffGeo, sMat);
    sMesh.visible = false;
    sMesh.frustumCulled = false;
    vfxGroup.add(sMesh);
    smokePool.push({
      mesh: sMesh,
      mat: sMat,
      vel: new THREE.Vector3(),
      age: 1,
      life: 0.9,
      baseScale: 0.4,
      endScale: 1.8,
      maxOpacity: 0.42,
      kind: 'exhaust',
    });
  }

  // Pita jejak ombak huruf V kontinu di kanan-kiri haluan Perahu Solu (menggantikan cincin datar patah)
  const WAKE_POINTS = 24;
  const boatWakeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.42 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        float headFade = smoothstep(0.0, 0.14, vUv.x);
        float tailFade = pow(1.0 - vUv.x, 1.55);
        float across = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
        float alpha = headFade * tailFade * pow(across, 1.15) * uOpacity;
        vec3 foam = mix(vec3(0.68, 0.93, 0.98), vec3(0.96, 0.99, 1.0), 1.0 - vUv.x * 0.65);
        gl_FragColor = vec4(foam, alpha);
      }
    `,
  });
  const makeWakeRibbon = (side: -1 | 1) => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(WAKE_POINTS * 2 * 3);
    const uvs = new Float32Array(WAKE_POINTS * 2 * 2);
    const indices: number[] = [];
    for (let i = 0; i < WAKE_POINTS; i++) {
      const t = i / (WAKE_POINTS - 1);
      const vIdx = i * 4;
      uvs[vIdx] = t;
      uvs[vIdx + 1] = 0;
      uvs[vIdx + 2] = t;
      uvs[vIdx + 3] = 1;
      if (i < WAKE_POINTS - 1) {
        const a = i * 2;
        const b = i * 2 + 1;
        const c = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, boatWakeMat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    vfxGroup.add(mesh);
    return {
      side,
      mesh,
      geo,
      positions,
      history: [] as Array<{ x: number; y: number; z: number; rx: number; rz: number }>,
    };
  };
  const boatWakeRibbons = [makeWakeRibbon(-1), makeWakeRibbon(1)];

  // Pita uap contrail kontinu di kedua ujung sayap pesawat (triangle-strip ribbon halus tanpa partikel patah-patah)
  const RIBBON_POINTS = 32;
  const contrailRibbonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uOpacity: { value: 0.44 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uOpacity;
      void main() {
        float headFade = smoothstep(0.0, 0.12, vUv.x);
        float tailFade = pow(1.0 - vUv.x, 1.45);
        float across = sin(clamp(vUv.y, 0.0, 1.0) * 3.14159265);
        float edgeSoft = pow(across, 1.35);
        float alpha = headFade * tailFade * edgeSoft * uOpacity;
        vec3 col = mix(vec3(0.76, 0.91, 0.98), vec3(0.99, 0.995, 1.0), 1.0 - vUv.x * 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });

  const makeWingRibbon = (side: -1 | 1) => {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(RIBBON_POINTS * 2 * 3);
    const uvs = new Float32Array(RIBBON_POINTS * 2 * 2);
    const indices: number[] = [];
    for (let i = 0; i < RIBBON_POINTS; i++) {
      const t = i / (RIBBON_POINTS - 1);
      const vIdx = i * 4;
      uvs[vIdx] = t;
      uvs[vIdx + 1] = 0;
      uvs[vIdx + 2] = t;
      uvs[vIdx + 3] = 1;
      if (i < RIBBON_POINTS - 1) {
        const a = i * 2;
        const b = i * 2 + 1;
        const c = (i + 1) * 2;
        const d = (i + 1) * 2 + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    const mesh = new THREE.Mesh(geo, contrailRibbonMat);
    mesh.frustumCulled = false;
    mesh.visible = false;
    vfxGroup.add(mesh);
    return {
      side,
      mesh,
      geo,
      positions,
      history: [] as Array<{ x: number; y: number; z: number; rx: number; ry: number; rz: number }>,
    };
  };
  const wingRibbons = [makeWingRibbon(-1), makeWingRibbon(1)];
  const upAxisVec = new THREE.Vector3(0, 1, 0);
  const tmpTipLocal = new THREE.Vector3();
  const tmpRightLocal = new THREE.Vector3();

  // VFX Ledakan Kecelakaan Pesawat (Bola api + gelombang kejut + serpihan asap/bara)
  const explosionGroup = new THREE.Group();
  explosionGroup.name = 'explorer-plane-explosion';
  explosionGroup.visible = false;
  vfxGroup.add(explosionGroup);

  const fireballMat = new THREE.MeshBasicMaterial({
    color: '#FF7B1C',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const fireballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), fireballMat);
  explosionGroup.add(fireballMesh);

  const shockRingMat = new THREE.MeshBasicMaterial({
    color: '#FFD24C',
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shockRingMesh = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.38, 28), shockRingMat);
  shockRingMesh.rotation.x = -Math.PI / 2;
  explosionGroup.add(shockRingMesh);

  const debrisGeo = new THREE.SphereGeometry(0.065, 8, 6);
  const debrisParticles: Array<{
    mesh: THREE.Mesh;
    mat: THREE.MeshBasicMaterial;
    vel: THREE.Vector3;
    isSmoke: boolean;
  }> = [];
  for (let i = 0; i < 20; i++) {
    const isSmoke = i % 2 === 1;
    const pMat = new THREE.MeshBasicMaterial({
      color: isSmoke ? '#4A433E' : '#FF8A24',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const pMesh = new THREE.Mesh(debrisGeo, pMat);
    pMesh.visible = false;
    explosionGroup.add(pMesh);
    debrisParticles.push({ mesh: pMesh, mat: pMat, vel: new THREE.Vector3(), isSmoke });
  }

  // =========================================================================
  // 4. STATE FISIKA & KAMERA
  // =========================================================================
  const initSpawn = getSpawnCoordinatesForPlace('pematang-purba');
  let posX = initSpawn.x;
  let posZ = initSpawn.z;
  let posY = sampleExplorerSurface(posX, posZ, 'motor', 0.4).y;
  let yaw = initSpawn.yaw;
  let camPitch = -0.14;
  let speed = 0;
  let currentVehicle: VehicleKind = 'motor';
  let morphProgress = 0; // 0 = full motor, 1 = full perahu (saat mode darat/air)
  let planeWeight = 0; // 0 = motor/perahu, 1 = full pesawat
  let planePitch = 0; // radian (+ hidung naik, - hidung menukik)
  let verticalVel = 0;
  let takeoffGraceTimer = 0;
  let crashTimer = 0;
  const CRASH_DURATION = 1.85;
  let crashX = posX;
  let crashY = posY;
  let crashZ = posZ;
  const respawnAnchor = { x: initSpawn.x, z: initSpawn.z, yaw: initSpawn.yaw };
  let transformPulse = 0;
  let splashTimer = 0;
  let motorJumpHeight = 0;
  let motorJumpVel = 0;
  let motorJumpSquash = 0;
  let walkWeight = 0;
  let walkPhase = 0;
  let parachuteWeight = 0;
  let canopyOpenProgress = 0;
  let isParachuteOpen = false;
  const parkedMotorPos = {
    x: initSpawn.x + Math.cos(initSpawn.yaw) * 0.95,
    z: initSpawn.z - Math.sin(initSpawn.yaw) * 0.95,
    y: posY,
    yaw: initSpawn.yaw,
  };
  let oarPhase = 0;
  let exhaustSpawnAccum = 0;
  let dustSpawnAccum = 0;
  let spraySpawnAccum = 0;
  let smokeCursor = 0;
  let wheelAngle = 0;
  let propAngle = 0;
  let smoothedNormal = new THREE.Vector3(0, 1, 0);
  const smoothedCamPos = new THREE.Vector3(posX, posY + 1, posZ + 1.8);
  const smoothedCamLook = new THREE.Vector3(posX, posY + 0.3, posZ);
  let camInitialized = false;

  const spawnSmokePuff = (
    kind: SmokeKind,
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    baseScale: number,
    endScale: number,
    maxOpacity: number,
    hexColor: string,
  ) => {
    const slot = smokePool[smokeCursor];
    smokeCursor = (smokeCursor + 1) % smokePool.length;
    slot.kind = kind;
    slot.age = 0;
    slot.life = life;
    slot.baseScale = baseScale;
    slot.endScale = endScale;
    slot.maxOpacity = maxOpacity;
    slot.vel.set(vx, vy, vz);
    slot.mat.uniforms.uColor.value.set(hexColor);
    slot.mat.uniforms.uOpacity.value = maxOpacity;
    slot.mesh.position.set(x, y, z);
    slot.mesh.scale.setScalar(baseScale);
    slot.mesh.visible = true;
  };

  const hideExplosion = () => {
    explosionGroup.visible = false;
    fireballMat.opacity = 0;
    shockRingMat.opacity = 0;
    for (const d of debrisParticles) {
      d.mesh.visible = false;
      d.mat.opacity = 0;
    }
  };

  const triggerExplosion = (x: number, y: number, z: number) => {
    crashTimer = CRASH_DURATION;
    crashX = x;
    crashY = y;
    crashZ = z;
    speed = 0;
    verticalVel = 0;
    explosionGroup.position.set(x, y, z);
    explosionGroup.visible = true;
    fireballMesh.scale.setScalar(0.5);
    fireballMat.color.set('#FFB338');
    fireballMat.opacity = 0.96;
    shockRingMesh.scale.setScalar(0.6);
    shockRingMat.opacity = 0.9;
    for (let i = 0; i < debrisParticles.length; i++) {
      const d = debrisParticles[i];
      const ang = (i / debrisParticles.length) * Math.PI * 2 + (i % 3) * 0.22;
      const radialSpd = d.isSmoke ? 1.1 + (i % 4) * 0.45 : 2.2 + (i % 5) * 0.65;
      const upSpd = d.isSmoke ? 1.8 + (i % 3) * 0.7 : 2.6 + (i % 4) * 0.85;
      d.mesh.position.set(0, 0.08, 0);
      d.mesh.scale.setScalar(d.isSmoke ? 1.6 : 0.85);
      d.vel.set(Math.cos(ang) * radialSpd, upSpd, Math.sin(ang) * radialSpd);
      d.mat.color.set(d.isSmoke ? '#4A433E' : '#FF7B1C');
      d.mat.opacity = 0.92;
      d.mesh.visible = true;
    }
  };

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
    respawnAnchor.x = posX;
    respawnAnchor.z = posZ;
    respawnAnchor.yaw = yaw;
    const probe = sampleExplorerSurface(posX, posZ, 'motor', 1.5);
    currentVehicle = probe.isWater ? 'perahu' : 'motor';
    const surface = sampleExplorerSurface(posX, posZ, currentVehicle, probe.y);
    posY = surface.y;
    speed = 0;
    planePitch = 0;
    verticalVel = 0;
    motorJumpHeight = 0;
    motorJumpVel = 0;
    motorJumpSquash = 0;
    walkWeight = 0;
    walkPhase = 0;
    parachuteWeight = 0;
    canopyOpenProgress = 0;
    isParachuteOpen = false;
    parachuteGroup.visible = false;
    parachuteGroup.scale.setScalar(0.001);
    takeoffGraceTimer = 0;
    crashTimer = 0;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const pmx = Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, posX + rightX * 0.95));
    const pmz = Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, posZ + rightZ * 0.95));
    parkedMotorPos.x = pmx;
    parkedMotorPos.z = pmz;
    parkedMotorPos.y = sampleExplorerSurface(pmx, pmz, 'motor', 0.4).y;
    parkedMotorPos.yaw = yaw;
    parkedMotorGroup.position.set(parkedMotorPos.x, parkedMotorPos.y, parkedMotorPos.z);
    parkedMotorGroup.rotation.set(0, parkedMotorPos.yaw, 0);
    hideExplosion();
    morphProgress = currentVehicle === 'perahu' ? 1 : 0;
    planeWeight = 0;
    for (const rb of wingRibbons) {
      rb.history.length = 0;
      rb.mesh.visible = false;
    }
    for (const wb of boatWakeRibbons) {
      wb.history.length = 0;
      wb.mesh.visible = false;
    }
    for (const s of smokePool) {
      s.mesh.visible = false;
    }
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
      crashed: false,
      justCrashed: false,
      justRespawned: false,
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
    summonMotor: () => {
      const rightX = Math.cos(yaw);
      const rightZ = -Math.sin(yaw);
      const pmx = Math.max(-WORLD_LIMIT_X, Math.min(WORLD_LIMIT_X, posX + rightX * 0.95));
      const pmz = Math.max(-WORLD_LIMIT_Z, Math.min(WORLD_LIMIT_Z, posZ + rightZ * 0.95));
      const pmSurf = sampleExplorerSurface(pmx, pmz, 'motor', posY + 0.4);
      parkedMotorPos.x = pmx;
      parkedMotorPos.z = pmz;
      parkedMotorPos.y = pmSurf.y;
      parkedMotorPos.yaw = yaw;
      parkedMotorGroup.position.set(parkedMotorPos.x, parkedMotorPos.y, parkedMotorPos.z);
      parkedMotorGroup.rotation.set(0, parkedMotorPos.yaw, 0);
      triggerSplash(parkedMotorPos.x, parkedMotorPos.y, parkedMotorPos.z, false);
    },
    getTelemetry: () => lastTelemetry,
    teleportTo: (x: number, z: number, newYaw?: number) => applyTransformInstant(x, z, newYaw),
    update: (dt, elapsedTime, input, viewMode, camera, reducedMotion) => {
      const safeDt = Math.min(Math.max(dt, 0.001), 0.05);
      const flying = Boolean(input.aircraftMode);
      const climbCmd = input.climb ?? 0;

      // 0. Jika pesawat baru meledak: jalankan animasi ledakan lalu auto-respawn
      if (crashTimer > 0) {
        crashTimer = Math.max(0, crashTimer - safeDt);
        const prog = 1 - crashTimer / CRASH_DURATION;

        motorGroup.visible = false;
        boatGroup.visible = false;
        planeGroup.visible = false;
        riderGroup.visible = false;
        headlightSpot.intensity = 0;
        for (const rb of wingRibbons) {
          if (rb.history.length > 0) {
            rb.history.length = 0;
            rb.mesh.visible = false;
          }
        }

        // Animasi bola api, gelombang kejut & serpihan bara/asap
        fireballMesh.scale.setScalar(0.6 + Math.sin(Math.min(1, prog * 1.4) * Math.PI * 0.5) * 3.8);
        fireballMat.opacity = Math.max(0, (1 - prog * 1.18) * 0.95);
        fireballMat.color.set(prog < 0.3 ? '#FFD24C' : prog < 0.65 ? '#FF6B1A' : '#4E433D');

        shockRingMesh.scale.setScalar(0.6 + prog * 6.2);
        shockRingMat.opacity = Math.max(0, (1 - prog * 1.35) * 0.85);

        for (const d of debrisParticles) {
          d.vel.y -= (d.isSmoke ? 1.8 : 7.4) * safeDt;
          d.mesh.position.addScaledVector(d.vel, safeDt);
          if (d.isSmoke) {
            d.mesh.scale.addScalar(1.4 * safeDt);
          }
          d.mat.opacity = Math.max(0, (1 - prog) * (d.isSmoke ? 0.62 : 0.92));
        }

        // Kamera mengamati titik ledakan dengan jelas (meski sebelumnya FPP)
        const fwdCrashX = -Math.sin(yaw);
        const fwdCrashZ = -Math.cos(yaw);
        const boomCamPos = new THREE.Vector3(
          crashX - fwdCrashX * 2.55,
          crashY + 1.25 + prog * 0.45,
          crashZ - fwdCrashZ * 2.55,
        );
        camera.position.lerp(boomCamPos, Math.min(1, 9 * safeDt));
        camera.lookAt(crashX, crashY + 0.25, crashZ);

        if (crashTimer === 0) {
          hideExplosion();
          posX = respawnAnchor.x;
          posZ = respawnAnchor.z;
          yaw = respawnAnchor.yaw;
          const respSurf = sampleExplorerSurface(posX, posZ, flying ? 'pesawat' : 'motor', 2.0);
          if (flying) {
            currentVehicle = 'pesawat';
            posY = respSurf.y + 1.85;
            verticalVel = 0.45;
            planePitch = 0.05;
            speed = 5.4;
            takeoffGraceTimer = 0.95;
            planeWeight = 1;
          } else {
            currentVehicle = respSurf.isWater ? 'perahu' : 'motor';
            posY = respSurf.y;
            verticalVel = 0;
            planePitch = 0;
            speed = 0;
            takeoffGraceTimer = 0;
            planeWeight = 0;
            morphProgress = currentVehicle === 'perahu' ? 1 : 0;
          }
          camInitialized = false;
          root.position.set(posX, posY, posZ);
          root.rotation.set(0, yaw, 0);

          lastTelemetry = {
            x: posX,
            y: posY,
            z: posZ,
            yaw,
            speedKmh: Math.round(Math.abs(speed) * 14),
            elevationMeters: flying
              ? Math.round(WATER_LEVEL_M + posY / ELEV_SCALE)
              : respSurf.elevationMeters,
            vehicle: currentVehicle,
            isBridgeDeck: respSurf.isBridgeDeck,
            waterBody: respSurf.waterBody,
            justTransformed: false,
            crashed: false,
            justCrashed: false,
            justRespawned: true,
          };
          return lastTelemetry;
        }

        lastTelemetry = {
          x: crashX,
          y: crashY,
          z: crashZ,
          yaw,
          speedKmh: 0,
          elevationMeters: Math.round(WATER_LEVEL_M + crashY / ELEV_SCALE),
          vehicle: currentVehicle,
          isBridgeDeck: false,
          waterBody: 'none',
          justTransformed: false,
          crashed: true,
          justCrashed: false,
          justRespawned: false,
        };
        return lastTelemetry;
      }

      // 1. Rotasi arah FPS & kemudi A/D (keduanya mengendalikan heading yaw secara mulus)
      yaw += input.lookDeltaYaw;
      camPitch = Math.max(-0.58, Math.min(0.68, camPitch + input.lookDeltaPitch));

      const isParachuting = currentVehicle === 'parasut';
      const turnRate = flying
        ? 1.55
        : isParachuting
          ? isParachuteOpen
            ? 1.85
            : 1.25
          : currentVehicle === 'pejalan'
            ? 2.65
            : currentVehicle === 'perahu'
              ? 1.85
              : 2.35;
      const steerFactor =
        flying || isParachuting || currentVehicle === 'pejalan'
          ? 1
          : Math.abs(speed) > 0.15
            ? Math.sign(speed)
            : 1;
      yaw += input.steer * turnRate * steerFactor * safeDt;

      // Kontrol lampu sorot senja/malam (di pesawat diarahkan miring ke bawah menyinari danau/bukit)
      headlightSpot.intensity = input.headlightOn && currentVehicle !== 'pejalan' && !isParachuting ? (flying ? 4.4 : 3.2) : 0;
      headlightTarget.position.set(0, flying ? -1.4 : 0.02, flying ? -5.8 : -4.5);

      // 2. Akselerasi, gravitasi & aerodinamika pesawat / terjun payung vs darat/air
      if (flying) {
        if (Math.abs(climbCmd) > 0.05) {
          const targetPitch = climbCmd > 0 ? 0.52 : -0.62;
          planePitch += (targetPitch - planePitch) * Math.min(1, 3.8 * safeDt);
        } else {
          planePitch += (-0.025 - planePitch) * Math.min(1, 1.5 * safeDt);
        }

        const cruiseBase = 4.8;
        const maxAirspeed = input.boost ? 22.5 : 13.5;
        const minAirspeed = 2.0;
        let targetAirSpd = cruiseBase;
        if (input.forward > 0.05) {
          targetAirSpd = maxAirspeed;
        } else if (input.forward < -0.05) {
          targetAirSpd = minAirspeed;
        } else if (input.boost) {
          targetAirSpd = 16.8;
        }
        speed += (targetAirSpd - speed) * Math.min(1, 3.2 * safeDt);
        // Energi gravitasi saat menukik (menambah laju) vs mendaki tajam (mengurangi sedikit laju)
        speed += -Math.sin(planePitch) * (planePitch < 0 ? 7.6 : 3.2) * safeDt;
        speed = Math.max(1.6, Math.min(25.0, speed));
      } else if (isParachuting) {
        const glideBase = isParachuteOpen ? 3.2 : 3.8;
        const maxGlide = isParachuteOpen ? (input.boost ? 4.6 : 4.0) : 6.2;
        const minGlide = isParachuteOpen ? 1.2 : 2.0;
        let targetGlide = glideBase;
        if (input.forward > 0.05) targetGlide = maxGlide;
        else if (input.forward < -0.05 || input.brake) targetGlide = minGlide;
        speed += (targetGlide - speed) * Math.min(1, 3.6 * safeDt);
        planePitch = isParachuteOpen ? (input.forward > 0.1 ? -0.14 : input.forward < -0.1 ? 0.12 : 0) : -0.35;
      } else {
        planePitch *= Math.exp(-6 * safeDt);
        verticalVel = 0;
        const maxForward =
          currentVehicle === 'pejalan'
            ? 2.65 * (input.boost ? 1.55 : 1.0)
            : (currentVehicle === 'perahu' ? 4.8 : 5.4) * (input.boost ? 1.65 : 1.0);
        const maxReverse = currentVehicle === 'pejalan' ? -1.4 : -1.6;
        const accel = currentVehicle === 'pejalan' ? 12.5 : currentVehicle === 'perahu' ? 6.4 : 8.8;
        const drag = input.brake ? 14.0 : currentVehicle === 'pejalan' ? 9.5 : currentVehicle === 'perahu' ? 2.4 : 4.2;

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
      }

      // 3. Integrasi posisi pada bidang XZ (maju lokal = -Z)
      const fwdX = -Math.sin(yaw);
      const fwdZ = -Math.cos(yaw);
      const nextX = posX + fwdX * speed * safeDt;
      const nextZ = posZ + fwdZ * speed * safeDt;

      const wantOnFoot = Boolean(input.onFoot);
      const activeVehicleProbe: VehicleKind = flying
        ? 'pesawat'
        : isParachuting
          ? 'parasut'
          : currentVehicle;
      const preSurf = sampleExplorerSurface(nextX, nextZ, activeVehicleProbe, posY);
      const resolved = resolveCollisions(nextX, nextZ, activeVehicleProbe, preSurf.isBridgeDeck, envColliders);
      posX = resolved.x;
      posZ = resolved.z;

      const surf = sampleExplorerSurface(posX, posZ, activeVehicleProbe, posY);
      const keepAirborneGround =
        !flying &&
        !isParachuting &&
        (currentVehicle === 'motor' || currentVehicle === 'pejalan') &&
        motorJumpHeight > 0.14;

      let targetVehicle: VehicleKind;
      if (flying) {
        targetVehicle = 'pesawat';
      } else if (currentVehicle === 'pesawat' && posY > surf.y + 0.85) {
        // Keluar pesawat di ketinggian: langsung terjun bebas dan siap membuka parasut!
        targetVehicle = 'parasut';
      } else if (currentVehicle === 'parasut' && posY > surf.y + 0.12) {
        targetVehicle = 'parasut';
      } else if (keepAirborneGround) {
        targetVehicle = currentVehicle;
      } else if (surf.isWater) {
        targetVehicle = 'perahu';
      } else {
        targetVehicle = wantOnFoot ? 'pejalan' : 'motor';
      }

      const justTransformed = targetVehicle !== currentVehicle;

      if (justTransformed) {
        const prevVehicle = currentVehicle;
        currentVehicle = targetVehicle;
        if (targetVehicle === 'pesawat') {
          motorJumpHeight = 0;
          motorJumpVel = 0;
          isParachuteOpen = false;
          canopyOpenProgress = 0;
          respawnAnchor.x = posX;
          respawnAnchor.z = posZ;
          respawnAnchor.yaw = yaw;
          takeoffGraceTimer = 0.85;
          verticalVel = 2.6;
          planePitch = 0.16;
          speed = Math.max(speed, 5.2);
          splashTimer = 0;
          splashRing.visible = false;
          for (const d of droplets) d.mesh.visible = false;
        } else if (targetVehicle === 'parasut') {
          takeoffGraceTimer = 0;
          motorJumpHeight = 0;
          motorJumpVel = 0;
          isParachuteOpen = false;
          canopyOpenProgress = 0;
          verticalVel = Math.min(verticalVel, -1.2);
          speed = Math.max(2.4, Math.min(5.2, speed * 0.48));
        } else {
          takeoffGraceTimer = 0;
          isParachuteOpen = false;
          canopyOpenProgress = 0;
          if (prevVehicle === 'pesawat' || prevVehicle === 'parasut') {
            speed = Math.min(speed, 3.6);
            posY = surf.y;
            verticalVel = 0;
          }
          if (prevVehicle === 'motor' && targetVehicle === 'pejalan') {
            // Parkirkan sepeda motor tepat di tempat pengguna turun berjalan kaki
            parkedMotorPos.x = posX;
            parkedMotorPos.z = posZ;
            parkedMotorPos.y = surf.y;
            parkedMotorPos.yaw = yaw;
            parkedMotorGroup.position.set(parkedMotorPos.x, parkedMotorPos.y, parkedMotorPos.z);
            parkedMotorGroup.rotation.set(0, parkedMotorPos.yaw, 0);
          }
          if (targetVehicle === 'perahu') {
            motorJumpHeight = 0;
            motorJumpVel = 0;
          }
          triggerSplash(posX, surf.y, posZ, targetVehicle === 'perahu');
        }
      }

      // 4. Fisika vertikal: Gravitasi & Gaya Angkat Pesawat vs Terjun Payung vs Loncat Darat/Air
      const maxFlightCeilingY = 36.0;
      let justCrashed = false;
      let justJumped = false;

      if (currentVehicle === 'pesawat') {
        motorJumpHeight = 0;
        motorJumpVel = 0;
        if (takeoffGraceTimer > 0) {
          takeoffGraceTimer = Math.max(0, takeoffGraceTimer - safeDt);
          const takeoffVert = Math.max(1.85, climbCmd * 4.8);
          verticalVel += (takeoffVert - verticalVel) * Math.min(1, 6.5 * safeDt);
          posY = Math.min(maxFlightCeilingY, posY + verticalVel * safeDt);
          if (posY < surf.y + 0.28) {
            posY = surf.y + 0.28;
          }
        } else {
          const climbLift = Math.sin(planePitch) * speed * 0.78;
          const stallDrop = Math.max(0, 1 - speed / 4.2) * 3.4;
          const baseGravitySink = 0.28;
          const targetVert = Math.max(-9.0, Math.min(8.5, climbLift - stallDrop - baseGravitySink));
          verticalVel += (targetVert - verticalVel) * Math.min(1, 5.2 * safeDt);
          posY = Math.min(maxFlightCeilingY, posY + verticalVel * safeDt);

          // Deteksi tabrakan pesawat dengan gunung, daratan, air Danau Toba, bangunan adat, atau pepohonan
          const hitTerrain = posY <= surf.y + 0.18;
          const hitLandmark =
            posY <= surf.y + 0.85 &&
            LANDMARK_WORLD_CORES.some(
              (c) => c.radius > 0 && Math.hypot(posX - c.x, posZ - c.z) < c.radius * 0.85,
            );
          const hitEnvProp =
            posY <= surf.y + 0.62 &&
            envColliders.some((col) => Math.hypot(posX - col.x, posZ - col.z) < col.radius + 0.2);

          if (hitTerrain || hitLandmark || hitEnvProp) {
            const impactY = Math.max(posY, surf.y + 0.18);
            triggerExplosion(posX, impactY, posZ);
            justCrashed = true;
            planeGroup.visible = false;
            for (const rb of wingRibbons) {
              rb.history.length = 0;
              rb.mesh.visible = false;
            }
            lastTelemetry = {
              x: posX,
              y: impactY,
              z: posZ,
              yaw,
              speedKmh: 0,
              elevationMeters: Math.round(WATER_LEVEL_M + impactY / ELEV_SCALE),
              vehicle: currentVehicle,
              isBridgeDeck: false,
              waterBody: surf.waterBody,
              justTransformed: false,
              crashed: true,
              justCrashed: true,
              justRespawned: false,
            };
            return lastTelemetry;
          }
        }
      } else if (currentVehicle === 'parasut') {
        motorJumpHeight = 0;
        motorJumpVel = 0;
        if (!isParachuteOpen && (input.jump || posY <= surf.y + 3.4)) {
          isParachuteOpen = true;
          justJumped = true;
        }
        const targetSink = isParachuteOpen
          ? input.forward < -0.05 || input.brake
            ? -0.82
            : input.boost
              ? -2.2
              : -1.35
          : input.forward > 0.1
            ? -7.6
            : -5.4;
        verticalVel += (targetSink - verticalVel) * Math.min(1, (isParachuteOpen ? 6.5 : 3.2) * safeDt);
        posY = Math.max(surf.y, posY + verticalVel * safeDt);
      } else {
        posY += (surf.y - posY) * Math.min(1, 16 * safeDt);
        if (currentVehicle === 'motor' || currentVehicle === 'pejalan') {
          if (input.jump && motorJumpHeight <= 0.002 && motorJumpVel <= 0) {
            const jumpBoost = currentVehicle === 'pejalan' ? (input.boost ? 3.1 : 2.55) : input.boost ? 4.05 : 3.35;
            motorJumpVel = jumpBoost;
            justJumped = true;
            if (!reducedMotion) {
              for (let i = 0; i < 6; i++) {
                const ang = (i / 6) * Math.PI * 2;
                spawnSmokePuff(
                  'dust',
                  posX - fwdX * 0.16 + Math.cos(ang) * 0.06,
                  surf.y + 0.05,
                  posZ - fwdZ * 0.16 + Math.sin(ang) * 0.06,
                  Math.cos(ang) * 0.55 - fwdX * 0.25,
                  0.45 + (i % 3) * 0.12,
                  Math.sin(ang) * 0.55 - fwdZ * 0.25,
                  0.58,
                  0.55,
                  1.95,
                  0.42,
                  '#C4AE8A',
                );
              }
            }
          }
          if (motorJumpHeight > 0 || motorJumpVel > 0) {
            motorJumpVel -= 11.4 * safeDt;
            motorJumpHeight += motorJumpVel * safeDt;
            if (motorJumpHeight <= 0) {
              motorJumpHeight = 0;
              if (motorJumpVel < -1.1) {
                motorJumpSquash = 1.0;
                if (!reducedMotion && currentVehicle === 'motor') {
                  for (let i = 0; i < 6; i++) {
                    const ang = (i / 6) * Math.PI * 2 + 0.25;
                    spawnSmokePuff(
                      'dust',
                      posX + Math.cos(ang) * 0.09,
                      surf.y + 0.04,
                      posZ + Math.sin(ang) * 0.09,
                      Math.cos(ang) * 0.72,
                      0.35 + (i % 2) * 0.15,
                      Math.sin(ang) * 0.72,
                      0.65,
                      0.65,
                      2.25,
                      0.46,
                      '#B8A27F',
                    );
                  }
                }
              }
              motorJumpVel = 0;
            }
          }
          motorJumpSquash = Math.max(0, motorJumpSquash - safeDt * 4.8);
        } else {
          motorJumpHeight = 0;
          motorJumpVel = 0;
          motorJumpSquash = 0;
        }
      }

      const bobOffset =
        currentVehicle === 'perahu' && !reducedMotion
          ? surf.waterBody === 'barus-ocean'
            ? Math.sin(elapsedTime * 1.9) * 0.036 + Math.cos(elapsedTime * 1.15) * 0.018
            : surf.waterBody === 'sidihoni'
              ? Math.sin(elapsedTime * 2.1) * 0.009
              : Math.sin(elapsedTime * 2.5) * 0.018 + Math.cos(elapsedTime * 1.7) * 0.008
          : currentVehicle === 'pesawat' && !reducedMotion
            ? Math.sin(elapsedTime * 2.0) * 0.016
            : 0;
      const hopArc =
        splashTimer > 0 && !reducedMotion ? Math.sin((splashTimer / 0.55) * Math.PI) * 0.11 : 0;
      const squashDip = motorJumpSquash > 0 ? Math.sin(motorJumpSquash * Math.PI) * 0.032 : 0;

      root.position.set(posX, posY + bobOffset + hopArc + motorJumpHeight - squashDip, posZ);
      root.rotation.set(0, yaw, 0);

      // 5. Kemiringan lereng geologi (darat/air), pose tegak pejalan/parasut, atau banking pesawat
      if (currentVehicle === 'pesawat') {
        const planeBank = Math.max(
          -0.58,
          Math.min(0.58, input.steer * 0.46 + Math.max(-0.2, Math.min(0.2, input.lookDeltaYaw * 12))),
        );
        const airMicroRoll = !reducedMotion ? Math.sin(elapsedTime * 1.6) * 0.02 : 0;
        tiltPivot.rotation.set(planePitch, 0, planeBank + airMicroRoll);
      } else if (currentVehicle === 'parasut') {
        const chuteBank = Math.max(-0.34, Math.min(0.34, input.steer * 0.28));
        const chuteSway = isParachuteOpen && !reducedMotion ? Math.sin(elapsedTime * 1.9) * 0.035 : 0;
        tiltPivot.rotation.set(planePitch, 0, chuteBank + chuteSway);
      } else if (currentVehicle === 'pejalan') {
        const walkLean = Math.min(0.08, Math.abs(speed) * 0.024) * (speed >= 0 ? -1 : 0.35);
        tiltPivot.rotation.set(walkLean, 0, 0);
      } else {
        smoothedNormal.lerp(surf.normal, Math.min(1, 11 * safeDt)).normalize();
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);
        const pitchSlope = Math.asin(
          Math.max(-0.55, Math.min(0.55, -(smoothedNormal.x * fwdX + smoothedNormal.z * fwdZ))),
        );
        const rollSlope = Math.asin(
          Math.max(-0.45, Math.min(0.45, smoothedNormal.x * rightX + smoothedNormal.z * rightZ)),
        );
        const jumpWheelie =
          currentVehicle === 'motor' && motorJumpHeight > 0.01
            ? Math.max(-0.24, Math.min(0.34, motorJumpVel * 0.088))
            : 0;
        const turnBank = input.steer * Math.min(1, Math.abs(speed) / 3.2) * (currentVehicle === 'perahu' ? 0.14 : 0.24);
        const waveRoll =
          currentVehicle === 'perahu' && !reducedMotion
            ? surf.waterBody === 'barus-ocean'
              ? Math.sin(elapsedTime * 1.75) * 0.068
              : surf.waterBody === 'sidihoni'
                ? Math.sin(elapsedTime * 1.8) * 0.016
                : Math.sin(elapsedTime * 2.1) * 0.035
            : 0;

        tiltPivot.rotation.set(-pitchSlope + jumpWheelie, 0, rollSlope + turnBank + waveRoll);
      }

      // 6. Animasi Transisi Morph (Jalan Kaki <-> Motor <-> Perahu Solu <-> Pesawat <-> Parasut)
      const morphStep = reducedMotion ? 1 : Math.min(1, 7.5 * safeDt);
      if (currentVehicle === 'motor' || currentVehicle === 'perahu') {
        const boatTarget = currentVehicle === 'perahu' ? 1 : 0;
        morphProgress += (boatTarget - morphProgress) * morphStep;
        if (Math.abs(morphProgress - boatTarget) < 0.005) morphProgress = boatTarget;
      } else {
        morphProgress += (0 - morphProgress) * morphStep;
      }

      const planeTarget = currentVehicle === 'pesawat' ? 1 : 0;
      planeWeight += (planeTarget - planeWeight) * morphStep;
      if (Math.abs(planeWeight - planeTarget) < 0.005) planeWeight = planeTarget;

      const walkTarget = currentVehicle === 'pejalan' ? 1 : 0;
      walkWeight += (walkTarget - walkWeight) * morphStep;
      if (Math.abs(walkWeight - walkTarget) < 0.005) walkWeight = walkTarget;

      const chuteTarget = currentVehicle === 'parasut' ? 1 : 0;
      parachuteWeight += (chuteTarget - parachuteWeight) * morphStep;
      if (Math.abs(parachuteWeight - chuteTarget) < 0.005) parachuteWeight = chuteTarget;

      const canopyTarget = currentVehicle === 'parasut' && isParachuteOpen ? 1 : 0;
      canopyOpenProgress += (canopyTarget - canopyOpenProgress) * Math.min(1, 7.2 * safeDt);
      if (Math.abs(canopyOpenProgress - canopyTarget) < 0.005) canopyOpenProgress = canopyTarget;

      const onVehicleFactor = Math.max(0, 1 - walkWeight) * Math.max(0, 1 - parachuteWeight);
      const motorScale = Math.max(0.001, (1 - planeWeight) * (1 - morphProgress) * onVehicleFactor);
      const boatScale = Math.max(0.001, (1 - planeWeight) * morphProgress * onVehicleFactor);
      const planeScale = Math.max(0.001, planeWeight);

      motorGroup.scale.setScalar(motorScale);
      motorGroup.visible = motorScale > 0.015;
      boatGroup.scale.setScalar(boatScale);
      boatGroup.visible = boatScale > 0.015;
      planeGroup.scale.setScalar(planeScale);
      planeGroup.visible = planeScale > 0.015;

      const canopyScale = Math.max(0.001, canopyOpenProgress);
      parachuteGroup.scale.setScalar(canopyScale);
      parachuteGroup.visible = canopyScale > 0.015;

      // Motor terparkir tetap terlihat saat penjelajah berjalan kaki / terjun payung / berperahu
      parkedMotorGroup.visible = currentVehicle !== 'motor' && currentVehicle !== 'pesawat';

      // Sesuaikan posisi & animasi langkah kaki / lengan saat berjalan kaki vs duduk di kendaraan vs terjun payung
      const groundRiderScale = Math.max(0.001, 1 - planeWeight * 0.92);
      riderGroup.scale.setScalar(groundRiderScale);
      riderGroup.visible = planeWeight < 0.55;

      const spdMag = Math.abs(speed);
      const strideAmp = Math.min(1, spdMag / 2.2);
      if (walkWeight > 0.05 && spdMag > 0.08) {
        walkPhase += (5.2 + spdMag * 3.8) * safeDt;
      }
      const strideBob = walkWeight * Math.abs(Math.sin(walkPhase)) * 0.018 * strideAmp;
      const seatedY = 0.23 * (1 - morphProgress) + 0.165 * morphProgress;
      riderGroup.position.y =
        seatedY * (1 - walkWeight) * (1 - parachuteWeight) +
        (0.114 + strideBob) * walkWeight +
        0.22 * parachuteWeight;
      riderGroup.position.z = 0.085 * (1 - walkWeight) * (1 - parachuteWeight);
      riderGroup.rotation.y = Math.sin(walkPhase) * 0.065 * strideAmp * walkWeight;
      headGroup.rotation.y = -riderGroup.rotation.y * 0.7;

      const standFactor = Math.max(walkWeight, parachuteWeight);
      const seatedLegX = -0.58 * (1 - standFactor);
      const walkDir = speed >= -0.05 ? 1 : -1;
      const walkSwing = Math.sin(walkPhase) * 0.56 * strideAmp * walkWeight * walkDir;
      const chuteLegTuck = -0.22 * parachuteWeight * (1 - canopyOpenProgress * 0.4);
      legLeft.rotation.x = seatedLegX + walkSwing + chuteLegTuck;
      legRight.rotation.x = seatedLegX - walkSwing + chuteLegTuck;
      legLeft.rotation.z = (-0.18 * (1 - morphProgress) - 0.08 * morphProgress) * (1 - standFactor) - 0.035 * standFactor;
      legRight.rotation.z = (0.18 * (1 - morphProgress) + 0.08 * morphProgress) * (1 - standFactor) + 0.035 * standFactor;

      // 7. Animasi bagian bergerak (roda motor, baling & dayung perahu, baling pesawat, syal ulos)
      wheelAngle -= (speed * safeDt) / 0.085;
      frontWheel.rotation.x = wheelAngle;
      rearWheel.rotation.x = wheelAngle;
      frontForkGroup.rotation.y = input.steer * 0.42;

      propBlade.rotation.z += (2.5 + Math.abs(speed) * 4.5) * safeDt;
      rudderGroup.rotation.y = -input.steer * 0.45;
      prowPennant.rotation.y = Math.PI / 2 + Math.sin(elapsedTime * 5.2 + Math.abs(speed)) * 0.22;

      const isPlaneFpp = viewMode === 'fpp' && planeWeight >= 0.72;
      planeExteriorGroup.visible = !isPlaneFpp;
      planeFppCockpitGroup.visible = isPlaneFpp;

      propAngle += (16 + Math.abs(speed) * 2.4) * safeDt;
      planePropGroup.rotation.z = propAngle;
      planePropGroup.visible = planeScale > 0.1 && !isPlaneFpp;
      fppSpinnerCone.rotation.z = propAngle;

      // Kayuhan elips realistis: jangkau ke depan -> celup bilah ke air -> tarik kuat ke belakang -> angkat bilah
      if (spdMag > 0.12 && morphProgress > 0.45) {
        const strokeDir = speed >= -0.05 ? 1 : -1;
        oarPhase += (2.6 + spdMag * 2.05) * strokeDir * safeDt;
        const leftAmp = Math.max(0.35, 1 - input.steer * 0.32);
        const rightAmp = Math.max(0.35, 1 + input.steer * 0.32);
        const sweep = -Math.sin(oarPhase);
        const dip = Math.cos(oarPhase);
        paddleLeft.rotation.x = sweep * 0.5 * leftAmp;
        paddleRight.rotation.x = sweep * 0.5 * rightAmp;
        paddleLeft.rotation.z = -(dip < 0 ? -dip * 0.26 : -dip * 0.1);
        paddleRight.rotation.z = dip < 0 ? -dip * 0.26 : -dip * 0.1;
      } else {
        const idleWave = Math.sin(elapsedTime * 1.65) * 0.04;
        paddleLeft.rotation.x += (idleWave - paddleLeft.rotation.x) * Math.min(1, 6 * safeDt);
        paddleRight.rotation.x += (idleWave - paddleRight.rotation.x) * Math.min(1, 6 * safeDt);
        paddleLeft.rotation.z += (-0.04 - paddleLeft.rotation.z) * Math.min(1, 6 * safeDt);
        paddleRight.rotation.z += (0.04 - paddleRight.rotation.z) * Math.min(1, 6 * safeDt);
      }

      scarfTail.rotation.x = 0.65 + Math.min(0.65, spdMag * 0.14) + Math.sin(elapsedTime * 7.5) * 0.14;
      const boatArmPull = morphProgress > 0.5 && spdMag > 0.12 ? -Math.sin(oarPhase) * 0.16 : 0;
      const seatedArmX = 1.05 + boatArmPull;
      const walkArmSwing = Math.sin(walkPhase) * 0.48 * strideAmp * walkWeight * walkDir;
      const chuteArmX = isParachuteOpen ? 2.55 : 0.95;
      armLeft.rotation.y = input.steer * 0.22 * (1 - standFactor);
      armRight.rotation.y = input.steer * 0.22 * (1 - standFactor);
      armLeft.rotation.x =
        seatedArmX * (1 - standFactor) - walkArmSwing + chuteArmX * parachuteWeight;
      armRight.rotation.x =
        seatedArmX * (1 - standFactor) + walkArmSwing + chuteArmX * parachuteWeight;
      armLeft.rotation.z =
        0.16 * (1 - standFactor) - 0.08 * walkWeight - (isParachuteOpen ? 0.22 : 0.45) * parachuteWeight;
      armRight.rotation.z =
        -0.16 * (1 - standFactor) + 0.08 * walkWeight + (isParachuteOpen ? 0.22 : 0.45) * parachuteWeight;

      // Visibilitas kepala hanya di TPP agar FPP murni melihat ke depan lewat setang / haluan / kokpit
      headGroup.visible = viewMode === 'tpp' && planeWeight < 0.55;

      // 8. VFX Percikan Transformasi, Asap Realistis Motor/Perahu, Ombak V & Contrail Pesawat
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

      // Emisi asap knalpot motor & debu ban, atau uap knalpot tempel & percikan dayung perahu
      if (!reducedMotion && currentVehicle !== 'pesawat') {
        if (currentVehicle === 'motor' && motorScale > 0.4) {
          const throttleRatio = Math.min(1, spdMag / 5.4);
          const exhaustRate = 4.5 + throttleRatio * 15.0 + (input.boost ? 5.0 : 0);
          exhaustSpawnAccum += safeDt * exhaustRate;
          if (exhaustSpawnAccum >= 1) {
            exhaustSpawnAccum = 0;
            tmpTipLocal
              .set(0.055, 0.108, 0.265)
              .applyEuler(tiltPivot.rotation)
              .applyAxisAngle(upAxisVec, yaw)
              .add(root.position);
            const jitter = ((smokeCursor % 5) - 2) * 0.04;
            spawnSmokePuff(
              'exhaust',
              tmpTipLocal.x,
              tmpTipLocal.y,
              tmpTipLocal.z,
              -fwdX * (0.45 + throttleRatio * 0.85) + jitter,
              0.36 + throttleRatio * 0.24,
              -fwdZ * (0.45 + throttleRatio * 0.85) - jitter,
              0.72 + throttleRatio * 0.35,
              0.32 + throttleRatio * 0.12,
              1.45 + throttleRatio * 0.65,
              0.24 + throttleRatio * 0.18,
              throttleRatio > 0.65 ? '#B8B5AF' : '#DCDAD4',
            );
          }

          if (spdMag > 0.75 && !surf.isBridgeDeck && motorJumpHeight < 0.06) {
            dustSpawnAccum += safeDt * (5 + throttleRatio * 10);
            if (dustSpawnAccum >= 1) {
              dustSpawnAccum = 0;
              spawnSmokePuff(
                'dust',
                posX - fwdX * 0.24 + ((smokeCursor % 3) - 1) * 0.04,
                surf.y + 0.045,
                posZ - fwdZ * 0.24 + (((smokeCursor + 1) % 3) - 1) * 0.04,
                -fwdX * 0.28 + ((smokeCursor % 5) - 2) * 0.05,
                0.18 + throttleRatio * 0.16,
                -fwdZ * 0.28,
                0.55,
                0.42,
                1.55,
                0.34,
                '#BDA783',
              );
            }
          }
        } else if (currentVehicle === 'perahu' && boatScale > 0.4) {
          const throttleRatio = Math.min(1, spdMag / 4.8);
          const steamRate = spdMag > 0.25 ? 4.5 + throttleRatio * 11.0 : 2.0;
          exhaustSpawnAccum += safeDt * steamRate;
          if (exhaustSpawnAccum >= 1) {
            exhaustSpawnAccum = 0;
            tmpTipLocal
              .set(0, 0.125, 0.44)
              .applyEuler(tiltPivot.rotation)
              .applyAxisAngle(upAxisVec, yaw)
              .add(root.position);
            spawnSmokePuff(
              'boatSteam',
              tmpTipLocal.x,
              tmpTipLocal.y,
              tmpTipLocal.z,
              -fwdX * (0.3 + throttleRatio * 0.55) + ((smokeCursor % 3) - 1) * 0.04,
              0.28 + throttleRatio * 0.2,
              -fwdZ * (0.3 + throttleRatio * 0.55),
              0.85,
              0.3,
              1.48,
              0.2 + throttleRatio * 0.16,
              '#DFEDF2',
            );
          }

          if (spdMag > 0.5) {
            spraySpawnAccum += safeDt * (6 + throttleRatio * 10);
            if (spraySpawnAccum >= 1) {
              spraySpawnAccum = 0;
              const sideSign = smokeCursor % 2 === 0 ? -1 : 1;
              tmpTipLocal
                .set(sideSign * 0.21, 0.03, 0.08)
                .applyEuler(tiltPivot.rotation)
                .applyAxisAngle(upAxisVec, yaw)
                .add(root.position);
              spawnSmokePuff(
                'spray',
                tmpTipLocal.x,
                posY + 0.04,
                tmpTipLocal.z,
                -fwdX * 0.38 + sideSign * Math.cos(yaw) * 0.22,
                0.22 + throttleRatio * 0.15,
                -fwdZ * 0.38 - sideSign * Math.sin(yaw) * 0.22,
                0.42,
                0.35,
                1.22,
                0.42,
                '#E9FBFF',
              );
            }
          }
        }
      }

      for (const s of smokePool) {
        if (!s.mesh.visible) continue;
        s.age += safeDt;
        const p = s.age / s.life;
        if (p >= 1) {
          s.mesh.visible = false;
          continue;
        }
        s.vel.multiplyScalar(Math.exp(-(s.kind === 'spray' ? 3.2 : 1.6) * safeDt));
        if (s.kind === 'spray') {
          s.vel.y -= 1.35 * safeDt;
        }
        s.mesh.position.addScaledVector(s.vel, safeDt);
        const curScale = s.baseScale + (s.endScale - s.baseScale) * Math.pow(p, 0.72);
        s.mesh.scale.setScalar(curScale);
        const fadeIn = Math.min(1, p * 4.5);
        const fadeOut = Math.pow(1 - p, 1.35);
        s.mat.uniforms.uOpacity.value = s.maxOpacity * fadeIn * fadeOut;
      }

      // Pita ombak huruf V kontinu di kanan-kiri haluan Perahu Solu
      const showBoatWake =
        !reducedMotion &&
        currentVehicle === 'perahu' &&
        boatScale > 0.45 &&
        spdMag > 0.35;

      if (showBoatWake) {
        boatWakeMat.uniforms.uOpacity.value = 0.46 * Math.min(1, spdMag / 3.8);
        const rightX = Math.cos(yaw);
        const rightZ = -Math.sin(yaw);
        for (const wb of boatWakeRibbons) {
          tmpTipLocal
            .set(wb.side * 0.115 * boatScale, 0.015, 0.12 * boatScale)
            .applyEuler(tiltPivot.rotation)
            .applyAxisAngle(upAxisVec, yaw)
            .add(root.position);
          const wx = tmpTipLocal.x;
          const wy = posY + 0.016;
          const wz = tmpTipLocal.z;
          const curPt = { x: wx, y: wy, z: wz, rx: rightX, rz: rightZ };

          if (wb.history.length === 0) {
            wb.history.push(curPt, { ...curPt });
          } else {
            wb.history[0] = curPt;
            const prev = wb.history[1];
            const dist = Math.hypot(wx - prev.x, wz - prev.z);
            if (dist >= 0.09) {
              wb.history.unshift({ ...curPt });
              if (wb.history.length > WAKE_POINTS) {
                wb.history.length = WAKE_POINTS;
              }
            }
          }

          for (let i = 1; i < wb.history.length; i++) {
            wb.history[i].x += wb.side * wb.history[i].rx * 0.16 * safeDt;
            wb.history[i].z += wb.side * wb.history[i].rz * 0.16 * safeDt;
          }

          const count = wb.history.length;
          const uvAttr = wb.geo.getAttribute('uv') as THREE.BufferAttribute;
          const uvsArr = uvAttr.array as Float32Array;
          const posAttr = wb.geo.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < count; i++) {
            const t = count > 1 ? i / (count - 1) : 0;
            const pt = wb.history[i];
            const halfW = (0.025 + t * 0.09) * boatScale;
            const pIdx = i * 6;
            wb.positions[pIdx] = pt.x - pt.rx * halfW;
            wb.positions[pIdx + 1] = pt.y;
            wb.positions[pIdx + 2] = pt.z - pt.rz * halfW;
            wb.positions[pIdx + 3] = pt.x + pt.rx * halfW;
            wb.positions[pIdx + 4] = pt.y;
            wb.positions[pIdx + 5] = pt.z + pt.rz * halfW;

            const uIdx = i * 4;
            uvsArr[uIdx] = t;
            uvsArr[uIdx + 1] = 0;
            uvsArr[uIdx + 2] = t;
            uvsArr[uIdx + 3] = 1;
          }
          posAttr.needsUpdate = true;
          uvAttr.needsUpdate = true;
          wb.geo.setDrawRange(0, Math.max(0, (count - 1) * 6));
          wb.mesh.visible = count >= 2;
        }
      } else {
        for (const wb of boatWakeRibbons) {
          if (wb.history.length > 0) {
            wb.history.length = 0;
            wb.mesh.visible = false;
          }
        }
      }

      // Pita uap contrail kontinu di kedua ujung sayap pesawat (smooth feathered ribbon)
      const showWingRibbons =
        !reducedMotion &&
        currentVehicle === 'pesawat' &&
        planeScale > 0.55 &&
        Math.abs(speed) > 1.0 &&
        viewMode === 'tpp';

      if (showWingRibbons) {
        contrailRibbonMat.uniforms.uOpacity.value = 0.5 * Math.min(1, Math.abs(speed) / 5.5);
        tmpRightLocal.set(1, 0, 0).applyEuler(tiltPivot.rotation).applyAxisAngle(upAxisVec, yaw).normalize();
        const rx = tmpRightLocal.x;
        const ry = tmpRightLocal.y;
        const rz = tmpRightLocal.z;

        for (const rb of wingRibbons) {
          tmpTipLocal
            .set(rb.side * 0.61 * planeScale, 0.458 * planeScale, 0.08 * planeScale)
            .applyEuler(tiltPivot.rotation)
            .applyAxisAngle(upAxisVec, yaw)
            .add(root.position);

          const curPt = { x: tmpTipLocal.x, y: tmpTipLocal.y, z: tmpTipLocal.z, rx, ry, rz };
          if (rb.history.length === 0) {
            rb.history.push(curPt, { ...curPt });
          } else {
            rb.history[0] = curPt;
            const prev = rb.history[1];
            const dist = Math.hypot(curPt.x - prev.x, curPt.y - prev.y, curPt.z - prev.z);
            if (dist >= 0.13) {
              rb.history.unshift({ ...curPt });
              if (rb.history.length > RIBBON_POINTS) {
                rb.history.length = RIBBON_POINTS;
              }
            }
          }

          for (let i = 1; i < rb.history.length; i++) {
            rb.history[i].y += 0.015 * safeDt;
          }

          const count = rb.history.length;
          const uvAttr = rb.geo.getAttribute('uv') as THREE.BufferAttribute;
          const uvsArr = uvAttr.array as Float32Array;
          const posAttr = rb.geo.getAttribute('position') as THREE.BufferAttribute;

          for (let i = 0; i < count; i++) {
            const t = count > 1 ? i / (count - 1) : 0;
            const pt = rb.history[i];
            const halfW = (0.026 + t * 0.048) * planeScale;
            const pIdx = i * 6;
            rb.positions[pIdx] = pt.x - pt.rx * halfW;
            rb.positions[pIdx + 1] = pt.y - pt.ry * halfW;
            rb.positions[pIdx + 2] = pt.z - pt.rz * halfW;
            rb.positions[pIdx + 3] = pt.x + pt.rx * halfW;
            rb.positions[pIdx + 4] = pt.y + pt.ry * halfW;
            rb.positions[pIdx + 5] = pt.z + pt.rz * halfW;

            const uIdx = i * 4;
            uvsArr[uIdx] = t;
            uvsArr[uIdx + 1] = 0;
            uvsArr[uIdx + 2] = t;
            uvsArr[uIdx + 3] = 1;
          }

          posAttr.needsUpdate = true;
          uvAttr.needsUpdate = true;
          rb.geo.setDrawRange(0, Math.max(0, (count - 1) * 6));
          rb.mesh.visible = count >= 2;
        }
      } else {
        for (const rb of wingRibbons) {
          if (rb.history.length > 0) {
            rb.history.length = 0;
            rb.mesh.visible = false;
          }
        }
      }

      // 9. Penempatan Kamera FPS/FPP dan TPP
      if (viewMode === 'fpp') {
        const cockpitY =
          currentVehicle === 'pesawat'
            ? 0.425
            : currentVehicle === 'pejalan' || currentVehicle === 'parasut'
              ? 0.36
              : 0.425 * (1 - morphProgress) + 0.365 * morphProgress;
        const cockpitZ =
          currentVehicle === 'pesawat'
            ? -0.06
            : currentVehicle === 'pejalan' || currentVehicle === 'parasut'
              ? 0.02
              : 0.075 * (1 - morphProgress) + 0.04 * morphProgress;
        const seatEyeLocal = new THREE.Vector3(0, cockpitY, cockpitZ);
        seatEyeLocal.applyEuler(tiltPivot.rotation);
        seatEyeLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw);

        const eyePos = new THREE.Vector3(posX, posY + bobOffset + hopArc + motorJumpHeight - squashDip, posZ).add(seatEyeLocal);
        const effPitch =
          currentVehicle === 'pesawat'
            ? Math.max(-0.55, Math.min(0.68, camPitch + tiltPivot.rotation.x))
            : camPitch;
        const cosPitch = Math.cos(effPitch);
        const lookDir = new THREE.Vector3(
          -Math.sin(yaw) * cosPitch,
          Math.sin(effPitch),
          -Math.cos(yaw) * cosPitch,
        );
        camera.position.copy(eyePos);
        camera.lookAt(eyePos.clone().add(lookDir));
      } else {
        // TPP: Kamera kejar halus di belakang kendaraan / pejalan / parasut
        const chaseDist =
          currentVehicle === 'pesawat'
            ? 2.55
            : currentVehicle === 'parasut'
              ? 2.25
              : currentVehicle === 'perahu'
                ? 1.85
                : currentVehicle === 'pejalan'
                  ? 1.35
                  : 1.55;
        const baseCamH =
          currentVehicle === 'pesawat'
            ? 0.88
            : currentVehicle === 'parasut'
              ? 0.65
              : currentVehicle === 'pejalan'
                ? 0.58
                : 0.72;
        const pitchAdj = -camPitch;
        const camHeight = Math.max(0.28, baseCamH + Math.sin(Math.max(-0.2, pitchAdj)) * 1.15);
        const backDist = chaseDist * Math.max(0.6, Math.cos(Math.max(-0.2, pitchAdj)));

        const desiredCamPos = new THREE.Vector3(
          posX - fwdX * backDist,
          posY + camHeight + bobOffset * 0.4 + motorJumpHeight * 0.65,
          posZ - fwdZ * backDist,
        );
        for (const frac of [0.55, 0.82, 1.0]) {
          const sx = posX - fwdX * backDist * frac;
          const sz = posZ - fwdZ * backDist * frac;
          const sampleSurf = sampleExplorerSurface(sx, sz, 'motor', posY + camHeight);
          const minY = sampleSurf.y + 0.28;
          if (desiredCamPos.y < minY) {
            desiredCamPos.y = minY;
          }
        }

        const lookFwdDist = currentVehicle === 'pesawat' ? 0.95 : 0.42;
        const desiredLook = new THREE.Vector3(
          posX + fwdX * lookFwdDist,
          posY + 0.3 + Math.sin(camPitch) * 0.45,
          posZ + fwdZ * lookFwdDist,
        );

        if (!camInitialized || reducedMotion) {
          smoothedCamPos.copy(desiredCamPos);
          smoothedCamLook.copy(desiredLook);
          camInitialized = true;
        } else {
          const followAlpha = 1 - Math.exp(-(currentVehicle === 'pesawat' ? 8.5 : 10.5) * safeDt);
          smoothedCamPos.lerp(desiredCamPos, followAlpha);
          smoothedCamLook.lerp(desiredLook, followAlpha);
        }
        camera.position.copy(smoothedCamPos);
        camera.lookAt(smoothedCamLook);
      }

      const displayElevationMeters =
        currentVehicle === 'pesawat' || currentVehicle === 'parasut'
          ? Math.round(WATER_LEVEL_M + posY / ELEV_SCALE)
          : surf.elevationMeters;
      const motorDistWorld = Math.hypot(posX - parkedMotorPos.x, posZ - parkedMotorPos.z);

      lastTelemetry = {
        x: posX,
        y: posY,
        z: posZ,
        yaw,
        speedKmh: Math.round(Math.abs(speed) * 14),
        elevationMeters: displayElevationMeters,
        vehicle: currentVehicle,
        isBridgeDeck: surf.isBridgeDeck,
        waterBody: surf.waterBody,
        justTransformed,
        crashed: false,
        justCrashed,
        justRespawned: false,
        justJumped,
        parachuteOpen: currentVehicle === 'parasut' ? isParachuteOpen : false,
        nearMotor: motorDistWorld <= 2.4,
        motorDistanceM: Math.round(motorDistWorld * 35),
      };
      return lastTelemetry;
    },
  };
}
