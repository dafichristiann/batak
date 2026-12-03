import * as THREE from 'three';
import {
  getGorgaTextures,
  getIjukTextures,
  getStoneTextures,
  getUlosTexture,
  getWaterNormalMap,
  getWoodTextures,
} from './toba-textures';

interface LandmarkPalette {
  woodDark: THREE.MeshStandardMaterial;
  woodWall: THREE.MeshStandardMaterial;
  gorgaWall: THREE.MeshStandardMaterial;
  ijukRoof: THREE.MeshStandardMaterial;
  stone: THREE.MeshStandardMaterial;
  whitewash: THREE.MeshStandardMaterial;
  crimson: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  leafRich: THREE.MeshStandardMaterial;
  leafHighland: THREE.MeshStandardMaterial;
  ulosRed: THREE.MeshStandardMaterial;
  ulosGold: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  poolWater: THREE.MeshPhysicalMaterial;
  waterfall: THREE.MeshStandardMaterial;
}

let cachedPalette: LandmarkPalette | null = null;

function getPalette(): LandmarkPalette {
  if (cachedPalette) return cachedPalette;

  const gorga = getGorgaTextures();
  const ijuk = getIjukTextures();
  const wood = getWoodTextures();
  const stone = getStoneTextures();
  const ulosRedTex = getUlosTexture('red');
  const ulosGoldTex = getUlosTexture('gold');
  const waterNormal = getWaterNormalMap();

  cachedPalette = {
    woodDark: new THREE.MeshStandardMaterial({
      color: '#4E2E20',
      ...(wood.map ? { map: wood.map } : {}),
      ...(wood.bumpMap ? { bumpMap: wood.bumpMap, bumpScale: 0.03 } : {}),
      roughness: 0.84,
    }),
    woodWall: new THREE.MeshStandardMaterial({
      color: '#7A4C37',
      ...(wood.map ? { map: wood.map } : {}),
      ...(wood.bumpMap ? { bumpMap: wood.bumpMap, bumpScale: 0.035 } : {}),
      roughness: 0.78,
    }),
    gorgaWall: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      ...(gorga.map ? { map: gorga.map } : {}),
      ...(gorga.bumpMap ? { bumpMap: gorga.bumpMap, bumpScale: 0.05 } : {}),
      roughness: 0.68,
    }),
    ijukRoof: new THREE.MeshStandardMaterial({
      color: '#3E3531',
      ...(ijuk.map ? { map: ijuk.map } : {}),
      ...(ijuk.bumpMap ? { bumpMap: ijuk.bumpMap, bumpScale: 0.08 } : {}),
      roughness: 0.92,
      side: THREE.DoubleSide,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: '#9C968B',
      ...(stone.map ? { map: stone.map } : {}),
      ...(stone.bumpMap ? { bumpMap: stone.bumpMap, bumpScale: 0.06 } : {}),
      roughness: 0.9,
    }),
    whitewash: new THREE.MeshStandardMaterial({
      color: '#F4EDE0',
      ...(stone.bumpMap ? { bumpMap: stone.bumpMap, bumpScale: 0.02 } : {}),
      roughness: 0.76,
    }),
    crimson: new THREE.MeshStandardMaterial({
      color: '#9E2A22',
      roughness: 0.56,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: '#D49A3A',
      roughness: 0.36,
      metalness: 0.38,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: '#A67834',
      roughness: 0.34,
      metalness: 0.62,
    }),
    leafRich: new THREE.MeshStandardMaterial({
      color: '#396137',
      roughness: 0.85,
    }),
    leafHighland: new THREE.MeshStandardMaterial({
      color: '#2E4F33',
      roughness: 0.88,
    }),
    ulosRed: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      ...(ulosRedTex ? { map: ulosRedTex } : {}),
      roughness: 0.82,
      side: THREE.DoubleSide,
    }),
    ulosGold: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      ...(ulosGoldTex ? { map: ulosGoldTex } : {}),
      roughness: 0.8,
      side: THREE.DoubleSide,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: '#B55B3D',
      ...(stone.bumpMap ? { bumpMap: stone.bumpMap, bumpScale: 0.03 } : {}),
      roughness: 0.82,
    }),
    poolWater: new THREE.MeshPhysicalMaterial({
      color: '#2C8D9E',
      roughness: 0.14,
      metalness: 0.06,
      ...(waterNormal ? { normalMap: waterNormal, normalScale: new THREE.Vector2(0.24, 0.24) } : {}),
      transparent: true,
      opacity: 0.9,
    }),
    waterfall: new THREE.MeshStandardMaterial({
      color: '#88E1F2',
      emissive: '#287D94',
      emissiveIntensity: 0.28,
      ...(waterNormal ? { normalMap: waterNormal } : {}),
      transparent: true,
      opacity: 0.88,
    }),
  };

  return cachedPalette;
}

function enableShadows(obj: THREE.Object3D): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
}

/**
 * Menghasilkan geometri atap pelana melengkung (saddle roof) Toba yang halus & kontinu
 * dengan lengkung rabung parabola dan ujung atap menjulang khas Ruma Bolon/Sopo.
 */
function createSmoothSaddleRoofGeometry(
  length: number,
  halfWidth: number,
  ridgeHeight: number,
  archRise: number,
  prowFlare: number,
): THREE.BufferGeometry {
  const segZ = 24;
  const segX = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ; // 0..1
    const tz = vz * 2 - 1; // -1..+1
    const zBase = tz * (length * 0.5);
    const curve = tz * tz; // parabola lengkung pelana kerbau
    const localHalfW = halfWidth * (1 + 0.22 * curve);
    const localRidgeY = ridgeHeight + archRise * curve;
    const zProw = zBase + tz * prowFlare * curve;

    for (let ix = 0; ix <= segX; ix++) {
      const ux = ix / segX; // 0..1
      const sx = ux * 2 - 1; // -1..+1
      const absX = Math.abs(sx);
      const x = sx * localHalfW;
      // Cekungan samping atap yang halus dari rabung ke cucuran (eaves)
      const slope = 1 - Math.pow(absX, 1.15);
      const y = localRidgeY * slope;
      // Bagian rabung menjorok lebih maju di ujung (khas haluan atap Toba)
      const z = zProw * (0.78 + 0.22 * (1 - absX));

      positions.push(x, y, z);
      uvs.push(ux, vz);
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Menghasilkan Ruma Bolon / Sopo berukir halus dengan atap ijuk melengkung kontinu,
 * dinding miring (parhambirang), tangga masuk berukir, balkon gorga, dan ornamen Singa-singa.
 */
function buildSculptedRuma(opts: { scale?: number; openSopo?: boolean } = {}): THREE.Group {
  const { scale = 1, openSopo = false } = opts;
  const P = getPalette();
  const house = new THREE.Group();

  // Alas batu tufa bertingkat dengan tepi halus
  const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 1.98), P.stone);
  stoneBase.position.y = 0.07;
  house.add(stoneBase);

  // Tiang panggung kayu bulat halus + balok pengunci (sumban/rancang)
  for (const px of [-0.46, 0, 0.46]) {
    for (const pz of [-0.66, 0, 0.66]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.54, 16), P.woodDark);
      pillar.position.set(px, 0.4, pz);
      house.add(pillar);
    }
  }
  for (const bz of [-0.66, 0.66]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 0.1), P.woodDark);
    beam.position.set(0, 0.52, bz);
    house.add(beam);
  }

  if (openSopo) {
    // Sopo memiliki lantai panggung terbuka di bawah & lumbung padi di loteng atap
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 1.56), P.woodWall);
    deck.position.y = 0.68;
    house.add(deck);
    for (const px of [-0.44, 0.44]) {
      for (const pz of [-0.58, 0.58]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.36, 12), P.woodDark);
        post.position.set(px, 0.88, pz);
        house.add(post);
      }
    }
  } else {
    // Badan rumah berdinding Gorga bertekstur + tangga masuk depan (tangga batu/kayu)
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 1.48), P.woodWall);
    body.position.y = 0.88;
    house.add(body);

    const gorgaFacade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.34, 1.5), P.gorgaWall);
    gorgaFacade.position.y = 0.9;
    house.add(gorgaFacade);

    // Balkon depan (songkor/paranginan)
    const veranda = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.32), P.woodDark);
    veranda.position.set(0, 0.68, 0.86);
    house.add(veranda);

    // Tangga naik depan
    const stairs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.52, 0.3), P.woodDark);
    stairs.rotation.x = -Math.PI * 0.18;
    stairs.position.set(0, 0.36, 0.94);
    house.add(stairs);
  }

  // Atap Ijuk Pelana Kerbau yang halus & kontinu (menggantikan irisan kerucut bergerigi)
  const roofGeo = createSmoothSaddleRoofGeometry(2.1, 0.86, 0.86, 0.38, 0.24);
  const roof = new THREE.Mesh(roofGeo, P.ijukRoof);
  roof.position.y = openSopo ? 1.04 : 1.08;
  house.add(roof);

  // Lis kayu Gorga depan & belakang di bawah cucuran atap + tanduk/Singa-singa emas
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.32, 16), P.gold);
  horn.rotation.x = Math.PI * 0.22;
  horn.position.set(0, (openSopo ? 1.04 : 1.08) + 1.32, 1.24);
  house.add(horn);

  const singa = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), P.crimson);
  singa.position.set(0, (openSopo ? 1.04 : 1.08) + 0.45, 0.9);
  house.add(singa);

  enableShadows(house);
  house.scale.setScalar(scale);
  return house;
}

/** Pohon Hariara / Beringin Suci berkanopi organik halus. */
function buildHariaraTree(scale = 1, highland = false): THREE.Group {
  const P = getPalette();
  const tree = new THREE.Group();

  // Akar penopang & batang berlekuk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.14, 0.62, 14), P.woodDark);
  trunk.position.y = 0.31;
  tree.add(trunk);

  const leafMat = highland ? P.leafHighland : P.leafRich;
  for (const [cx, cy, cz, rx, ry] of [
    [0, 0.82, 0, 0.44, 0.32],
    [-0.28, 0.68, 0.16, 0.3, 0.24],
    [0.28, 0.7, -0.14, 0.31, 0.24],
    [0.05, 0.76, 0.25, 0.26, 0.2],
  ] as const) {
    const crown = new THREE.Mesh(new THREE.SphereGeometry(rx, 18, 14), leafMat);
    crown.scale.set(1, ry / rx, 1);
    crown.position.set(cx, cy, cz);
    tree.add(crown);
  }

  enableShadows(tree);
  tree.scale.setScalar(scale);
  return tree;
}

/** Perahu Solu Bolon tradisional berukir halus dari kurva lambung kontinu. */
function buildSculptedSolu(scale = 1, ceremonial = false): THREE.Group {
  const P = getPalette();
  const boat = new THREE.Group();

  // Profil lambung melengkung via Tube/Lathe-like smooth spline
  const points: THREE.Vector2[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps; // 0..1
    const u = t * 2 - 1; // -1..+1
    const r = Math.max(0.015, 0.21 * Math.cos((u * Math.PI) / 2.12));
    points.push(new THREE.Vector2(r, u * 0.95));
  }
  const hullGeo = new THREE.LatheGeometry(points, 20);
  hullGeo.rotateZ(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, P.woodDark);
  hull.scale.set(1, 0.62, 1.08);
  hull.position.y = 0.13;
  boat.add(hull);

  // Garis hias ulos merah di lambung
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.045, 0.41), P.crimson);
  trim.position.y = 0.19;
  boat.add(trim);

  // Haluan menjulang (Ulu ni Solu) & buritan
  const prowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.84, 0.16, 0),
    new THREE.Vector3(1.04, 0.36, 0),
    new THREE.Vector3(1.12, 0.62, 0),
  ]);
  const prow = new THREE.Mesh(new THREE.TubeGeometry(prowCurve, 14, 0.042, 10, false), P.crimson);
  boat.add(prow);

  const prowHead = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), P.gold);
  prowHead.position.set(1.12, 0.65, 0);
  boat.add(prowHead);

  const sternCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.84, 0.16, 0),
    new THREE.Vector3(-1.02, 0.34, 0),
    new THREE.Vector3(-1.05, 0.5, 0),
  ]);
  const stern = new THREE.Mesh(new THREE.TubeGeometry(sternCurve, 12, 0.036, 10, false), P.whitewash);
  boat.add(stern);

  if (ceremonial) {
    // Tenda anyaman tengah & 10 dayung kiri-kanan + panji ulos
    const canopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.68, 16, 1, true, 0, Math.PI),
      P.ulosGold,
    );
    canopy.rotation.z = Math.PI / 2;
    canopy.rotation.x = Math.PI / 2;
    canopy.position.set(-0.05, 0.26, 0);
    boat.add(canopy);

    for (let i = -2; i <= 2; i++) {
      for (const side of [-1, 1]) {
        const oar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.42, 8), P.woodWall);
        oar.rotation.x = side * 0.65;
        oar.rotation.z = 0.25;
        oar.position.set(i * 0.22, 0.11, side * 0.28);
        boat.add(oar);
      }
    }

    const banner = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.42), P.ulosRed);
    banner.rotation.z = 0.2;
    banner.position.set(1.06, 0.45, 0.04);
    banner.name = 'animated-banner';
    banner.userData.baseRotY = 0;
    banner.userData.phase = 0.4;
    boat.add(banner);
  }

  enableShadows(boat);
  boat.scale.setScalar(scale);
  return boat;
}

/**
 * Menciptakan miniatur 3D unik, halus, bertekstur, dan otentik referensi untuk setiap tempat di Toba.
 */
export function createTobaLandmarkMesh(placeSlug: string): THREE.Group {
  const P = getPalette();
  const root = new THREE.Group();
  root.userData.placeSlug = placeSlug;

  // Halo dasar halus penanda interaksi
  const haloGeo = new THREE.RingGeometry(1.24, 1.46, 48);
  haloGeo.rotateX(-Math.PI / 2);
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#C98D32',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.4,
  });
  const halo = new THREE.Mesh(haloGeo, haloMat);
  halo.position.y = 0.07;
  halo.name = 'selection-halo';
  root.add(halo);

  switch (placeSlug) {
    case 'pulau-samosir': {
      // Huta Adat Samosir: Ruma Bolon berhadapan dengan Sopo Lumbung di Alaman + Hariara
      const alaman = new THREE.Mesh(new THREE.CylinderGeometry(1.54, 1.68, 0.3, 36), P.stone);
      alaman.position.y = -0.07;
      const ruma = buildSculptedRuma({ scale: 0.96, openSopo: false });
      ruma.position.set(-0.58, 0.07, -0.18);
      ruma.rotation.y = Math.PI * 0.16;

      const sopo = buildSculptedRuma({ scale: 0.74, openSopo: true });
      sopo.position.set(0.68, 0.07, 0.36);
      sopo.rotation.y = -Math.PI * 0.84;

      const hariara = buildHariaraTree(0.96);
      hariara.position.set(-1.12, 0.07, 0.76);
      root.add(alaman, ruma, sopo, hariara);
      break;
    }

    case 'pusuk-buhit': {
      // Puncak Keramat Sianjur Mula-Mula & Altar Batu Leluhur + Tunggal Panaluan + Cincin Kabut Ganda
      const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.44, 0.3, 32), P.stone);
      baseFoot.position.y = -0.06;
      root.add(baseFoot);
      for (const [r, h, y] of [
        [1.2, 0.14, 0.13],
        [0.9, 0.15, 0.27],
        [0.6, 0.14, 0.41],
      ] as const) {
        const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 32), P.stone);
        tier.position.y = y;
        root.add(tier);
      }
      // Monolit Tunggal Panaluan di tengah altar
      const monolith = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.92, 16), P.woodDark);
      monolith.position.y = 0.92;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 16), P.gold);
      spire.position.y = 1.5;

      // 7 Batu Sakral mengelilingi altar tengah
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 0.28, 12), P.stone);
        stone.position.set(Math.cos(ang) * 0.72, 0.45, Math.sin(ang) * 0.72);
        root.add(stone);
      }

      // Panji doa ulos berkibar lembut
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 8), P.woodDark);
      pole.position.set(-0.85, 0.56, 0.25);
      const prayerCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.5), P.ulosRed);
      prayerCloth.position.set(-0.71, 0.78, 0.25);
      prayerCloth.name = 'animated-banner';
      prayerCloth.userData.baseRotY = 0;
      prayerCloth.userData.phase = 1.2;

      const t1 = buildHariaraTree(0.75, true);
      t1.position.set(0.95, 0.06, -0.55);

      const mistRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.48, 0.085, 14, 48),
        new THREE.MeshStandardMaterial({ color: '#FBF7F0', transparent: true, opacity: 0.42, roughness: 0.9 }),
      );
      mistRing.rotation.x = Math.PI / 2;
      mistRing.position.y = 0.96;
      mistRing.name = 'animated-mist';

      const mistRingOuter = new THREE.Mesh(
        new THREE.TorusGeometry(1.68, 0.06, 12, 48),
        new THREE.MeshStandardMaterial({ color: '#FBF7F0', transparent: true, opacity: 0.28, roughness: 0.95 }),
      );
      mistRingOuter.rotation.x = Math.PI / 2;
      mistRingOuter.position.y = 1.12;
      mistRingOuter.name = 'animated-mist-outer';

      root.add(monolith, spire, pole, prayerCloth, t1, mistRing, mistRingOuter);
      break;
    }

    case 'pangururan': {
      // Jembatan Aek Tano Ponggol (Menara Dalihan Na Tolu + Kabel Pancang + Lampu) & Tepi Kota Pangururan
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.14, 0.64), P.stone);
      deck.position.y = 0.52;

      const asphalt = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.02, 0.42), P.ijukRoof);
      asphalt.position.y = 0.595;
      for (const mx of [-0.78, -0.26, 0.26, 0.78]) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.008, 0.028), P.whitewash);
        dash.position.set(mx, 0.608, 0);
        root.add(dash);
      }

      // Pagar tepi Gorga + rel atas merah ulos + pelengkung jembatan
      for (const rz of [-0.29, 0.29]) {
        const railPanel = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.08, 0.04), P.gorgaWall);
        railPanel.position.set(0, 0.63, rz);
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.024, 0.05), P.crimson);
        topRail.position.set(0, 0.68, rz);
        const arch = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.044, 14, 36, Math.PI), P.crimson);
        arch.position.set(0, 0.58, rz * 0.85);
        root.add(railPanel, topRail, arch);
      }

      // Menara Pylon Utama Dalihan Na Tolu di tengah bentang jembatan (bermahkota Tanduk Horbo emas)
      for (const pz of [-0.3, 0.3]) {
        const mainPylon = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.078, 1.28, 12), P.whitewash);
        mainPylon.position.set(0, 1.22, pz);
        const trimBand = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.064, 0.09, 12), P.crimson);
        trimBand.position.set(0, 1.6, pz);
        const hornLeft = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.2, 8), P.gold);
        hornLeft.position.set(-0.065, 1.9, pz);
        hornLeft.rotation.z = 0.55;
        const hornRight = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.2, 8), P.gold);
        hornRight.position.set(0.065, 1.9, pz);
        hornRight.rotation.z = -0.55;
        root.add(mainPylon, trimBand, hornLeft, hornRight);
      }
      const pylonCrossbeam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.1, 0.68), P.crimson);
      pylonCrossbeam.position.set(0, 1.58, 0);
      const pylonApexGold = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 4), P.gold);
      pylonApexGold.rotation.y = Math.PI / 4;
      pylonApexGold.position.set(0, 1.75, 0);
      root.add(pylonCrossbeam, pylonApexGold);

      // Kabel pancang diagonal menautkan puncak menara Dalihan Na Tolu ke kedua sisi jembatan
      for (const sideX of [-1, 1] as const) {
        for (const anchorDist of [0.44, 0.78]) {
          for (const cz of [-0.26, 0.26]) {
            const topPt = new THREE.Vector3(0, 1.74, cz);
            const botPt = new THREE.Vector3(sideX * anchorDist, 0.6, cz);
            const dir = botPt.clone().sub(topPt);
            const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, dir.length(), 6), P.bronze);
            cable.position.copy(topPt.clone().add(botPt).multiplyScalar(0.5));
            cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
            root.add(cable);
          }
        }
      }

      // Empat lampu jalan jembatan berpendar hangat
      const lampGlowMat = new THREE.MeshStandardMaterial({
        color: '#FFE599',
        emissive: '#E5B84B',
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      for (const lx of [-0.52, 0.52]) {
        for (const lz of [-0.29, 0.29]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.017, 0.3, 8), P.woodDark);
          post.position.set(lx, 0.82, lz);
          const globe = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), lampGlowMat);
          globe.position.set(lx, 0.99, lz);
          globe.name = 'night-glow-accent';
          root.add(post, globe);
        }
      }

      // Tanggul batu kokoh pangkal jembatan + 4 tugu gerbang di kedua sisi daratan (Sumatera & Samosir)
      for (const px of [-1.08, 1.08]) {
        const abutment = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.88, 1.16), P.stone);
        abutment.position.set(px, 0.1, 0);
        root.add(abutment);
        for (const pz of [-0.28, 0.28]) {
          const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.68, 12), P.whitewash);
          pylon.position.set(px * 0.94, 0.84, pz);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.2, 4), P.gold);
          cap.rotation.y = Math.PI / 4;
          cap.position.set(px * 0.94, 1.26, pz);
          root.add(pylon, cap);
        }
      }

      // Kawasan Waterfront Kota Pangururan di teras rata tepi timur (Samosir): Pelataran batu + Bale Sopo + Hariara + Panji Ulos
      const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 0.42, 24), P.stone);
      plazaBase.position.set(1.94, 0.41, 0.56);
      const townSopo = buildSculptedRuma({ scale: 0.4, openSopo: true });
      townSopo.position.set(1.94, 0.62, 0.56);
      townSopo.rotation.y = -Math.PI * 0.32;

      const northBankBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.34, 20), P.stone);
      northBankBase.position.set(1.78, 0.35, -0.58);
      const canalTree = buildHariaraTree(0.62);
      canalTree.position.set(1.84, 0.52, -0.66);

      const bannerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.9, 8), P.gold);
      bannerPole.position.set(1.62, 0.95, -0.4);
      const bannerCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.46), P.ulosRed);
      bannerCloth.position.set(1.76, 1.14, -0.4);
      bannerCloth.name = 'animated-banner';
      bannerCloth.userData.baseRotY = 0;
      bannerCloth.userData.phase = 1.1;

      // Dermaga kayu di sisi barat tepi kota + 2 Perahu berlayar sejajar alur utara-selatan kanal
      const canalPier = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.22), P.woodWall);
      canalPier.position.set(0.84, 0.06, 0.72);
      const southBoat = buildSculptedSolu(0.42);
      southBoat.rotation.y = Math.PI - 0.25;
      southBoat.position.set(0.24, 0.0, 1.48);
      southBoat.name = 'animated-boat';
      southBoat.userData.baseY = 0.0;
      southBoat.userData.phase = 0.7;

      const northBoat = buildSculptedSolu(0.35);
      northBoat.rotation.y = 0.14;
      northBoat.position.set(-0.18, 0.0, -0.98);
      northBoat.name = 'animated-boat';
      northBoat.userData.baseY = 0.0;
      northBoat.userData.phase = 2.4;

      root.add(
        deck,
        asphalt,
        plazaBase,
        townSopo,
        northBankBase,
        canalTree,
        bannerPole,
        bannerCloth,
        canalPier,
        southBoat,
        northBoat,
      );
      break;
    }

    case 'tomok': {
      // Kompleks Makam Batu Raja Sidabutar + Panggung Tari Sigale-gale berpayung tanpa bagian saling menembus
      const enclosure = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.56, 0.36, 32), P.stone);
      enclosure.position.y = -0.06;

      // Sarkofagus granit berbadan kapal dengan leher & kepala ukiran Raja Sidabutar terpisah rapi di atas plinth
      const tombPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 1.44), P.stone);
      tombPlinth.position.set(-0.46, 0.2, -0.02);
      const tombBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.9, 18), P.stone);
      tombBody.rotation.x = Math.PI / 2;
      tombBody.scale.set(1.1, 1, 0.68);
      tombBody.position.set(-0.46, 0.44, -0.18);

      const carvedNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.2, 14), P.stone);
      carvedNeck.position.set(-0.46, 0.38, 0.44);
      const carvedHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), P.stone);
      carvedHead.position.set(-0.46, 0.58, 0.44);
      const headdress = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.14, 14), P.crimson);
      headdress.position.set(-0.46, 0.76, 0.44);
      const headdressPin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), P.gold);
      headdressPin.position.set(-0.46, 0.85, 0.44);

      // Panggung bundar Sigale-gale + boneka kayu berlengan manortor beranimasi + payung agung di belakang panggung
      const stage = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.24, 24), P.woodDark);
      stage.position.set(0.6, 0.24, 0.14);
      const stageRim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 24), P.gorgaWall);
      stageRim.position.set(0.6, 0.335, 0.14);

      const puppetGroup = new THREE.Group();
      puppetGroup.position.set(0.6, 0.36, 0.14);
      puppetGroup.name = 'animated-puppet';
      puppetGroup.userData.baseY = 0.36;

      const puppetRobe = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.145, 0.5, 16), P.ulosRed);
      puppetRobe.position.y = 0.25;
      const puppetSash = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.16, 0.17), P.ulosGold);
      puppetSash.position.y = 0.38;

      const puppetHeadGroup = new THREE.Group();
      puppetHeadGroup.position.set(0, 0.54, 0);
      puppetHeadGroup.name = 'puppet-head';
      const puppetHead = new THREE.Mesh(new THREE.SphereGeometry(0.082, 16, 12), P.woodWall);
      puppetHead.position.y = 0.07;
      const taliTali = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.12, 12), P.crimson);
      taliTali.position.y = 0.17;
      puppetHeadGroup.add(puppetHead, taliTali);

      const buildPuppetArm = (side: -1 | 1, name: string) => {
        const armPivot = new THREE.Group();
        armPivot.position.set(side * 0.135, 0.46, 0);
        armPivot.name = name;
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.032, 0.16, 10), P.crimson);
        sleeve.rotation.z = side * -0.45;
        sleeve.position.set(side * 0.06, -0.05, 0.04);
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.022, 0.16, 10), P.woodWall);
        forearm.rotation.z = side * -0.25;
        forearm.rotation.x = -0.6;
        forearm.position.set(side * 0.11, -0.11, 0.1);
        const palm = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.065, 0.024), P.woodWall);
        palm.position.set(side * 0.13, -0.14, 0.16);
        armPivot.add(sleeve, forearm, palm);
        return armPivot;
      };

      const armLeft = buildPuppetArm(-1, 'puppet-arm-left');
      const armRight = buildPuppetArm(1, 'puppet-arm-right');
      puppetGroup.add(puppetRobe, puppetSash, puppetHeadGroup, armLeft, armRight);

      // Payung agung berdiri mantap di batu teras di belakang panggung (bebas dari lengan & tali-tali boneka)
      const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.38, 8), P.woodDark);
      umbrellaPole.position.set(0.96, 0.81, -0.32);
      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.2, 20), P.gold);
      umbrella.position.set(0.96, 1.54, -0.32);
      const umbrellaFinial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), P.crimson);
      umbrellaFinial.position.set(0.96, 1.65, -0.32);

      root.add(
        enclosure,
        tombPlinth,
        tombBody,
        carvedNeck,
        carvedHead,
        headdress,
        headdressPin,
        stage,
        stageRim,
        puppetGroup,
        umbrellaPole,
        umbrella,
        umbrellaFinial,
      );
      break;
    }

    case 'ambarita': {
      // Huta Siallagan: Meja & 8 Kursi Batu Parsidangan + Pohon Hariara Tua + Gerbang Parik Batu (bebas tabrakan)
      const courtyard = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.58, 0.32, 32), P.stone);
      courtyard.position.y = -0.06;

      const centerTable = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.26, 20), P.stone);
      centerTable.position.set(-0.34, 0.22, 0.16);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const radius = 0.62;
        const chair = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.18), P.stone);
        seat.position.y = 0.075;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.055), P.stone);
        back.position.set(0, 0.22, -0.065);
        chair.add(seat, back);
        chair.position.set(-0.34 + Math.cos(ang) * radius, 0.1, 0.16 + Math.sin(ang) * radius);
        chair.lookAt(-0.34, 0.1, 0.16);
        root.add(chair);
      }

      const ancientTree = buildHariaraTree(1.02);
      ancientTree.position.set(-1.05, 0.09, -0.68);

      const parikWall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.2), P.stone);
      parikWall.position.set(0.68, 0.24, -1.02);
      const jabu = buildSculptedRuma({ scale: 0.52, openSopo: true });
      jabu.position.set(0.76, 0.1, -0.22);
      jabu.rotation.y = -Math.PI * 0.28;

      root.add(courtyard, centerTable, ancientTree, parikWall, jabu);
      break;
    }

    case 'bakara': {
      // Lembah Bakara: Teras Batu Istana + Gugus Tebing Basalt Halus + Air Terjun Janji + Panji Berkibar
      const valleyPad = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.62, 0.3, 32), P.stone);
      valleyPad.position.y = -0.08;

      for (const [cx, cy, cz, rx, ry, rz] of [
        [-1.08, 0.6, -0.95, 0.68, 0.88, 0.45],
        [-1.42, 0.45, -0.78, 0.52, 0.65, 0.42],
        [-0.72, 0.48, -1.06, 0.48, 0.72, 0.38],
      ] as const) {
        const crag = new THREE.Mesh(new THREE.IcosahedronGeometry(0.65, 2), P.stone);
        crag.scale.set(rx / 0.65, ry / 0.65, rz / 0.65);
        crag.position.set(cx, cy, cz);
        root.add(crag);
      }

      const plungePool = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.09, 28), P.poolWater);
      plungePool.position.set(-1.02, 0.06, -0.35);

      const cascade = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.38, 16), P.waterfall);
      cascade.scale.set(1.25, 1, 0.34);
      cascade.position.set(-1.02, 0.72, -0.62);
      cascade.name = 'animated-waterfall';

      const rampart = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.16), P.stone);
      rampart.position.set(0.48, 0.14, 1.02);
      const palace = buildSculptedRuma({ scale: 0.82, openSopo: false });
      palace.position.set(0.48, 0.07, 0.22);

      for (const [idx, bx] of [0, 1].map((k, i) => [i, k === 0 ? -0.08 : 1.02] as const)) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.08, 8), P.gold);
        pole.position.set(bx, 0.56, 0.92);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.44), P.ulosRed);
        flag.position.set(bx + 0.15, 0.88, 0.92);
        flag.name = 'animated-banner';
        flag.userData.baseRotY = 0;
        flag.userData.phase = idx * 1.4;
        root.add(pole, flag);
      }

      root.add(valleyPad, plungePool, cascade, rampart, palace);
      break;
    }

    case 'balige': {
      // Balai Onan / Galeri Tenun Ulos + 3 Alat Tenun Ulos + Dermaga & Perahu di Permukaan Air Danau Toba
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.4, 1.46), P.stone);
      deck.position.set(-0.2, -0.02, -0.15);

      for (const px of [-0.95, -0.18, 0.55]) {
        for (const pz of [-0.68, 0.38]) {
          const col = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 12), P.woodDark);
          col.position.set(px, 0.54, pz);
          root.add(col);
        }
      }
      const marketRoofBase = new THREE.Mesh(new THREE.ConeGeometry(1.24, 0.5, 4), P.terracotta);
      marketRoofBase.rotation.y = Math.PI / 4;
      marketRoofBase.scale.set(1.25, 1, 0.92);
      marketRoofBase.position.set(-0.2, 1.13, -0.15);
      const marketRoofTop = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.36, 4), P.ijukRoof);
      marketRoofTop.rotation.y = Math.PI / 4;
      marketRoofTop.scale.set(1.2, 1, 0.9);
      marketRoofTop.position.set(-0.2, 1.43, -0.15);

      for (const [lx, lz, rot, mat] of [
        [-0.65, 0.72, 0.18, P.ulosRed],
        [-0.08, 0.75, 0, P.ulosGold],
        [0.48, 0.72, -0.18, P.ulosRed],
      ] as const) {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.68, 0.06), P.woodDark);
        frame.position.set(lx, 0.52, lz);
        frame.rotation.y = rot;
        const textile = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.56), mat);
        textile.position.set(lx + Math.sin(rot) * 0.045, 0.54, lz + Math.cos(rot) * 0.045);
        textile.rotation.y = rot;
        root.add(frame, textile);
      }

      // Dermaga menjulur ke utara (perairan teluk Danau Toba) + tiang pancang + perahu dagang mengapung
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.12, 1.32), P.woodWall);
      pier.position.set(0.28, 0.12, -1.16);
      const pierPiling = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10), P.woodDark);
      pierPiling.position.set(0.28, -0.08, -1.7);

      const boat = buildSculptedSolu(0.58);
      boat.position.set(-0.36, -0.14, -1.42);
      boat.rotation.y = Math.PI * 0.12;
      boat.name = 'animated-boat';
      boat.userData.baseY = -0.14;
      boat.userData.phase = 1.9;
      root.add(deck, marketRoofBase, marketRoofTop, pier, pierPiling, boat);
      break;
    }

    case 'laguboti': {
      // Bale Pasogit Ugamo Malim (Hutatinggi): Kompleks Segi Delapan Putih Bertingkat Tiga + Tugu Pemujaan
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.44, 0.36, 8), P.stone);
      terrace.position.y = -0.02;

      const hall = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.54, 8), P.whitewash);
      hall.position.y = 0.43;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.1, 8), P.crimson);
      band.position.y = 0.64;

      for (const [r, h, y, mat] of [
        [0.98, 0.34, 0.86, P.ijukRoof],
        [0.66, 0.3, 1.16, P.whitewash],
        [0.38, 0.3, 1.42, P.gold],
      ] as const) {
        const tierRoof = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat);
        tierRoof.position.y = y;
        root.add(tierRoof);
      }

      for (const px of [-0.95, 0.95]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.68, 12), P.whitewash);
        pillar.position.set(px, 0.48, 0.72);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), P.gold);
        cap.position.set(px, 0.86, 0.72);
        root.add(pillar, cap);
      }

      root.add(terrace, hall, band);
      break;
    }

    case 'muara': {
      // Pendopo Gondang Sabangunan & Teluk Muara: Panggung Amfiteater + Taganing & Ogung + Solu di Air Danau
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.28, 0.34, 24), P.stone);
      base.position.set(-0.2, -0.04, 0);

      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.68, 12), P.woodDark);
        post.position.set(-0.2 + Math.cos(ang) * 0.72, 0.47, Math.sin(ang) * 0.72);
        root.add(post);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.02, 0.65, 24), P.ijukRoof);
      roof.position.set(-0.2, 1.11, 0);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 12), P.gold);
      finial.position.set(-0.2, 1.51, 0);

      const gongFrame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.12), P.crimson);
      gongFrame.position.set(-0.2, 0.55, 0);
      for (let d = -2; d <= 2; d++) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.28 + Math.abs(d) * 0.02, 12), P.woodWall);
        drum.position.set(-0.2 + d * 0.14, 0.33, 0.14);
        const drumHead = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.02, 12), P.whitewash);
        drumHead.position.set(-0.2 + d * 0.14, 0.48 + Math.abs(d) * 0.01, 0.14);
        root.add(drum, drumHead);
      }
      const ogung = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), P.bronze);
      ogung.rotation.x = Math.PI / 2;
      ogung.position.set(-0.2, 0.43, -0.08);

      const solu = buildSculptedSolu(0.66);
      solu.position.set(1.16, -0.09, -0.52);
      solu.name = 'animated-boat';
      solu.userData.baseY = -0.09;
      solu.userData.phase = 2.6;
      root.add(base, roof, finial, gongFrame, ogung, solu);
      break;
    }

    case 'tarutung': {
      // Lembah Silindung: Bukit Dolok Siatas Barita & Salib Kasih bertangga, Gereja Zending RMG bermenara lonceng, & Kolam Air Soda/Sipoholon
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.66, 0.34, 32), P.stone);
      terrace.position.y = -0.06;

      // Plaza batu Lembah Silindung + tugu penunjuk arah & panji kota berkibar
      const plaza = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.06, 20), P.whitewash);
      plaza.position.set(0.06, 0.12, 0.16);
      const bannerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.9, 8), P.gold);
      bannerPole.position.set(0.14, 0.54, -0.58);
      const bannerCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.44), P.ulosRed);
      bannerCloth.position.set(0.27, 0.72, -0.58);
      bannerCloth.name = 'animated-banner';
      bannerCloth.userData.baseRotY = 0;
      bannerCloth.userData.phase = 0.9;

      // 1. Bukit Hijau Bertingkat Siatas Barita + Tangga Batu + Monumen Salib Kasih
      const hillBase = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.96, 0.34, 24), P.leafHighland);
      hillBase.position.set(-0.56, 0.24, -0.38);
      const hillCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.62, 0.22, 20), P.stone);
      hillCrown.position.set(-0.56, 0.49, -0.38);

      // Anak tangga batu menanjak dari alun-alun ke pelataran Salib Kasih
      for (let s = 0; s < 4; s++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.08, 0.14), P.whitewash);
        step.position.set(-0.32 - s * 0.06, 0.16 + s * 0.085, -0.02 - s * 0.1);
        step.rotation.y = Math.PI * 0.18;
        root.add(step);
      }

      const monumentPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.16, 8), P.whitewash);
      monumentPlinth.position.set(-0.56, 0.66, -0.38);
      const stem = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.32, 0.16), P.whitewash);
      stem.position.set(-0.56, 1.36, -0.38);
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.15), P.whitewash);
      cross.position.set(-0.56, 1.72, -0.38);
      const crossInlay = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.17), P.gold);
      crossInlay.position.set(-0.56, 1.72, -0.38);
      const crossCore = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), P.gold);
      crossCore.position.set(-0.56, 1.72, -0.38);

      // Pohon pinus kecil pengapit bukit Siatas Barita
      for (const [px, pz, sc] of [
        [-1.08, -0.22, 0.85],
        [-0.88, -0.82, 0.72],
      ] as const) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.18 * sc, 8), P.woodDark);
        trunk.position.set(px, 0.16 + 0.09 * sc, pz);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.15 * sc, 0.38 * sc, 10), P.leafRich);
        cone.position.set(px, 0.16 + 0.3 * sc, pz);
        root.add(trunk, cone);
      }

      // 2. Kompleks Gereja Zending & Pendidikan RMG bermenara lonceng di tepi timur
      const churchDeck = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.12, 0.82), P.stone);
      churchDeck.position.set(0.68, 0.14, 0.18);
      const hall = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 0.64), P.whitewash);
      hall.position.set(0.68, 0.4, 0.22);
      const gableRoof = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.4, 4), P.terracotta);
      gableRoof.rotation.y = Math.PI / 4;
      gableRoof.scale.set(1.22, 1, 0.92);
      gableRoof.position.set(0.68, 0.8, 0.22);

      // Pintu kayu gerbang gereja + jendela gelap
      const churchDoor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.04), P.woodDark);
      churchDoor.position.set(0.68, 0.32, 0.55);
      for (const wx of [0.42, 0.94]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.03), P.ijukRoof);
        win.position.set(wx, 0.44, 0.55);
        root.add(win);
      }
      for (const wz of [0.06, 0.34]) {
        const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.12), P.ijukRoof);
        sideWin.position.set(1.15, 0.44, wz);
        root.add(sideWin);
      }

      // Menara lonceng putih + kubah merah/emas di fasad utara gereja
      const belfry = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.28), P.whitewash);
      belfry.position.set(0.68, 0.82, -0.06);
      const belfryBand = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.3), P.crimson);
      belfryBand.position.set(0.68, 1.05, -0.06);
      const belfrySpire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.36, 4), P.terracotta);
      belfrySpire.rotation.y = Math.PI / 4;
      belfrySpire.position.set(0.68, 1.34, -0.06);
      const belfryFinial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), P.gold);
      belfryFinial.position.set(0.68, 1.54, -0.06);

      // 3. Pemandian Air Soda Parbubu & Batu Kapur Panas Sipoholon + Gazebo Kayu
      const poolRimOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.14, 24), P.whitewash);
      poolRimOuter.position.set(-0.36, 0.14, 0.78);
      const poolRimInner = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.12, 24), P.stone);
      poolRimInner.position.set(-0.36, 0.17, 0.78);
      const mineralWater = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.04, 24), P.poolWater);
      mineralWater.position.set(-0.36, 0.215, 0.78);

      // Formasi batu kapur belerang Sipoholon di tepi barat kolam
      const sulfurRock1 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), P.whitewash);
      sulfurRock1.scale.set(1.2, 0.85, 0.9);
      sulfurRock1.position.set(-0.84, 0.22, 0.72);
      const sulfurRock2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 1), P.gold);
      sulfurRock2.scale.set(1.0, 0.75, 1.0);
      sulfurRock2.position.set(-0.74, 0.2, 0.92);

      // Gazebo kecil tepi pemandian air soda
      for (const [gx, gz] of [
        [-0.02, 0.98],
        [0.24, 0.98],
        [-0.02, 1.2],
        [0.24, 1.2],
      ] as const) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.34, 8), P.woodDark);
        post.position.set(gx, 0.28, gz);
        root.add(post);
      }
      const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), P.ijukRoof);
      gazeboRoof.rotation.y = Math.PI / 4;
      gazeboRoof.position.set(0.11, 0.52, 1.09);

      root.add(
        terrace,
        plaza,
        bannerPole,
        bannerCloth,
        hillBase,
        hillCrown,
        monumentPlinth,
        stem,
        cross,
        crossInlay,
        crossCore,
        churchDeck,
        hall,
        gableRoof,
        churchDoor,
        belfry,
        belfryBand,
        belfrySpire,
        belfryFinial,
        poolRimOuter,
        poolRimInner,
        mineralWater,
        sulfurRock1,
        sulfurRock2,
        gazeboRoof,
      );
      break;
    }

    case 'danau-toba': {
      // Perahu Agung Solu Bolon seremonial berlayar di tengah kaldera Danau Toba
      const soluBolon = buildSculptedSolu(1.42, true);
      soluBolon.name = 'animated-boat';
      soluBolon.userData.baseY = 0.0;
      soluBolon.userData.phase = 0;
      root.add(soluBolon);
      break;
    }

    case 'berastagi':
    case 'desa-lingga':
    case 'desa-dokan': {
      // Arsitektur Karo: Siwaluh Jabu dengan atap ijuk empat sisi bersilang tanduk + Geriten + lanskap pegunungan Sibayak
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.54, 0.26, 28), P.stone);
      terrace.position.y = -0.04;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.14, 1.46), P.stone);
      plinth.position.y = 0.14;

      // Kolong tiang kayu Siwaluh Jabu
      for (const px of [-0.46, 0, 0.46]) {
        for (const pz of [-0.46, 0, 0.46]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.46, 10), P.woodDark);
          post.position.set(px, 0.4, pz);
          root.add(post);
        }
      }
      const wallBox = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 1.16), P.woodWall);
      wallBox.position.y = 0.64;

      // Atap limas bertingkat khas Karo + silangan tanduk emas pada puncak 4 arah (Ayo-ayo)
      const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.56, 4), P.ijukRoof);
      lowerRoof.rotation.y = Math.PI / 4;
      lowerRoof.position.y = 1.06;
      const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.48, 4), P.ijukRoof);
      upperRoof.rotation.y = Math.PI / 4;
      upperRoof.position.y = 1.38;

      for (const rotY of [0, Math.PI / 2]) {
        const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.055), P.crimson);
        crossArm.rotation.y = rotY;
        crossArm.position.y = 1.54;
        const capA = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), P.gold);
        capA.position.set(Math.cos(rotY) * 0.46, 1.62, -Math.sin(rotY) * 0.46);
        const capB = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), P.gold);
        capB.position.set(-Math.cos(rotY) * 0.46, 1.62, Math.sin(rotY) * 0.46);
        root.add(crossArm, capA, capB);
      }

      // Geriten mungil di halaman samping
      const geritenBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.34, 8), P.woodDark);
      geritenBase.position.set(0.86, 0.24, 0.52);
      const geritenRoof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.34, 4), P.ijukRoof);
      geritenRoof.rotation.y = Math.PI / 4;
      geritenRoof.position.set(0.86, 0.56, 0.52);

      // Lentera hanggar malam
      const karoLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#FFE8A6', emissive: '#E5A832', emissiveIntensity: 0.45 }),
      );
      karoLamp.position.set(0, 0.72, 0.62);
      karoLamp.name = 'night-glow-accent';

      const pineCluster = buildHariaraTree(placeSlug === 'berastagi' ? 0.85 : 0.72, true);
      pineCluster.position.set(-0.92, 0.08, -0.58);

      root.add(terrace, plinth, wallBox, lowerRoof, upperRoof, geritenBase, geritenRoof, karoLamp, pineCluster);
      break;
    }

    case 'pematang-purba':
    case 'pematang-raya':
    case 'sidamanik': {
      // Wilayah Simalungun: Istana Rumah Bolon Purba (pematang-purba/raya) & Hamparan Kebun Teh Bertingkat (sidamanik)
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.56, 0.26, 28), P.stone);
      terrace.position.y = -0.04;
      root.add(terrace);

      if (placeSlug === 'sidamanik') {
        // 3 teras hijau kebun teh + joglo peristirahatan teh Simalungun
        for (const [r, h, y, col] of [
          [1.22, 0.14, 0.14, P.leafRich],
          [0.92, 0.15, 0.28, P.leafHighland],
          [0.58, 0.14, 0.42, P.leafRich],
        ] as const) {
          const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 24), col);
          tier.position.y = y;
          root.add(tier);
        }
        const teaPavilion = buildSculptedRuma({ scale: 0.56, openSopo: true });
        teaPavilion.position.set(0, 0.49, 0);
        const waterfall = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.65), P.waterfall);
        waterfall.rotation.y = Math.PI * 0.18;
        waterfall.position.set(0.68, 0.34, 0.68);
        waterfall.name = 'animated-waterfall';
        root.add(teaPavilion, waterfall);
      } else {
        // Rumah Bolon Istana Raja Purba (panjang & gagah bermotif merah-putih-hitam Simalungun)
        const bolon = buildSculptedRuma({ scale: 0.94, openSopo: false });
        bolon.scale.set(0.95, 1.0, 1.24);
        bolon.position.set(-0.18, 0.08, 0);
        const balaiPendapa = buildSculptedRuma({ scale: 0.58, openSopo: true });
        balaiPendapa.position.set(0.84, 0.08, 0.46);
        balaiPendapa.rotation.y = -Math.PI * 0.38;
        const gatePole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.95, 8), P.gold);
        gatePole.position.set(-0.92, 0.56, 0.64);
        const royalBanner = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.48), P.ulosGold);
        royalBanner.position.set(-0.78, 0.78, 0.64);
        royalBanner.name = 'animated-banner';
        royalBanner.userData.baseRotY = 0;
        royalBanner.userData.phase = 0.8;
        root.add(bolon, balaiPendapa, gatePole, royalBanner);
      }
      break;
    }

    case 'sidikalang':
    case 'salak-pakpak': {
      // Wilayah Pakpak: Sapo Jojong rumah adat kayu tinggi + Teras Kopi Arabika Sidikalang
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.48, 0.26, 28), P.stone);
      terrace.position.y = -0.04;
      const sapo = buildSculptedRuma({ scale: 0.86, openSopo: placeSlug === 'salak-pakpak' });
      sapo.position.set(-0.22, 0.08, -0.1);
      // Gugus semak kopi & lentera halaman Pakpak
      for (const [cx, cz] of [
        [0.72, 0.42],
        [0.92, 0.14],
        [0.64, -0.44],
      ] as const) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 1), P.leafRich);
        bush.position.set(cx, 0.22, cz);
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), P.crimson);
        berry.position.set(cx, 0.34, cz);
        root.add(bush, berry);
      }
      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.065, 10, 8),
        new THREE.MeshStandardMaterial({ color: '#FFE69E', emissive: '#E5A832', emissiveIntensity: 0.5 }),
      );
      lantern.position.set(0.32, 0.62, 0.66);
      lantern.name = 'night-glow-accent';
      root.add(terrace, sapo, lantern);
      break;
    }

    case 'padangsidimpuan':
    case 'panyabungan':
    case 'huta-godang': {
      // Wilayah Angkola & Mandailing: Bagas Godang megah hitam-putih + Sopo Godang + Panggung Gordang Sambilan (9 gendang)
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.44, 1.6, 0.28, 32), P.stone);
      terrace.position.y = -0.04;

      const bagas = buildSculptedRuma({ scale: 0.9, openSopo: false });
      bagas.position.set(-0.42, 0.09, -0.22);
      bagas.rotation.y = Math.PI * 0.12;

      // Tarup khas mandailing berstrip putih-hitam & kuncup emas
      const crownPin = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 8), P.gold);
      crownPin.position.set(-0.42, 1.54, -0.22);

      // Balai Sopo Godang (tempat Gordang Sambilan / musyawarah raja)
      const sopoGodang = buildSculptedRuma({ scale: 0.62, openSopo: true });
      sopoGodang.position.set(0.68, 0.09, 0.34);
      sopoGodang.rotation.y = -Math.PI * 0.4;

      // Deretan 9 gendang Gordang Sambilan di pelataran depan (Mandailing) atau Tugu Salak (Angkola)
      if (placeSlug === 'padangsidimpuan') {
        const tuguPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.34, 16), P.stone);
        tuguPedestal.position.set(0.24, 0.26, 0.72);
        const salakSculpt = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 14), P.terracotta);
        salakSculpt.rotation.x = Math.PI;
        salakSculpt.position.set(0.24, 0.62, 0.72);
        root.add(tuguPedestal, salakSculpt);
      } else {
        const drumRack = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.06, 0.18), P.woodDark);
        drumRack.position.set(0.06, 0.18, 0.74);
        root.add(drumRack);
        for (let g = 0; g < 9; g++) {
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.18, 8), P.woodWall);
          drum.rotation.x = 0.35;
          drum.position.set(-0.26 + g * 0.075, 0.27, 0.74);
          root.add(drum);
        }
      }

      const lantern = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 12, 8),
        new THREE.MeshStandardMaterial({ color: '#FFE69E', emissive: '#E5B242', emissiveIntensity: 0.5 }),
      );
      lantern.position.set(-0.08, 0.74, 0.48);
      lantern.name = 'night-glow-accent';

      const yardTree = buildHariaraTree(0.76);
      yardTree.position.set(-0.98, 0.09, 0.62);

      root.add(terrace, bagas, crownPin, sopoGodang, lantern, yardTree);
      break;
    }

    case 'barus':
    default: {
      // Barus (Kota Tua Fansur): Pelabuhan Niaga berpondasi batu karang + Dermaga Kayu + Mercusuar + Kapal Layar di Laut Terbuka
      const quay = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.42, 1.24), P.stone);
      quay.position.set(0.14, -0.02, 0.04);

      const jetty = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 0.34), P.woodWall);
      jetty.position.set(-0.62, 0.05, 0.24);
      for (const pz of [0.12, 0.36]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.42, 10), P.woodDark);
        piling.position.set(-0.96, -0.1, pz);
        root.add(piling);
      }
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.18, 10), P.gold);
      bollard.position.set(-0.98, 0.16, 0.12);

      const warehouse = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.68), P.whitewash);
      warehouse.position.set(0.42, 0.4, -0.14);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.36, 4), P.terracotta);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.22, 1, 0.92);
      roof.position.set(0.42, 0.8, -0.14);

      for (let b = 0; b < 3; b++) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 12), P.woodWall);
        barrel.position.set(-0.1 + b * 0.18, 0.29, 0.42);
        root.add(barrel);
      }

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.18, 8), P.whitewash);
      tower.position.set(-0.56, 0.74, -0.24);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), P.gold);
      lantern.position.set(-0.56, 1.4, -0.24);

      // Kapal layar dagang berlabuh sejajar pantai di perairan Samudra Hindia (bebas dari bibir pasir & tepi lempeng)
      const ship = buildSculptedSolu(0.68);
      ship.position.set(-1.14, -0.18, 0.28);
      ship.rotation.y = Math.PI * 0.04;
      ship.name = 'animated-boat';
      ship.userData.baseY = -0.18;
      ship.userData.phase = 3.1;

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 1.02, 8), P.woodDark);
      mast.position.set(0, 0.54, 0);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.72), P.ulosGold);
      sail.rotation.y = Math.PI / 3;
      sail.position.set(0.04, 0.64, 0.02);
      sail.name = 'animated-banner';
      sail.userData.baseRotY = Math.PI / 3;
      sail.userData.phase = 2.2;
      ship.add(mast, sail);

      const kapurTree = buildHariaraTree(0.75);
      kapurTree.position.set(0.95, 0.16, 0.36);

      root.add(quay, jetty, bollard, warehouse, roof, tower, lantern, ship, kapurTree);
      break;
    }
  }

  enableShadows(root);
  return root;
}
