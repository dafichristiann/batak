import * as THREE from 'three';
import {
  LANDMARK_COORDS,
  WATER_LEVEL_M,
  lngLatToWorld,
  sampleTobaElevationMeters,
  worldToHeightY,
} from './toba-geology';

export type QuadrupedSpecies = 'horbo' | 'hoda' | 'rusa';
export type BirdSpecies = 'elang' | 'kuntul';

interface RoamingAnimalState {
  group: THREE.Group;
  legs: THREE.Object3D[]; // [FL, FR, BL, BR]
  head?: THREE.Object3D;
  tail?: THREE.Object3D;
  loopPoints: THREE.Vector3[];
  speed: number; // loops per second
  phase: number;
  gaitFreq: number;
  baseHeadPitch: number;
}

interface FlyingBirdState {
  group: THREE.Group;
  leftWing: THREE.Object3D;
  rightWing: THREE.Object3D;
  center: THREE.Vector3;
  rx: number;
  rz: number;
  altAmplitude: number;
  speed: number; // radians per second (sign determines CW/CCW)
  phase: number;
  flapFreq: number;
  isSoaring: boolean;
}

export interface TobaFaunaRig {
  group: THREE.Group;
  animalCount: number;
  birdCount: number;
  landPathMinY: number;
  update: (elapsedTime: number) => void;
}

interface FaunaMaterials {
  horboSkin: THREE.MeshStandardMaterial;
  horboHorn: THREE.MeshStandardMaterial;
  hodaBay: THREE.MeshStandardMaterial;
  hodaDun: THREE.MeshStandardMaterial;
  hodaMane: THREE.MeshStandardMaterial;
  rusaCoat: THREE.MeshStandardMaterial;
  cream: THREE.MeshStandardMaterial;
  antler: THREE.MeshStandardMaterial;
  elangRufous: THREE.MeshStandardMaterial;
  elangDark: THREE.MeshStandardMaterial;
  egretWhite: THREE.MeshStandardMaterial;
  beakGold: THREE.MeshStandardMaterial;
}

function createFaunaMaterials(): FaunaMaterials {
  return {
    horboSkin: new THREE.MeshStandardMaterial({ color: '#2E2B2A', roughness: 0.85 }),
    horboHorn: new THREE.MeshStandardMaterial({ color: '#4B443E', roughness: 0.65 }),
    hodaBay: new THREE.MeshStandardMaterial({ color: '#7A4226', roughness: 0.78 }),
    hodaDun: new THREE.MeshStandardMaterial({ color: '#C6A273', roughness: 0.78 }),
    hodaMane: new THREE.MeshStandardMaterial({ color: '#291D16', roughness: 0.9 }),
    rusaCoat: new THREE.MeshStandardMaterial({ color: '#9D6A3B', roughness: 0.82 }),
    cream: new THREE.MeshStandardMaterial({ color: '#F5EFE2', roughness: 0.78 }),
    antler: new THREE.MeshStandardMaterial({ color: '#8A7356', roughness: 0.75 }),
    elangRufous: new THREE.MeshStandardMaterial({ color: '#8B3E26', roughness: 0.74, side: THREE.DoubleSide }),
    elangDark: new THREE.MeshStandardMaterial({ color: '#39302B', roughness: 0.78, side: THREE.DoubleSide }),
    egretWhite: new THREE.MeshStandardMaterial({ color: '#FAF6ED', roughness: 0.68, side: THREE.DoubleSide }),
    beakGold: new THREE.MeshStandardMaterial({ color: '#D99B32', roughness: 0.45 }),
  };
}

/**
 * Membangun model hewan berkaki empat khas dataran tinggi Toba (Horbo/Kerbau, Kuda Batak, Rusa Sambar).
 * Origin lokal Y=0 tepat berada di telapak kaki agar menapak 100% di permukaan tanah.
 */
function buildQuadrupedMesh(
  species: QuadrupedSpecies,
  variantIndex: number,
  M: FaunaMaterials,
): { group: THREE.Group; legs: THREE.Object3D[]; head: THREE.Object3D; tail: THREE.Object3D } {
  const root = new THREE.Group();
  root.name = `fauna-${species}`;

  const isHorbo = species === 'horbo';
  const isHoda = species === 'hoda';
  const coatMat = isHorbo
    ? M.horboSkin
    : isHoda
      ? variantIndex % 2 === 0
        ? M.hodaBay
        : M.hodaDun
      : M.rusaCoat;

  const scaleFactor = isHorbo ? 1.06 : isHoda ? 1.0 : 0.82;
  const legLen = 0.13 * scaleFactor;
  const legRadius = (isHorbo ? 0.025 : isHoda ? 0.02 : 0.016) * scaleFactor;
  const bodyLen = (isHorbo ? 0.34 : isHoda ? 0.32 : 0.27) * scaleFactor;
  const bodyRadius = (isHorbo ? 0.088 : isHoda ? 0.072 : 0.062) * scaleFactor;
  const bellyY = legLen + bodyRadius * 0.65;

  // Badan memanjang sepanjang +Z (arah hadap depan = +Z)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(bodyRadius * 0.92, bodyRadius, bodyLen, 12), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, bellyY, 0);
  torso.castShadow = true;
  root.add(torso);

  if (isHorbo) {
    // Punuk bahu khas Kerbau Sumatera
    const hump = new THREE.Mesh(new THREE.SphereGeometry(bodyRadius * 0.82, 10, 8), coatMat);
    hump.scale.set(0.9, 1.05, 1.15);
    hump.position.set(0, bellyY + bodyRadius * 0.52, bodyLen * 0.22);
    hump.castShadow = true;
    root.add(hump);
  }

  // 4 Kaki berengsel di pinggul/bahu dengan telapak tepat menyentuh Y=0
  const legs: THREE.Object3D[] = [];
  const legX = bodyRadius * 0.62;
  const legZFront = bodyLen * 0.32;
  const legZBack = -bodyLen * 0.34;
  const legGeo = new THREE.CylinderGeometry(legRadius, legRadius * 0.82, legLen, 8);

  for (const [lx, lz] of [
    [-legX, legZFront],
    [legX, legZFront],
    [-legX, legZBack],
    [legX, legZBack],
  ] as const) {
    const pivot = new THREE.Group();
    pivot.position.set(lx, legLen, lz);
    const legMesh = new THREE.Mesh(legGeo, coatMat);
    legMesh.position.y = -legLen * 0.5;
    legMesh.castShadow = true;
    pivot.add(legMesh);
    root.add(pivot);
    legs.push(pivot);
  }

  // Leher + Kepala
  const headPivot = new THREE.Group();
  headPivot.position.set(0, bellyY + bodyRadius * 0.28, bodyLen * 0.44);

  if (isHorbo) {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, 0.14, 10), coatMat);
    neck.rotation.x = Math.PI * 0.32;
    neck.position.set(0, 0.01, 0.05);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.082, 0.13), coatMat);
    head.position.set(0, -0.01, 0.12);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.05, 0.04), M.horboHorn);
    muzzle.position.set(0, -0.024, 0.18);
    // Tanduk melengkung khas tanduk kerbau Toba
    for (const side of [-1, 1] as const) {
      const horn = new THREE.Mesh(
        new THREE.TorusGeometry(0.068, 0.014, 8, 16, Math.PI * 0.72),
        M.horboHorn,
      );
      horn.position.set(side * 0.05, 0.035, 0.08);
      horn.rotation.set(Math.PI * 0.42, side * 0.3, side > 0 ? 0.2 : Math.PI - 0.2);
      headPivot.add(horn);
    }
    headPivot.add(neck, head, muzzle);
  } else if (isHoda) {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.054, 0.16, 10), coatMat);
    neck.rotation.x = Math.PI * 0.18;
    neck.position.set(0, 0.065, 0.035);
    const mane = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.15, 0.035), M.hodaMane);
    mane.rotation.x = Math.PI * 0.18;
    mane.position.set(0, 0.075, 0.005);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.062, 0.13), coatMat);
    head.rotation.x = Math.PI * 0.16;
    head.position.set(0, 0.125, 0.095);
    for (const side of [-1, 1] as const) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.036, 6), coatMat);
      ear.position.set(side * 0.022, 0.17, 0.055);
      headPivot.add(ear);
    }
    headPivot.add(neck, mane, head);
  } else {
    // Rusa Sambar dataran tinggi
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.14 * scaleFactor, 10), coatMat);
    neck.rotation.x = Math.PI * 0.15;
    neck.position.set(0, 0.055, 0.03);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.048, 0.1), coatMat);
    head.position.set(0, 0.11, 0.075);
    for (const side of [-1, 1] as const) {
      const antlerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.009, 0.09, 6), M.antler);
      antlerStem.position.set(side * 0.028, 0.165, 0.055);
      antlerStem.rotation.z = side * -0.35;
      antlerStem.rotation.x = -0.25;
      const antlerFork = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.006, 0.045, 6), M.antler);
      antlerFork.position.set(side * 0.04, 0.17, 0.072);
      antlerFork.rotation.x = 0.55;
      headPivot.add(antlerStem, antlerFork);
    }
    headPivot.add(neck, head);
  }

  headPivot.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });
  root.add(headPivot);

  // Ekor
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, bellyY + bodyRadius * 0.25, -bodyLen * 0.5);
  const tailMat = isHoda ? M.hodaMane : isHorbo ? M.horboSkin : M.cream;
  const tailMesh = new THREE.Mesh(
    isHoda
      ? new THREE.CylinderGeometry(0.012, 0.024, 0.18, 6)
      : isHorbo
        ? new THREE.CylinderGeometry(0.01, 0.014, 0.16, 6)
        : new THREE.SphereGeometry(0.028, 8, 6),
    tailMat,
  );
  if (isHoda || isHorbo) {
    tailMesh.rotation.x = Math.PI * 0.12;
    tailMesh.position.set(0, -0.075, -0.025);
  } else {
    tailMesh.position.set(0, 0.01, -0.015);
  }
  tailPivot.add(tailMesh);
  root.add(tailPivot);

  return { group: root, legs, head: headPivot, tail: tailPivot };
}

/**
 * Membangun model burung khas Toba (Elang Bondol / Lali Toba dan Kuntul Putih Danau Toba)
 * dengan sayap kiri & kanan artikulasi untuk mengepak dan melayang termal.
 */
function buildBirdMesh(
  species: BirdSpecies,
  M: FaunaMaterials,
): { group: THREE.Group; leftWing: THREE.Object3D; rightWing: THREE.Object3D } {
  const root = new THREE.Group();
  root.name = `fauna-${species}`;

  const isElang = species === 'elang';
  const span = isElang ? 0.34 : 0.23; // half-wingspan
  const bodyMat = isElang ? M.elangRufous : M.egretWhite;
  const headMat = M.cream;

  const body = new THREE.Mesh(new THREE.ConeGeometry(isElang ? 0.042 : 0.028, isElang ? 0.22 : 0.17, 10), bodyMat);
  body.rotation.x = -Math.PI / 2;
  body.castShadow = true;

  const head = new THREE.Mesh(new THREE.SphereGeometry(isElang ? 0.036 : 0.024, 10, 8), headMat);
  head.position.set(0, 0.01, isElang ? 0.11 : 0.09);

  const beak = new THREE.Mesh(new THREE.ConeGeometry(isElang ? 0.012 : 0.008, isElang ? 0.045 : 0.055, 6), M.beakGold);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.006, isElang ? 0.15 : 0.125);

  const tail = new THREE.Mesh(
    new THREE.ConeGeometry(isElang ? 0.068 : 0.04, isElang ? 0.11 : 0.075, 4),
    isElang ? M.elangDark : M.egretWhite,
  );
  tail.rotation.x = Math.PI / 2;
  tail.scale.set(1.2, 0.22, 1);
  tail.position.set(0, 0.005, isElang ? -0.14 : -0.11);

  const buildWing = (side: -1 | 1) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.02, 0.012, 0.02);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.045);
    wingShape.quadraticCurveTo(side * span * 0.45, 0.075, side * span, 0.01);
    wingShape.quadraticCurveTo(side * span * 0.72, -0.055, side * span * 0.35, -0.062);
    wingShape.lineTo(0, -0.045);
    wingShape.closePath();

    const wingGeo = new THREE.ShapeGeometry(wingShape, 8);
    wingGeo.rotateX(-Math.PI / 2);
    const wingMesh = new THREE.Mesh(wingGeo, isElang ? M.elangRufous : M.egretWhite);
    wingMesh.castShadow = true;
    pivot.add(wingMesh);
    return pivot;
  };

  const leftWing = buildWing(-1);
  const rightWing = buildWing(1);

  root.add(body, head, beak, tail, leftWing, rightWing);
  return { group: root, leftWing, rightWing };
}

function isSafeDryPasturePoint(lng: number, lat: number): { safe: boolean; x: number; y: number; z: number } {
  const elev = sampleTobaElevationMeters(lng, lat);
  const { x, z } = lngLatToWorld(lng, lat);
  if (elev < WATER_LEVEL_M + 20) {
    return { safe: false, x, y: worldToHeightY(elev), z };
  }
  for (const [lLng, lLat] of LANDMARK_COORDS) {
    const lp = lngLatToWorld(lLng, lLat);
    if (Math.hypot(x - lp.x, z - lp.z) < 2.05) {
      return { safe: false, x, y: worldToHeightY(elev), z };
    }
  }
  return { safe: true, x, y: worldToHeightY(elev), z };
}

/**
 * Menghitung jalur tertutup 64 titik di padang rumput daratan kering Toba
 * (otomatis menjaga jarak aman dari perairan danau dan pondasi bangunan landmark).
 */
function buildSafePastureLoop(
  centerLng: number,
  centerLat: number,
  rLng: number,
  rLat: number,
): THREE.Vector3[] | null {
  const sampleCount = 64;
  for (const shrink of [1.0, 0.78, 0.58]) {
    const pts: THREE.Vector3[] = [];
    let allValid = true;
    for (let i = 0; i < sampleCount; i++) {
      const ang = (i / sampleCount) * Math.PI * 2;
      const lng = centerLng + Math.cos(ang) * rLng * shrink + Math.sin(ang * 2) * rLng * 0.16;
      const lat = centerLat + Math.sin(ang) * rLat * shrink;
      const res = isSafeDryPasturePoint(lng, lat);
      if (!res.safe) {
        allValid = false;
        break;
      }
      pts.push(new THREE.Vector3(res.x, res.y, res.z));
    }
    if (allValid && pts.length === sampleCount) {
      return pts;
    }
  }
  return null;
}

/**
 * Membangun seluruh satwa hidup Wilayah Toba:
 * - Elang Bondol/Hitam melayang di atas Pusuk Buhit, Samosir, Bakara, dan pantai Barus
 * - Kuntul Putih Danau Toba melintas lembut di atas perairan kaldera
 * - Kawanan Horbo (Kerbau Sumatera), Hoda Batak (Kuda), dan Rusa Sambar berkeliaran di padang rumput darat
 */
export function buildTobaFaunaGroup(): TobaFaunaRig {
  const group = new THREE.Group();
  group.name = 'toba-fauna-group';

  const M = createFaunaMaterials();
  const animals: RoamingAnimalState[] = [];
  const birds: FlyingBirdState[] = [];

  const pastureSpecs: ReadonlyArray<{
    species: QuadrupedSpecies;
    cLng: number;
    cLat: number;
    rLng: number;
    rLat: number;
    speed: number;
    phase: number;
  }> = [
    // Horbo (Kerbau Sumatera) di Samosir selatan, Samosir utara, dataran Balige-Laguboti, & lembah Bakara
    { species: 'horbo', cLng: 98.765, cLat: 2.555, rLng: 0.018, rLat: 0.015, speed: 0.022, phase: 0.0 },
    { species: 'horbo', cLng: 98.775, cLat: 2.652, rLng: 0.013, rLat: 0.012, speed: 0.02, phase: 1.7 },
    { species: 'horbo', cLng: 99.06, cLat: 2.275, rLng: 0.02, rLat: 0.016, speed: 0.023, phase: 3.2 },
    { species: 'horbo', cLng: 98.748, cLat: 2.295, rLng: 0.016, rLat: 0.014, speed: 0.021, phase: 4.5 },

    // Hoda Batak (Kuda Batak) di dataran tinggi Samosir, Lembah Silindung, dataran tinggi Toba tenggara, & lembah Bakara selatan
    { species: 'hoda', cLng: 98.765, cLat: 2.568, rLng: 0.012, rLat: 0.01, speed: 0.032, phase: 0.8 },
    { species: 'hoda', cLng: 99.01, cLat: 2.045, rLng: 0.02, rLat: 0.017, speed: 0.034, phase: 2.4 },
    { species: 'hoda', cLng: 99.13, cLat: 2.295, rLng: 0.018, rLat: 0.016, speed: 0.03, phase: 3.9 },
    { species: 'hoda', cLng: 98.78, cLat: 2.24, rLng: 0.017, rLat: 0.014, speed: 0.031, phase: 5.1 },

    // Rusa Sambar di lereng hijau Pusuk Buhit, punggung Samosir, utara Silindung, & timur Toba
    { species: 'rusa', cLng: 98.645, cLat: 2.535, rLng: 0.017, rLat: 0.015, speed: 0.038, phase: 1.2 },
    { species: 'rusa', cLng: 98.818, cLat: 2.558, rLng: 0.015, rLat: 0.014, speed: 0.04, phase: 2.9 },
    { species: 'rusa', cLng: 98.925, cLat: 2.115, rLng: 0.018, rLat: 0.016, speed: 0.036, phase: 4.1 },
    { species: 'rusa', cLng: 99.155, cLat: 2.485, rLng: 0.016, rLat: 0.016, speed: 0.037, phase: 5.7 },

    // Satwa lintas 5 Puak lainnya (Karo, Simalungun, Pakpak, Angkola, Mandailing)
    { species: 'horbo', cLng: 98.475, cLat: 3.115, rLng: 0.016, rLat: 0.014, speed: 0.022, phase: 0.6 },
    { species: 'hoda', cLng: 98.565, cLat: 2.985, rLng: 0.015, rLat: 0.013, speed: 0.031, phase: 2.1 },
    { species: 'rusa', cLng: 98.75, cLat: 2.915, rLng: 0.016, rLat: 0.014, speed: 0.037, phase: 3.5 },
    { species: 'rusa', cLng: 98.33, cLat: 2.66, rLng: 0.014, rLat: 0.013, speed: 0.035, phase: 4.9 },
    { species: 'horbo', cLng: 99.23, cLat: 1.42, rLng: 0.018, rLat: 0.015, speed: 0.021, phase: 1.4 },
    { species: 'hoda', cLng: 99.51, cLat: 0.89, rLng: 0.018, rLat: 0.016, speed: 0.03, phase: 5.3 },
  ];

  let landPathMinY = Number.POSITIVE_INFINITY;
  pastureSpecs.forEach((spec, idx) => {
    const loopPoints = buildSafePastureLoop(spec.cLng, spec.cLat, spec.rLng, spec.rLat);
    if (!loopPoints) return;

    for (const pt of loopPoints) {
      if (pt.y < landPathMinY) landPathMinY = pt.y;
    }

    const built = buildQuadrupedMesh(spec.species, idx, M);
    built.group.position.copy(loopPoints[0]);
    group.add(built.group);

    animals.push({
      group: built.group,
      legs: built.legs,
      head: built.head,
      tail: built.tail,
      loopPoints,
      speed: spec.speed,
      phase: spec.phase,
      gaitFreq: spec.species === 'horbo' ? 5.2 : spec.species === 'hoda' ? 7.8 : 8.8,
      baseHeadPitch: spec.species === 'horbo' ? 0.16 : -0.04,
    });
  });

  const birdSpecs: ReadonlyArray<{
    species: BirdSpecies;
    cLng: number;
    cLat: number;
    rx: number;
    rz: number;
    altAboveGround: number;
    speed: number;
    phase: number;
  }> = [
    // Elang Bondol / Lali Toba melayang tinggi di atas gunung, ngarai & pantai
    { species: 'elang', cLng: 98.655, cLat: 2.602, rx: 2.3, rz: 2.1, altAboveGround: 2.8, speed: 0.25, phase: 0.2 },
    { species: 'elang', cLng: 98.785, cLat: 2.585, rx: 3.1, rz: 2.5, altAboveGround: 3.4, speed: -0.21, phase: 1.9 },
    { species: 'elang', cLng: 98.818, cLat: 2.322, rx: 2.2, rz: 2.0, altAboveGround: 3.0, speed: 0.24, phase: 3.4 },
    { species: 'elang', cLng: 98.41, cLat: 2.018, rx: 1.8, rz: 1.7, altAboveGround: 2.9, speed: -0.26, phase: 4.8 },

    // Kawanan Kuntul Danau Toba melintas di atas teluk air kaldera
    { species: 'kuntul', cLng: 98.74, cLat: 2.67, rx: 2.2, rz: 1.8, altAboveGround: 1.15, speed: 0.36, phase: 0.5 },
    { species: 'kuntul', cLng: 98.745, cLat: 2.665, rx: 2.0, rz: 1.65, altAboveGround: 1.32, speed: 0.36, phase: 0.95 },
    { species: 'kuntul', cLng: 98.91, cLat: 2.55, rx: 2.8, rz: 2.2, altAboveGround: 1.2, speed: -0.34, phase: 2.3 },
    { species: 'kuntul', cLng: 98.915, cLat: 2.545, rx: 2.6, rz: 2.05, altAboveGround: 1.38, speed: -0.34, phase: 2.75 },
    { species: 'kuntul', cLng: 98.995, cLat: 2.385, rx: 2.4, rz: 1.9, altAboveGround: 1.18, speed: 0.38, phase: 4.1 },
    { species: 'kuntul', cLng: 98.86, cLat: 2.49, rx: 2.6, rz: 2.1, altAboveGround: 1.25, speed: -0.32, phase: 5.4 },

    // Elang & Kuntul di Karo, Simalungun, Pakpak, Angkola, & Mandailing
    { species: 'elang', cLng: 98.48, cLat: 3.17, rx: 2.4, rz: 2.0, altAboveGround: 3.1, speed: 0.23, phase: 1.1 },
    { species: 'elang', cLng: 98.82, cLat: 2.92, rx: 2.5, rz: 2.1, altAboveGround: 2.9, speed: -0.22, phase: 2.6 },
    { species: 'elang', cLng: 98.32, cLat: 2.62, rx: 2.2, rz: 1.8, altAboveGround: 2.8, speed: 0.24, phase: 3.9 },
    { species: 'elang', cLng: 99.27, cLat: 1.38, rx: 2.4, rz: 2.0, altAboveGround: 3.0, speed: -0.21, phase: 0.7 },
    { species: 'elang', cLng: 99.58, cLat: 0.78, rx: 2.3, rz: 1.9, altAboveGround: 3.0, speed: 0.22, phase: 4.5 },
    { species: 'kuntul', cLng: 98.54, cLat: 2.89, rx: 2.1, rz: 1.7, altAboveGround: 1.35, speed: -0.35, phase: 1.8 },
  ];

  for (const spec of birdSpecs) {
    const pos = lngLatToWorld(spec.cLng, spec.cLat);
    const groundElev = Math.max(WATER_LEVEL_M, sampleTobaElevationMeters(spec.cLng, spec.cLat));
    const center = new THREE.Vector3(pos.x, worldToHeightY(groundElev) + spec.altAboveGround, pos.z);
    const built = buildBirdMesh(spec.species, M);
    built.group.position.copy(center);
    group.add(built.group);

    birds.push({
      group: built.group,
      leftWing: built.leftWing,
      rightWing: built.rightWing,
      center,
      rx: spec.rx,
      rz: spec.rz,
      altAmplitude: spec.species === 'elang' ? 0.36 : 0.16,
      speed: spec.speed,
      phase: spec.phase,
      flapFreq: spec.species === 'elang' ? 7.8 : 10.5,
      isSoaring: spec.species === 'elang',
    });
  }

  const update = (elapsedTime: number) => {
    // 1. Update hewan darat berkeliaran sepanjang jalur rumput tertutup
    for (const a of animals) {
      const n = a.loopPoints.length;
      const fracLoop = (((elapsedTime * a.speed + a.phase / (Math.PI * 2)) % 1) + 1) % 1;
      const floatIdx = fracLoop * n;
      const i0 = Math.floor(floatIdx) % n;
      const i1 = (i0 + 1) % n;
      const alpha = floatIdx - Math.floor(floatIdx);

      const p0 = a.loopPoints[i0];
      const p1 = a.loopPoints[i1];

      const x = p0.x + (p1.x - p0.x) * alpha;
      const y = p0.y + (p1.y - p0.y) * alpha;
      const z = p0.z + (p1.z - p0.z) * alpha;
      a.group.position.set(x, y, z);

      const dx = p1.x - p0.x;
      const dy = p1.y - p0.y;
      const dz = p1.z - p0.z;
      const horiz = Math.hypot(dx, dz) || 0.001;

      a.group.rotation.y = Math.atan2(dx, dz);
      a.group.rotation.x = THREE.MathUtils.clamp(-Math.atan2(dy, horiz), -0.35, 0.35);

      const swing = Math.sin(elapsedTime * a.gaitFreq + a.phase);
      if (a.legs.length === 4) {
        a.legs[0].rotation.x = swing * 0.42;
        a.legs[3].rotation.x = swing * 0.42;
        a.legs[1].rotation.x = -swing * 0.42;
        a.legs[2].rotation.x = -swing * 0.42;
      }
      if (a.head) {
        a.head.rotation.x = a.baseHeadPitch + Math.sin(elapsedTime * 1.45 + a.phase) * 0.1;
      }
      if (a.tail) {
        a.tail.rotation.z = Math.sin(elapsedTime * 3.1 + a.phase) * 0.22;
      }
    }

    // 2. Update burung terbang & mengepakkan sayap alami
    for (const b of birds) {
      const ang = elapsedTime * b.speed + b.phase;
      const x = b.center.x + Math.cos(ang) * b.rx;
      const z = b.center.z + Math.sin(ang) * b.rz;
      const y = b.center.y + Math.sin(ang * 2 + b.phase) * b.altAmplitude;
      b.group.position.set(x, y, z);

      const vx = -Math.sin(ang) * b.rx * b.speed;
      const vz = Math.cos(ang) * b.rz * b.speed;
      b.group.rotation.y = Math.atan2(vx, vz);
      b.group.rotation.z = b.speed >= 0 ? -0.22 : 0.22;

      // Elang bergantian mengepak & meluncur (thermal glide), kuntul mengepak konstan ringan
      const glideEnv = b.isSoaring ? Math.max(0.18, Math.sin(elapsedTime * 1.3 + b.phase) * 0.8 + 0.35) : 1.0;
      const flap = Math.sin(elapsedTime * b.flapFreq + b.phase) * 0.46 * glideEnv + (b.isSoaring ? 0.1 : 0.04);
      b.leftWing.rotation.z = flap;
      b.rightWing.rotation.z = -flap;
    }
  };

  // Pastikan pose t=0 selalu bersih (termasuk saat prefers-reduced-motion aktif)
  update(0);

  return {
    group,
    animalCount: animals.length,
    birdCount: birds.length,
    landPathMinY,
    update,
  };
}
