import * as THREE from 'three';
import {
  getBinduMatoguTexture,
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
  ebonyWood: THREE.MeshStandardMaterial;
  gorgaWall: THREE.MeshStandardMaterial;
  binduGable: THREE.MeshStandardMaterial;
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
  lampGlow: THREE.MeshStandardMaterial;
}

let cachedPalette: LandmarkPalette | null = null;

function getPalette(): LandmarkPalette {
  if (cachedPalette) return cachedPalette;

  const gorga = getGorgaTextures();
  const bindu = getBinduMatoguTexture();
  const ijuk = getIjukTextures();
  const wood = getWoodTextures();
  const stone = getStoneTextures();
  const ulosRedTex = getUlosTexture('red');
  const ulosGoldTex = getUlosTexture('gold');
  const waterNormal = getWaterNormalMap();

  cachedPalette = {
    woodDark: new THREE.MeshStandardMaterial({
      color: '#6E432F',
      ...(wood.map ? { map: wood.map } : {}),
      ...(wood.bumpMap ? { bumpMap: wood.bumpMap, bumpScale: 0.03 } : {}),
      roughness: 0.78,
    }),
    woodWall: new THREE.MeshStandardMaterial({
      color: '#A6704F',
      ...(wood.map ? { map: wood.map } : {}),
      ...(wood.bumpMap ? { bumpMap: wood.bumpMap, bumpScale: 0.035 } : {}),
      roughness: 0.74,
    }),
    ebonyWood: new THREE.MeshStandardMaterial({
      color: '#3B302C',
      ...(wood.map ? { map: wood.map } : {}),
      ...(wood.bumpMap ? { bumpMap: wood.bumpMap, bumpScale: 0.03 } : {}),
      roughness: 0.7,
    }),
    gorgaWall: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      ...(gorga.map ? { map: gorga.map } : {}),
      ...(gorga.bumpMap ? { bumpMap: gorga.bumpMap, bumpScale: 0.05 } : {}),
      roughness: 0.65,
    }),
    binduGable: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      ...(bindu ? { map: bindu } : {}),
      roughness: 0.66,
      side: THREE.DoubleSide,
    }),
    ijukRoof: new THREE.MeshStandardMaterial({
      color: '#5F534C',
      ...(ijuk.map ? { map: ijuk.map } : {}),
      ...(ijuk.bumpMap ? { bumpMap: ijuk.bumpMap, bumpScale: 0.08 } : {}),
      roughness: 0.84,
      side: THREE.DoubleSide,
    }),
    stone: new THREE.MeshStandardMaterial({
      color: '#A59E92',
      ...(stone.map ? { map: stone.map } : {}),
      ...(stone.bumpMap ? { bumpMap: stone.bumpMap, bumpScale: 0.06 } : {}),
      roughness: 0.88,
    }),
    whitewash: new THREE.MeshStandardMaterial({
      color: '#F5EFE3',
      ...(stone.bumpMap ? { bumpMap: stone.bumpMap, bumpScale: 0.02 } : {}),
      roughness: 0.74,
    }),
    crimson: new THREE.MeshStandardMaterial({
      color: '#A62D24',
      roughness: 0.54,
    }),
    gold: new THREE.MeshStandardMaterial({
      color: '#D9A03C',
      roughness: 0.34,
      metalness: 0.38,
    }),
    bronze: new THREE.MeshStandardMaterial({
      color: '#AD7E38',
      roughness: 0.34,
      metalness: 0.6,
    }),
    leafRich: new THREE.MeshStandardMaterial({
      color: '#3D683B',
      roughness: 0.82,
    }),
    leafHighland: new THREE.MeshStandardMaterial({
      color: '#2F5535',
      roughness: 0.86,
    }),
    ulosRed: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      ...(ulosRedTex ? { map: ulosRedTex } : {}),
      roughness: 0.8,
      side: THREE.DoubleSide,
    }),
    ulosGold: new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      ...(ulosGoldTex ? { map: ulosGoldTex } : {}),
      roughness: 0.78,
      side: THREE.DoubleSide,
    }),
    terracotta: new THREE.MeshStandardMaterial({
      color: '#BF6242',
      ...(stone.bumpMap ? { bumpMap: stone.bumpMap, bumpScale: 0.03 } : {}),
      roughness: 0.78,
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
    lampGlow: new THREE.MeshStandardMaterial({
      color: '#FFE69E',
      emissive: '#E5B242',
      emissiveIntensity: 0.65,
      roughness: 0.25,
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
    // Sopo memiliki lantai panggung terbuka, langkan kayu & tangga naik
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
    for (const rz of [-0.62, 0.62]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.14), P.woodDark);
      bench.position.set(0, 0.74, rz);
      house.add(bench);
    }
  } else {
    // Badan rumah berdinding Gorga bertekstur + pintu masuk, jendela berbingkai & tangga bertingkat
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.44, 1.48), P.woodWall);
    body.position.y = 0.88;
    house.add(body);

    const gorgaFacade = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.32, 1.5), P.gorgaWall);
    gorgaFacade.position.y = 0.9;
    house.add(gorgaFacade);

    // Pintu utama & jendela samping kiri-kanan
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.04), P.ebonyWood);
    door.position.set(0, 0.87, 0.75);
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.025), P.crimson);
    doorFrame.position.set(0, 0.88, 0.742);
    house.add(doorFrame, door);

    for (const sx of [-0.585, 0.585]) {
      for (const wz of [-0.34, 0.34]) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, 0.18), P.ebonyWood);
        win.position.set(sx, 0.92, wz);
        const winSill = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.035, 0.22), P.gold);
        winSill.position.set(sx, 0.83, wz);
        house.add(win, winSill);
      }
    }

    // Balkon depan (songkor/paranginan) + tangga beranak tangga ganjil & pegangan tangan
    const veranda = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.32), P.woodDark);
    veranda.position.set(0, 0.68, 0.86);
    house.add(veranda);

    for (let st = 0; st < 5; st++) {
      const tread = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.09), P.woodWall);
      tread.position.set(0, 0.16 + st * 0.11, 1.12 - st * 0.055);
      house.add(tread);
    }
    for (const rx of [-0.18, 0.18]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.54, 0.04), P.crimson);
      rail.rotation.x = -Math.PI * 0.17;
      rail.position.set(rx, 0.42, 0.98);
      house.add(rail);
    }
  }

  // Atap Ijuk Pelana Kerbau yang halus & kontinu
  const roofGeo = createSmoothSaddleRoofGeometry(2.1, 0.86, 0.86, 0.38, 0.24);
  const roof = new THREE.Mesh(roofGeo, P.ijukRoof);
  roof.position.y = openSopo ? 1.04 : 1.08;
  house.add(roof);

  // Tanduk emas depan & belakang + ukiran Singa-singa 3D bermahkota
  const roofBaseY = openSopo ? 1.04 : 1.08;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.32, 16), P.gold);
  horn.rotation.x = Math.PI * 0.22;
  horn.position.set(0, roofBaseY + 1.32, 1.24);
  const rearHorn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 12), P.gold);
  rearHorn.rotation.x = -Math.PI * 0.2;
  rearHorn.position.set(0, roofBaseY + 1.18, -1.18);
  house.add(horn, rearHorn);

  const singaHead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.14), P.crimson);
  singaHead.position.set(0, roofBaseY + 0.44, 0.88);
  const singaSnout = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), P.gold);
  singaSnout.position.set(0, roofBaseY + 0.42, 0.95);
  house.add(singaHead, singaSnout);

  enableShadows(house);
  house.scale.setScalar(scale);
  return house;
}

/** Pohon Hariara / Beringin Suci berkanopi organik halus dengan akar gantung. */
function buildHariaraTree(scale = 1, highland = false): THREE.Group {
  const P = getPalette();
  const tree = new THREE.Group();

  // Akar penopang & batang berlekuk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, 0.62, 14), P.woodDark);
  trunk.position.y = 0.31;
  tree.add(trunk);

  for (let r = 0; r < 3; r++) {
    const ang = (r / 3) * Math.PI * 2 + 0.4;
    const rootVine = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.48, 6), P.woodDark);
    rootVine.position.set(Math.cos(ang) * 0.22, 0.36, Math.sin(ang) * 0.22);
    tree.add(rootVine);
  }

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

/** Pohon Pinus Toba/Karo (Pinus merkusii) bertingkat kerucut. */
function buildPineTree(scale = 1): THREE.Group {
  const P = getPalette();
  const pine = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.52, 8), P.woodDark);
  trunk.position.y = 0.26;
  pine.add(trunk);
  for (const [r, h, y] of [
    [0.32, 0.44, 0.55],
    [0.24, 0.4, 0.82],
    [0.16, 0.34, 1.06],
  ] as const) {
    const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), P.leafHighland);
    tier.position.y = y;
    pine.add(tier);
  }
  enableShadows(pine);
  pine.scale.setScalar(scale);
  return pine;
}

/** Rumpun Salak Pondoh Padangsidimpuan/Mandailing berdaun pelepah menyirip & tandan buah. */
function buildSalakClump(scale = 1): THREE.Group {
  const P = getPalette();
  const clump = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.56, 4), P.leafRich);
    frond.scale.set(1.4, 1, 0.28);
    frond.position.set(Math.cos(ang) * 0.14, 0.26, Math.sin(ang) * 0.14);
    frond.rotation.y = -ang + Math.PI / 2;
    frond.rotation.x = 0.52;
    clump.add(frond);
  }
  const fruit = new THREE.Mesh(new THREE.DodecahedronGeometry(0.09, 0), P.terracotta);
  fruit.position.set(0, 0.08, 0);
  clump.add(fruit);
  enableShadows(clump);
  clump.scale.setScalar(scale);
  return clump;
}

/** Tiang Lentera Halaman bertudung kayu (menggantikan bola melayang). */
function buildLanternPost(x: number, baseY: number, z: number, height = 0.48): THREE.Group {
  const P = getPalette();
  const grp = new THREE.Group();
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, height, 8), P.woodDark);
  post.position.y = height * 0.5;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), P.lampGlow);
  bulb.position.y = height + 0.03;
  bulb.name = 'night-glow-accent';
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.07, 4), P.ijukRoof);
  cap.rotation.y = Math.PI / 4;
  cap.position.y = height + 0.085;
  grp.add(post, bulb, cap);
  grp.position.set(x, baseY, z);
  return grp;
}

/** Sosok Warga / Penari / Pengrajin Adat Batak berbalut Ulos untuk menghidupkan pelataran. */
function buildVillagerFigure(
  x: number,
  baseY: number,
  z: number,
  rotY: number,
  useGoldUlos = false,
): THREE.Group {
  const P = getPalette();
  const fig = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.055, 0.18, 10),
    useGoldUlos ? P.ulosGold : P.ulosRed,
  );
  body.position.y = 0.11;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), P.woodWall);
  head.position.y = 0.235;
  const sortali = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, 0.025, 10), P.crimson);
  sortali.position.y = 0.255;
  fig.add(body, head, sortali);
  fig.position.set(x, baseY, z);
  fig.rotation.y = rotY;
  return fig;
}

/** Lesung Padi kayu bercekung lengkap dengan alu penumbuk. */
function buildLosungProps(x: number, baseY: number, z: number, rotY = 0): THREE.Group {
  const P = getPalette();
  const grp = new THREE.Group();
  const trough = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.14), P.woodDark);
  trough.position.y = 0.05;
  const hollow = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.08), P.ebonyWood);
  hollow.position.y = 0.092;
  const alu = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.34, 8), P.woodWall);
  alu.rotation.z = 0.35;
  alu.position.set(0.08, 0.18, 0.04);
  grp.add(trough, hollow, alu);
  grp.position.set(x, baseY, z);
  grp.rotation.y = rotY;
  return grp;
}

/** Rumah Adat Karo Siwaluh Jabu: layar segitiga Ayo di 4 sisi, Tanduk Kerbau menyilang & beranda Ture. */
function buildSiwaluhJabu(sx: number, sz: number, rotY: number, scale = 1.0): THREE.Group {
  const P = getPalette();
  const jabu = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.14, 1.44), P.stone);
  plinth.position.y = 0.14;
  jabu.add(plinth);
  for (const px of [-0.46, 0, 0.46]) {
    for (const pz of [-0.46, 0, 0.46]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.44, 10), P.woodDark);
      post.position.set(px, 0.39, pz);
      jabu.add(post);
    }
  }
  const wallBox = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 1.12), P.woodWall);
  wallBox.position.y = 0.62;
  const lowerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.56, 4), P.ijukRoof);
  lowerRoof.rotation.y = Math.PI / 4;
  lowerRoof.position.y = 1.04;
  const upperRoof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.48, 4), P.ijukRoof);
  upperRoof.rotation.y = Math.PI / 4;
  upperRoof.position.y = 1.36;
  jabu.add(wallBox, lowerRoof, upperRoof);

  // Layar anyaman Ayo Karo di keempat sisi + beranda Ture + tangga
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const ayo = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.28, 3), P.binduGable);
    ayo.position.set(Math.sin(ang) * 0.5, 1.14, Math.cos(ang) * 0.5);
    ayo.rotation.y = ang;
    jabu.add(ayo);
  }
  const ture = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.24), P.woodWall);
  ture.position.set(0, 0.52, 0.66);
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.06), P.woodDark);
  ladder.rotation.x = -0.36;
  ladder.position.set(0, 0.31, 0.78);
  jabu.add(ture, ladder);

  for (const armRot of [0, Math.PI / 2]) {
    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.048, 0.058), P.crimson);
    crossArm.rotation.y = armRot;
    crossArm.position.y = 1.54;
    const hornA = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), P.gold);
    hornA.position.set(Math.cos(armRot) * 0.47, 1.63, -Math.sin(armRot) * 0.47);
    hornA.rotation.z = -Math.cos(armRot) * 0.35;
    const hornB = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 8), P.gold);
    hornB.position.set(-Math.cos(armRot) * 0.47, 1.63, Math.sin(armRot) * 0.47);
    hornB.rotation.z = Math.cos(armRot) * 0.35;
    jabu.add(crossArm, hornA, hornB);
  }
  jabu.position.set(sx, 0, sz);
  jabu.rotation.y = rotY;
  jabu.scale.setScalar(scale);
  return jabu;
}

/** Jambur Karo terbuka beratap limas bertanduk untuk musyawarah & pesta adat. */
function buildKaroJambur(scale = 0.68): THREE.Group {
  const P = getPalette();
  const jambur = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 1.12), P.woodWall);
  deck.position.y = 0.18;
  jambur.add(deck);
  for (const px of [-0.54, 0, 0.54]) {
    for (const pz of [-0.42, 0.42]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.52, 8), P.woodDark);
      post.position.set(px, 0.46, pz);
      jambur.add(post);
    }
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.58, 4), P.ijukRoof);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.22, 1, 0.94);
  roof.position.y = 1.0;
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.06), P.crimson);
  ridge.position.y = 1.28;
  const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8), P.gold);
  hornL.position.set(-0.34, 1.36, 0);
  const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.16, 8), P.gold);
  hornR.position.set(0.34, 1.36, 0);
  jambur.add(roof, ridge, hornL, hornR);
  enableShadows(jambur);
  jambur.scale.setScalar(scale);
  return jambur;
}

/** Geriten Karo bertiang panggung tinggi, dinding ayo & atap bertanduk. */
function buildKaroGeriten(x: number, y: number, z: number): THREE.Group {
  const P = getPalette();
  const g = new THREE.Group();
  for (const px of [-0.14, 0.14]) {
    for (const pz of [-0.14, 0.14]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.36, 8), P.woodDark);
      leg.position.set(px, 0.18, pz);
      g.add(leg);
    }
  }
  const chamber = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.36), P.binduGable);
  chamber.position.y = 0.46;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.38, 4), P.ijukRoof);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.76;
  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 8), P.gold);
  horn.position.y = 1.0;
  g.add(chamber, roof, horn);
  g.position.set(x, y, z);
  return g;
}

/** Rumah Bolon Simalungun memanjang khas Istana Pematang Purba dengan tanduk suleppat ganda. */
function buildSimalungunBolon(scale = 0.94): THREE.Group {
  const P = getPalette();
  const bolon = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 2.24), P.stone);
  base.position.y = 0.07;
  bolon.add(base);
  for (const px of [-0.48, 0.48]) {
    for (const pz of [-0.82, -0.28, 0.28, 0.82]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.5, 10), P.woodDark);
      post.position.set(px, 0.38, pz);
      bolon.add(post);
    }
  }
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.4, 1.88), P.woodWall);
  body.position.y = 0.82;
  const frieze = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 1.92), P.gorgaWall);
  frieze.position.y = 0.94;
  const stair = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.48, 0.26), P.woodDark);
  stair.rotation.x = -0.34;
  stair.position.set(0, 0.38, 1.06);

  const roofGeo = createSmoothSaddleRoofGeometry(2.42, 0.88, 0.92, 0.24, 0.14);
  const roof = new THREE.Mesh(roofGeo, P.ijukRoof);
  roof.position.y = 1.02;

  // Tanduk suleppat bersilang di kedua ujung rabung
  for (const rz of [-1.22, 1.22]) {
    for (const side of [-1, 1]) {
      const suleppat = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.26, 8), P.gold);
      suleppat.position.set(side * 0.08, 2.1, rz);
      suleppat.rotation.z = -side * 0.48;
      bolon.add(suleppat);
    }
  }
  bolon.add(body, frieze, stair, roof);
  enableShadows(bolon);
  bolon.scale.setScalar(scale);
  return bolon;
}

/** Balei Bolon Simalungun terbuka panjang untuk musyawarah raja & rakyat. */
function buildBalaiBolon(scale = 0.64): THREE.Group {
  const P = getPalette();
  const balai = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.54), P.woodWall);
  deck.position.y = 0.16;
  balai.add(deck);
  for (const px of [-0.46, 0.46]) {
    for (const pz of [-0.58, 0, 0.58]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.046, 0.56, 8), P.woodDark);
      col.position.set(px, 0.46, pz);
      balai.add(col);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.26), P.woodDark);
    bench.position.set(px * 0.84, 0.26, 0);
    balai.add(bench);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.96, 0.54, 4), P.ijukRoof);
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(0.96, 1, 1.32);
  roof.position.y = 1.0;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.06, 1.32), P.crimson);
  trim.position.y = 0.74;
  balai.add(roof, trim);
  enableShadows(balai);
  balai.scale.setScalar(scale);
  return balai;
}

/** Sapo Jojong Pakpak beratap ijuk sangat tinggi & curam menjulang. */
function buildPakpakSapoJojong(scale = 0.86): THREE.Group {
  const P = getPalette();
  const sapo = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.14, 1.36), P.stone);
  plinth.position.y = 0.07;
  sapo.add(plinth);
  for (const px of [-0.38, 0.38]) {
    for (const pz of [-0.44, 0.44]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.052, 0.42, 10), P.ebonyWood);
      post.position.set(px, 0.34, pz);
      sapo.add(post);
    }
  }
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.32, 1.06), P.woodWall);
  wall.position.y = 0.7;
  const gerga = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 1.1), P.binduGable);
  gerga.position.y = 0.78;
  // Atap jojong super tinggi (2.4x tinggi dinding)
  const steepRoof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.18, 4), P.ijukRoof);
  steepRoof.rotation.y = Math.PI / 4;
  steepRoof.scale.set(1.02, 1, 1.16);
  steepRoof.position.y = 1.44;
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 8), P.gold);
  crest.position.y = 2.08;
  const ladder = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.06), P.woodDark);
  ladder.rotation.x = -0.35;
  ladder.position.set(0, 0.34, 0.62);
  sapo.add(wall, gerga, steepRoof, crest, ladder);
  enableShadows(sapo);
  sapo.scale.setScalar(scale);
  return sapo;
}

/** Bagas Godang & Sopo Godang Angkola–Mandailing: kayu hitam eboni, atap tarup lurus & gevel Bindu Matogu. */
function buildMandailingBagas(opts: { scale?: number; openSopo?: boolean } = {}): THREE.Group {
  const { scale = 0.88, openSopo = false } = opts;
  const P = getPalette();
  const bagas = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 1.78), P.stone);
  base.position.y = 0.07;
  bagas.add(base);

  for (const px of [-0.48, 0, 0.48]) {
    for (const pz of [-0.62, 0, 0.62]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.062, 0.5, 12), P.ebonyWood);
      pillar.position.set(px, 0.38, pz);
      bagas.add(pillar);
    }
  }

  if (openSopo) {
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 1.48), P.woodWall);
    deck.position.y = 0.65;
    bagas.add(deck);
    for (const px of [-0.46, 0.46]) {
      for (const pz of [-0.56, 0.56]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.36, 10), P.ebonyWood);
        col.position.set(px, 0.85, pz);
        bagas.add(col);
      }
    }
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.44, 1.44), P.ebonyWood);
    body.position.y = 0.85;
    const bolang = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 1.48), P.binduGable);
    bolang.position.y = 0.96;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.34, 0.04), P.woodWall);
    door.position.set(0, 0.84, 0.74);
    const stair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.24), P.woodWall);
    stair.rotation.x = -0.35;
    stair.position.set(0, 0.38, 0.86);
    bagas.add(body, bolang, door, stair);
  }

  // Atap Tarup lurus Mandailing + segitiga Tutup Ari Bindu Matogu depan/belakang
  const roofY = openSopo ? 1.02 : 1.06;
  const tarup = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.76, 4), P.ijukRoof);
  tarup.rotation.y = Math.PI / 4;
  tarup.scale.set(1.06, 1, 1.38);
  tarup.position.y = roofY + 0.38;
  bagas.add(tarup);

  for (const gz of [-0.74, 0.74]) {
    const gable = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.42, 3), P.binduGable);
    gable.position.set(0, roofY + 0.24, gz);
    gable.rotation.y = gz > 0 ? 0 : Math.PI;
    bagas.add(gable);
  }

  const topCrown = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.24, 8), P.gold);
  topCrown.position.y = roofY + 0.86;
  bagas.add(topCrown);

  enableShadows(bagas);
  bagas.scale.setScalar(scale);
  return bagas;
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
  halo.position.y = placeSlug === 'danau-toba' ? 0.002 : 0.07;
  halo.name = 'selection-halo';
  root.add(halo);

  switch (placeSlug) {
    case 'pulau-samosir': {
      // Huta Adat Samosir: Ruma Bolon berhadapan dengan Sopo Lumbung di Alaman + Tembok Parik + Harbangan + Losung + Jemur Ulos + Warga
      const alaman = new THREE.Mesh(new THREE.CylinderGeometry(1.56, 1.74, 0.62, 36), P.stone);
      alaman.position.y = -0.23;
      const ruma = buildSculptedRuma({ scale: 0.96, openSopo: false });
      ruma.position.set(-0.58, 0.08, -0.18);
      ruma.rotation.y = Math.PI * 0.16;

      const sopo = buildSculptedRuma({ scale: 0.74, openSopo: true });
      sopo.position.set(0.68, 0.08, 0.36);
      sopo.rotation.y = -Math.PI * 0.84;

      // Tembok batu Parik & gerbang Harbangan kecil
      const parik = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 0.16), P.stone);
      parik.position.set(-0.18, 0.2, 1.12);
      for (const gx of [0.54, 0.88]) {
        const gPost = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.14), P.stone);
        gPost.position.set(gx, 0.29, 1.08);
        root.add(gPost);
      }
      const gCap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.14), P.gorgaWall);
      gCap.position.set(0.71, 0.52, 1.08);

      // Rak tenun Ulos, Lesung padi, Lentera halaman, & Warga
      for (const rx of [-0.14, 0.24]) {
        const rp = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.36, 8), P.woodDark);
        rp.position.set(rx, 0.26, -0.78);
        root.add(rp);
      }
      const ulosBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 8), P.woodWall);
      ulosBar.rotation.z = Math.PI / 2;
      ulosBar.position.set(0.05, 0.42, -0.78);
      const ulosHang = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.025), P.ulosRed);
      ulosHang.position.set(0.05, 0.31, -0.78);

      const losung = buildLosungProps(-0.08, 0.08, 0.48, 0.24);
      const samosirLamp = buildLanternPost(0.18, 0.08, 0.72, 0.46);
      const weaver = buildVillagerFigure(0.12, 0.08, -0.58, Math.PI, false);
      const elder = buildVillagerFigure(-0.26, 0.08, 0.56, 0.4, true);

      const hariara = buildHariaraTree(0.96);
      hariara.position.set(-1.12, 0.08, 0.76);
      root.add(alaman, ruma, sopo, parik, gCap, ulosBar, ulosHang, losung, samosirLamp, weaver, elder, hariara);
      break;
    }

    case 'pusuk-buhit': {
      // Puncak Keramat Sianjur Mula-Mula & Altar Batu Leluhur + Tunggal Panaluan + 7 Batu Megalit Variatif + Tangga Batu + Angkup Sesajen
      const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.66, 32), P.stone);
      baseFoot.position.y = -0.24;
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
      // Tangga batu menanjak di sisi depan altar
      for (let st = 0; st < 4; st++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.14), P.whitewash);
        step.position.set(0, 0.12 + st * 0.11, 1.15 - st * 0.16);
        root.add(step);
      }

      // Monolit Tunggal Panaluan bertingkat di tengah altar
      const monolith = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.15, 0.96, 16), P.woodDark);
      monolith.position.y = 0.94;
      for (let ring = 0; ring < 3; ring++) {
        const carve = new THREE.Mesh(new THREE.TorusGeometry(0.11 - ring * 0.015, 0.02, 8, 14), P.crimson);
        carve.rotation.x = Math.PI / 2;
        carve.position.y = 0.72 + ring * 0.24;
        root.add(carve);
      }
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 16), P.gold);
      spire.position.y = 1.54;

      // 7 Batu Megalit Sakral bervariasi + cawan sesajen (pelean)
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const megalith = new THREE.Mesh(new THREE.DodecahedronGeometry(0.1 + (i % 3) * 0.025, 0), P.stone);
        megalith.scale.set(0.85, 1.45 + (i % 2) * 0.35, 0.85);
        megalith.position.set(Math.cos(ang) * 0.74, 0.44, Math.sin(ang) * 0.74);
        megalith.rotation.y = ang;
        root.add(megalith);
      }
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.08, 12), P.bronze);
      bowl.position.set(0.28, 0.51, 0.24);

      const pusukLamp = buildLanternPost(-0.56, 0.34, 0.54, 0.38);

      // Panji doa ulos berkibar lembut
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.95, 8), P.woodDark);
      pole.position.set(-0.85, 0.56, 0.25);
      const prayerCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.5), P.ulosRed);
      prayerCloth.position.set(-0.71, 0.78, 0.25);
      prayerCloth.name = 'animated-banner';
      prayerCloth.userData.baseRotY = 0;
      prayerCloth.userData.phase = 1.2;

      const t1 = buildPineTree(0.85);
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

      root.add(monolith, spire, bowl, pusukLamp, pole, prayerCloth, t1, mistRing, mistRingOuter);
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

      // Kawasan Waterfront Kota Pangururan di tepi timur (Samosir): Esplanade Batu + Tugu Menara Pandang + Deretan Rumah Adat & Ruko Kota + Lampu Tepi Kanal
      const plazaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.74, 0.42, 24), P.stone);
      plazaBase.position.set(1.94, 0.41, 0.56);
      const townSopo = buildSculptedRuma({ scale: 0.42, openSopo: true });
      townSopo.position.set(1.94, 0.62, 0.56);
      townSopo.rotation.y = -Math.PI * 0.32;

      // Ruma Bolon kota kedua & balai niaga tepi kanal Pangururan
      const townNorthPad = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 0.96), P.stone);
      townNorthPad.position.set(1.88, 0.38, -0.56);
      const townRuma = buildSculptedRuma({ scale: 0.38, openSopo: false });
      townRuma.position.set(1.96, 0.57, -0.52);
      townRuma.rotation.y = Math.PI * 0.36;

      // Tugu Monumen Dalihan Na Tolu 3 Pilar Kota Pangururan bermahkota emas + bangku tepi
      const monumentBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.14, 16), P.whitewash);
      monumentBase.position.set(1.52, 0.48, 0.04);
      for (let mp = 0; mp < 3; mp++) {
        const ang = (mp / 3) * Math.PI * 2;
        const mPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.046, 0.52, 10), P.crimson);
        mPillar.position.set(1.52 + Math.cos(ang) * 0.08, 0.8, 0.04 + Math.sin(ang) * 0.08);
        root.add(mPillar);
      }
      const monumentShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.065, 0.56, 12), P.whitewash);
      monumentShaft.position.set(1.52, 0.82, 0.04);
      const monumentCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), P.gold);
      monumentCrown.position.set(1.52, 1.16, 0.04);
      const waterfrontBench = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.1), P.woodDark);
      waterfrontBench.position.set(1.46, 0.56, 0.34);

      // 3 Lampu jalan tepi promenade kota berpendar saat Senja/Malam
      for (const lz of [-0.62, 0.02, 0.66]) {
        const shorePost = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.28, 8), P.woodDark);
        shorePost.position.set(1.42, 0.58, lz);
        const shoreLamp = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), lampGlowMat);
        shoreLamp.position.set(1.42, 0.74, lz);
        shoreLamp.name = 'night-glow-accent';
        root.add(shorePost, shoreLamp);
      }

      const canalTree = buildHariaraTree(0.66);
      canalTree.position.set(2.14, 0.57, -0.96);

      const bannerPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.9, 8), P.gold);
      bannerPole.position.set(1.58, 0.96, -0.32);
      const bannerCloth = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.46), P.ulosRed);
      bannerCloth.position.set(1.72, 1.15, -0.32);
      bannerCloth.name = 'animated-banner';
      bannerCloth.userData.baseRotY = 0;
      bannerCloth.userData.phase = 1.1;

      // Dermaga kayu berpancang, bollard tambat, tangga & pos pelabuhan feri + 2 Perahu Solu
      const canalPier = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 0.28), P.woodWall);
      canalPier.position.set(0.84, 0.06, 0.72);
      for (const pz of [0.62, 0.82]) {
        const pierPost = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.32, 8), P.woodDark);
        pierPost.position.set(0.6, -0.06, pz);
        root.add(pierPost);
      }
      const pierBollard = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 0.12, 8), P.gold);
      pierBollard.position.set(0.62, 0.14, 0.62);
      const pierShed = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.2), P.whitewash);
      pierShed.position.set(1.02, 0.18, 0.72);
      const pierDoor = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.08), P.woodDark);
      pierDoor.position.set(0.91, 0.15, 0.72);
      const pierShedRoof = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.14, 4), P.terracotta);
      pierShedRoof.rotation.y = Math.PI / 4;
      pierShedRoof.position.set(1.02, 0.33, 0.72);
      root.add(waterfrontBench, pierBollard, pierDoor);

      const southBoat = buildSculptedSolu(0.4);
      southBoat.rotation.y = Math.PI * 0.52;
      southBoat.position.set(0.12, -0.02, 1.52);
      southBoat.name = 'animated-boat';
      southBoat.userData.baseY = -0.02;
      southBoat.userData.worldWaterY = -0.02;
      southBoat.userData.phase = 0.7;

      const northBoat = buildSculptedSolu(0.34);
      northBoat.rotation.y = Math.PI * 0.48;
      northBoat.position.set(-0.14, -0.02, 2.25);
      northBoat.name = 'animated-boat';
      northBoat.userData.baseY = -0.02;
      northBoat.userData.worldWaterY = -0.02;
      northBoat.userData.phase = 2.4;

      root.add(
        deck,
        asphalt,
        plazaBase,
        townSopo,
        townNorthPad,
        townRuma,
        monumentBase,
        monumentShaft,
        monumentCrown,
        canalTree,
        bannerPole,
        bannerCloth,
        canalPier,
        pierShed,
        pierShedRoof,
        southBoat,
        northBoat,
      );
      break;
    }

    case 'tomok': {
      // Kompleks Makam Batu Raja Sidabutar + Panggung Tari Sigale-gale + Gapura Parik + Ruma Raja + Dermaga Wisata Tomok
      const enclosure = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.66, 0.64, 32), P.stone);
      enclosure.position.y = -0.2;

      // Gerbang Batu Huta Tomok (Harbangan) dengan atap ijuk kecil & lentera sambut tamu
      for (const gx of [-0.28, 0.28]) {
        const gPillar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.18), P.stone);
        gPillar.position.set(gx, 0.38, 1.06);
        const gLamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.04, 10, 8),
          new THREE.MeshStandardMaterial({ color: '#FFE69E', emissive: '#E5B242', emissiveIntensity: 0.55 }),
        );
        gLamp.position.set(gx, 0.7, 1.06);
        gLamp.name = 'night-glow-accent';
        root.add(gPillar, gLamp);
      }
      const gLintel = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.2), P.gorgaWall);
      gLintel.position.set(0, 0.68, 1.06);
      root.add(gLintel);

      // Ruma Bolon & Kios Ulos terbuka berjeruji pajangan di latar belakang makam Raja Sidabutar
      const tombRuma = buildSculptedRuma({ scale: 0.46, openSopo: false });
      tombRuma.position.set(-0.26, 0.12, -0.84);
      tombRuma.rotation.y = Math.PI * 0.08;
      const souvenirStall = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.3), P.woodWall);
      souvenirStall.position.set(0.56, 0.2, -0.76);
      const stallDisplayUlos = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.18), P.ulosGold);
      stallDisplayUlos.position.set(0.56, 0.34, -0.62);
      const stallRoof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.24, 4), P.ulosRed);
      stallRoof.rotation.y = Math.PI / 4;
      stallRoof.position.set(0.56, 0.48, -0.76);
      const tomokTree = buildHariaraTree(0.72);
      tomokTree.position.set(-1.04, 0.1, -0.68);
      const tomokDancer = buildVillagerFigure(0.18, 0.12, 0.36, -0.6, true);
      root.add(tombRuma, souvenirStall, stallDisplayUlos, stallRoof, tomokTree, tomokDancer);

      // Sarkofagus granit berbadan kapal dengan relief wajah Raja Sidabutar & cawan sesajen
      const tombPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 1.44), P.stone);
      tombPlinth.position.set(-0.48, 0.2, 0.04);
      const tombBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.9, 18), P.stone);
      tombBody.rotation.x = Math.PI / 2;
      tombBody.scale.set(1.1, 1, 0.68);
      tombBody.position.set(-0.48, 0.44, -0.12);

      const carvedNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.2, 14), P.stone);
      carvedNeck.position.set(-0.48, 0.38, 0.5);
      const carvedHead = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 14), P.stone);
      carvedHead.position.set(-0.48, 0.58, 0.5);
      const faceNose = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.06), P.stone);
      faceNose.position.set(-0.48, 0.58, 0.64);
      const offeringBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.06, 12), P.bronze);
      offeringBowl.position.set(-0.48, 0.31, 0.72);
      root.add(faceNose, offeringBowl);
      const headdress = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.14, 14), P.crimson);
      headdress.position.set(-0.48, 0.76, 0.5);
      const headdressPin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), P.gold);
      headdressPin.position.set(-0.48, 0.85, 0.5);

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

      // Payung agung berdiri mantap di batu teras di belakang panggung
      const umbrellaPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 1.38, 8), P.woodDark);
      umbrellaPole.position.set(0.96, 0.81, -0.32);
      const umbrella = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.2, 20), P.gold);
      umbrella.position.set(0.96, 1.54, -0.32);
      const umbrellaFinial = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), P.crimson);
      umbrellaFinial.position.set(0.96, 1.65, -0.32);

      // Dermaga Feri Tomok berpancang & bollard emas di sisi timur laut menghadap Danau Toba
      const tomokPier = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.1, 0.34), P.woodWall);
      tomokPier.position.set(1.56, 0.06, -0.22);
      for (const pz of [-0.34, -0.1]) {
        const tPile = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.38, 8), P.woodDark);
        tPile.position.set(1.88, -0.06, pz);
        root.add(tPile);
      }
      const tomokBollard = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.12, 8), P.gold);
      tomokBollard.position.set(1.86, 0.16, -0.34);
      root.add(tomokBollard);
      const tomokBoat = buildSculptedSolu(0.44);
      tomokBoat.position.set(2.26, -0.18, -0.12);
      tomokBoat.rotation.y = Math.PI * 0.44;
      tomokBoat.name = 'animated-boat';
      tomokBoat.userData.baseY = -0.18;
      tomokBoat.userData.worldWaterY = -0.02;
      tomokBoat.userData.phase = 1.6;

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
        tomokPier,
        tomokBoat,
      );
      break;
    }

    case 'ambarita': {
      // Huta Siallagan: Meja & 8 Kursi Batu Parsidangan + Meja Eksekusi + Pohon Hariara Tua + Barisan 2 Jabu Bolon + Gerbang Harbangan Parik
      const courtyard = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.68, 0.62, 32), P.stone);
      courtyard.position.y = -0.21;

      const centerTable = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.22, 0.26, 20), P.stone);
      centerTable.position.set(-0.36, 0.22, 0.16);

      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const radius = 0.62;
        const chair = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.15, 0.18), P.stone);
        seat.position.y = 0.075;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.055), P.stone);
        back.position.set(0, 0.22, -0.065);
        chair.add(seat, back);
        chair.position.set(-0.36 + Math.cos(ang) * radius, 0.1, 0.16 + Math.sin(ang) * radius);
        chair.lookAt(-0.36, 0.1, 0.16);
        root.add(chair);
      }

      // Batu Parsidangan Kedua / Meja Eksekusi bersejarah di sisi selatan pelataran
      const execBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.26), P.stone);
      execBlock.position.set(-0.48, 0.2, 0.96);
      const execSeat = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.18), P.stone);
      execSeat.position.set(-0.1, 0.17, 0.98);

      const ancientTree = buildHariaraTree(1.04);
      ancientTree.position.set(-1.08, 0.09, -0.68);

      // Tembok Parik keliling + Gerbang Harbangan bermahkota atap ijuk + lentera bertiang + lesung + tetua
      const parikNorth = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 0.2), P.stone);
      parikNorth.position.set(0.32, 0.24, -1.06);
      const parikWest = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.32, 1.38), P.stone);
      parikWest.position.set(-1.12, 0.23, 0.14);
      const gateL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.2), P.stone);
      gateL.position.set(0.68, 0.32, 0.98);
      const gateR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.2), P.stone);
      gateR.position.set(1.06, 0.32, 0.84);
      const gateArch = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.16), P.gorgaWall);
      gateArch.rotation.y = 0.34;
      gateArch.position.set(0.87, 0.56, 0.91);
      const gateRoof = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.22, 4), P.ijukRoof);
      gateRoof.rotation.y = Math.PI / 4 + 0.34;
      gateRoof.position.set(0.87, 0.72, 0.91);

      const hutaLamp = buildLanternPost(0.28, 0.1, 0.48, 0.44);
      const ambaritaLosung = buildLosungProps(0.22, 0.1, 0.82, 0.2);
      const elder = buildVillagerFigure(-0.08, 0.1, 0.34, -0.45, true);

      // Barisan 2 Jabu Bolon khas kampung tradisional Batak Huta Siallagan
      const jabu = buildSculptedRuma({ scale: 0.52, openSopo: true });
      jabu.position.set(0.76, 0.1, -0.22);
      jabu.rotation.y = -Math.PI * 0.28;
      const jabuBack = buildSculptedRuma({ scale: 0.44, openSopo: false });
      jabuBack.position.set(0.34, 0.1, -0.78);
      jabuBack.rotation.y = -Math.PI * 0.12;

      root.add(courtyard, centerTable, execBlock, execSeat, ancientTree, parikNorth, parikWest, gateL, gateR, gateArch, gateRoof, hutaLamp, ambaritaLosung, elder, jabu, jabuBack);
      break;
    }

    case 'bakara': {
      // Lembah Bakara: Teras Batu Istana + Gugus Tebing Basalt Halus + Air Terjun Janji + Panji Berkibar
      const valleyPad = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.66, 0.62, 32), P.stone);
      valleyPad.position.y = -0.24;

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
      const foamRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 20), P.whitewash);
      foamRing.rotation.x = Math.PI / 2;
      foamRing.position.set(-1.02, 0.11, -0.35);

      // Terasering sawah hijau bertingkat di lembah subur Bakara + pohon Hariara + lentera
      for (let t = 0; t < 2; t++) {
        const paddy = new THREE.Mesh(new THREE.BoxGeometry(0.72 - t * 0.18, 0.07, 0.42), P.leafRich);
        paddy.position.set(-0.78, 0.1 + t * 0.07, 0.48 - t * 0.22);
        root.add(paddy);
      }
      const bakaraTree = buildHariaraTree(0.76);
      bakaraTree.position.set(-0.34, 0.07, -0.76);
      const bakaraLamp = buildLanternPost(-0.18, 0.07, 0.76, 0.44);
      const bakaraGuard = buildVillagerFigure(0.2, 0.07, 0.88, 0, true);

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

      root.add(valleyPad, plungePool, cascade, foamRing, bakaraTree, bakaraLamp, bakaraGuard, rampart, palace);
      break;
    }

    case 'balige': {
      // Kota Niaga Balige: Balai Balerong Onan & Galeri Tenun Ulos + Kios Pesisir + Tugu Pahlawan Bundar + Dermaga & 2 Perahu Dagang
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.68, 1.62), P.stone);
      deck.position.set(-0.2, -0.16, -0.1);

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
      const balerongCrown = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 8), P.gold);
      balerongCrown.position.set(-0.2, 1.68, -0.15);

      // Kios kota niaga Balige, meja dagang di dalam Balerong Onan, lentera bertiang, pohon & Tugu Bundaran
      const shopBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.58), P.whitewash);
      shopBlock.position.set(-1.02, 0.34, 0.32);
      const shopDoor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.03), P.woodDark);
      shopDoor.position.set(-1.02, 0.28, 0.62);
      const shopRoof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.24, 4), P.crimson);
      shopRoof.rotation.y = Math.PI / 4;
      shopRoof.position.set(-1.02, 0.6, 0.32);

      for (const bx of [-0.52, 0.12]) {
        const stallTable = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.22), P.woodWall);
        stallTable.position.set(bx, 0.24, -0.15);
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.05, 0.09, 10), P.terracotta);
        basket.position.set(bx + 0.08, 0.34, -0.15);
        root.add(stallTable, basket);
      }
      const vendor = buildVillagerFigure(-0.22, 0.18, 0.06, 0, false);

      const cityTuguBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.14, 16), P.stone);
      cityTuguBase.position.set(0.68, 0.24, 0.44);
      const cityTugu = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.52, 12), P.whitewash);
      cityTugu.position.set(0.68, 0.56, 0.44);
      const cityTuguGold = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), P.gold);
      cityTuguGold.position.set(0.68, 0.86, 0.44);

      const marketLamp = buildLanternPost(0.32, 0.18, -0.82, 0.48);
      const baligeTree = buildHariaraTree(0.7, false);
      baligeTree.position.set(-1.02, 0.18, -0.58);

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

      // Dermaga berpancang ganda + bollard + peti niaga & 2 perahu dagang
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 1.42), P.woodWall);
      pier.position.set(0.28, 0.12, -1.22);
      const pierPiling = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10), P.woodDark);
      pierPiling.position.set(0.12, -0.08, -1.8);
      const pierPilingR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45, 10), P.woodDark);
      pierPilingR.position.set(0.44, -0.08, -1.8);
      const pierCrate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.16), P.terracotta);
      pierCrate.position.set(0.36, 0.25, -1.52);
      root.add(shopDoor, vendor, baligeTree, pierPilingR, pierCrate);

      const boat = buildSculptedSolu(0.54);
      boat.position.set(-0.36, -0.09, -1.72);
      boat.rotation.y = Math.PI * 0.12;
      boat.name = 'animated-boat';
      boat.userData.baseY = -0.09;
      boat.userData.worldWaterY = -0.02;
      boat.userData.phase = 1.9;

      const cargoBoat = buildSculptedSolu(0.42);
      cargoBoat.position.set(0.78, -0.09, -1.68);
      cargoBoat.rotation.y = -Math.PI * 0.16;
      cargoBoat.name = 'animated-boat';
      cargoBoat.userData.baseY = -0.09;
      cargoBoat.userData.worldWaterY = -0.02;
      cargoBoat.userData.phase = 0.4;
      root.add(
        deck,
        marketRoofBase,
        marketRoofTop,
        balerongCrown,
        shopBlock,
        shopRoof,
        cityTuguBase,
        cityTugu,
        cityTuguGold,
        marketLamp,
        pier,
        pierPiling,
        boat,
        cargoBoat,
      );
      break;
    }

    case 'laguboti': {
      // Bale Pasogit Ugamo Malim (Hutatinggi): Kompleks Segi Delapan Putih Bertingkat Tiga + Pintu, Altar Langgatan, Tangga & Pohon Hariara
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.52, 0.64, 8), P.stone);
      terrace.position.y = -0.16;

      const hall = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.54, 8), P.whitewash);
      hall.position.y = 0.43;
      const hallDoor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 0.05), P.woodDark);
      hallDoor.position.set(0, 0.34, 0.8);
      for (const st of [0, 1, 2]) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.12), P.whitewash);
        step.position.set(0, 0.16 + st * 0.05, 1.24 - st * 0.12);
        root.add(step);
      }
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
      const langgatan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.24, 8), P.whitewash);
      langgatan.position.set(-0.52, 0.28, 0.82);
      const laguTree = buildHariaraTree(0.68, false);
      laguTree.position.set(0.92, 0.16, -0.58);
      const laguLamp = buildLanternPost(0.56, 0.16, 0.78, 0.42);
      const malimElder = buildVillagerFigure(-0.22, 0.16, 0.96, 0.2, true);

      root.add(terrace, hall, hallDoor, band, langgatan, laguTree, laguLamp, malimElder);
      break;
    }

    case 'muara': {
      // Pendopo Gondang Sabangunan & Teluk Muara: Panggung Amfiteater + Rangka Gong & Taganing + Penabuh + Dermaga Berpancang + Solu
      const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.32, 0.62, 24), P.stone);
      base.position.set(-0.2, -0.18, 0);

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

      // Rangka penopang Gong bertiang kiri-kanan (tidak melayang) + Taganing + Penabuh
      const gongFrame = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.06, 0.12), P.crimson);
      gongFrame.position.set(-0.2, 0.56, -0.06);
      for (const gx of [-0.56, 0.16]) {
        const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.46, 8), P.woodDark);
        gPost.position.set(gx, 0.34, -0.06);
        root.add(gPost);
      }
      for (let d = -2; d <= 2; d++) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.28 + Math.abs(d) * 0.02, 12), P.woodWall);
        drum.position.set(-0.2 + d * 0.14, 0.33, 0.18);
        const drumHead = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.02, 12), P.whitewash);
        drumHead.position.set(-0.2 + d * 0.14, 0.48 + Math.abs(d) * 0.01, 0.18);
        root.add(drum, drumHead);
      }
      const ogung = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), P.bronze);
      ogung.rotation.x = Math.PI / 2;
      ogung.position.set(-0.2, 0.43, -0.06);
      const musician = buildVillagerFigure(-0.2, 0.13, 0.44, Math.PI, false);
      const muaraTree = buildHariaraTree(0.68, false);
      muaraTree.position.set(-0.98, 0.12, -0.58);

      // Dermaga Tanjung Muara berpancang + Mercusuar kecil Huta Ginjang + lentera pesisir
      const muaraPier = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.3), P.woodWall);
      muaraPier.position.set(0.68, 0.04, -0.34);
      const muaraPile = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.34, 8), P.woodDark);
      muaraPile.position.set(1.06, -0.08, -0.34);
      const muaraBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 0.42, 10), P.whitewash);
      muaraBeacon.position.set(1.06, 0.25, -0.34);
      const muaraLamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.055, 10, 8),
        P.lampGlow,
      );
      muaraLamp.position.set(1.06, 0.5, -0.34);
      muaraLamp.name = 'night-glow-accent';

      const solu = buildSculptedSolu(0.62);
      solu.position.set(1.26, -0.11, -1.08);
      solu.name = 'animated-boat';
      solu.userData.baseY = -0.11;
      solu.userData.worldWaterY = -0.02;
      solu.userData.phase = 2.6;
      root.add(base, roof, finial, gongFrame, ogung, musician, muaraTree, muaraPier, muaraPile, muaraBeacon, muaraLamp, solu);
      break;
    }

    case 'tarutung': {
      // Lembah Silindung: Bukit Dolok Siatas Barita & Salib Kasih bertangga, Gereja Zending RMG bermenara lonceng, & Kolam Air Soda/Sipoholon
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.7, 0.62, 32), P.stone);
      terrace.position.y = -0.2;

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
      const gazeboFloor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.06, 0.3), P.woodWall);
      gazeboFloor.position.set(0.11, 0.14, 1.09);
      const gazeboRoof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), P.ijukRoof);
      gazeboRoof.rotation.y = Math.PI / 4;
      gazeboRoof.position.set(0.11, 0.52, 1.09);
      const tarutungLamp = buildLanternPost(0.32, 0.11, 0.66, 0.44);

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
        gazeboFloor,
        gazeboRoof,
        tarutungLamp,
      );
      break;
    }

    case 'danau-toba': {
      // Iring-iringan Perahu Agung Solu Bolon seremonial + 2 Solu pengawal, payung kebesaran, gondang & lentera haluan berlayar di Danau Toba
      const soluBolon = buildSculptedSolu(1.16, true);
      soluBolon.position.set(0, -0.02, 0);
      soluBolon.rotation.y = Math.PI * 0.75;
      soluBolon.name = 'animated-boat';
      soluBolon.userData.baseY = -0.02;
      soluBolon.userData.worldWaterY = -0.02;
      soluBolon.userData.phase = 0;

      const bowPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.34, 8), P.woodDark);
      bowPole.position.set(0.92, 0.24, 0);
      const bowLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.09, 10), P.lampGlow);
      bowLamp.position.set(0.92, 0.42, 0);
      bowLamp.name = 'night-glow-accent';
      const bowCap = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.055, 8), P.gold);
      bowCap.position.set(0.92, 0.48, 0);

      // Payung Kebesaran Raja & Gendang Gondang di geladak Solu Bolon + pengemudi
      const parasolPole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.56, 8), P.woodDark);
      parasolPole.position.set(-0.22, 0.34, 0);
      const parasolCanopy = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.12, 14), P.ulosGold);
      parasolCanopy.position.set(-0.22, 0.62, 0);
      const parasolFinial = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), P.crimson);
      parasolFinial.position.set(-0.22, 0.69, 0);

      const deckDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.14, 10), P.woodWall);
      deckDrum.rotation.z = 0.25;
      deckDrum.position.set(0.22, 0.16, 0);
      const helmsman = buildVillagerFigure(-0.62, 0.06, 0, Math.PI / 2, true);
      soluBolon.add(bowPole, bowLamp, bowCap, parasolPole, parasolCanopy, parasolFinial, deckDrum, helmsman);

      const escortPort = buildSculptedSolu(0.52);
      escortPort.position.set(-1.05, -0.02, 1.35);
      escortPort.rotation.y = Math.PI * 0.75;
      escortPort.name = 'animated-boat';
      escortPort.userData.baseY = -0.02;
      escortPort.userData.worldWaterY = -0.02;
      escortPort.userData.phase = 1.4;

      const escortStarboard = buildSculptedSolu(0.5);
      escortStarboard.position.set(1.35, -0.02, -1.05);
      escortStarboard.rotation.y = Math.PI * 0.75;
      escortStarboard.name = 'animated-boat';
      escortStarboard.userData.baseY = -0.02;
      escortStarboard.userData.worldWaterY = -0.02;
      escortStarboard.userData.phase = 2.9;

      root.add(soluBolon, escortPort, escortStarboard);
      break;
    }

    case 'berastagi':
    case 'desa-lingga':
    case 'desa-dokan': {
      // Arsitektur Karo: Pasar Buah & Tugu Perjuangan Berastagi, Kampung Siwaluh Jabu + Geriten Lingga, & Desa Budaya Jambur + Tenun Uis Gara Dokan
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.68, 0.62, 32), P.stone);
      terrace.position.y = -0.21;
      root.add(terrace);

      if (placeSlug === 'berastagi') {
        // Berastagi: Balai Pasar Buah & Sayur Beratap Limas Karo + Kios Jeruk/Markisa berpeti buah + Tugu Perjuangan/Kol + Pelataran Pandang Sibayak
        const marketHall = buildSiwaluhJabu(-0.34, -0.2, Math.PI * 0.08, 0.86);
        marketHall.position.y = 0.08;
        const towerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.22, 16), P.stone);
        towerBase.position.set(0.76, 0.21, 0.44);
        const tuguShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.095, 0.54, 12), P.whitewash);
        tuguShaft.position.set(0.76, 0.58, 0.44);
        const tuguFruit = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), P.terracotta);
        tuguFruit.position.set(0.76, 0.92, 0.44);
        const tuguLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.14, 6), P.leafRich);
        tuguLeaf.position.set(0.76, 1.04, 0.44);

        // Deretan 2 kios pasar buah berwarna-warni + peti jeruk & markisa Berastagi
        for (const [kx, kz, roofMat] of [
          [0.58, -0.58, P.ulosRed],
          [-0.78, 0.72, P.ulosGold],
        ] as const) {
          const stall = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.34), P.woodWall);
          stall.position.set(kx, 0.22, kz);
          const sRoof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.22, 4), roofMat);
          sRoof.rotation.y = Math.PI / 4;
          sRoof.position.set(kx, 0.44, kz);
          const crate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.14), P.woodDark);
          crate.position.set(kx + 0.18, 0.14, kz + 0.16);
          const citrus = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), P.terracotta);
          citrus.position.set(kx + 0.18, 0.2, kz + 0.16);
          root.add(stall, sRoof, crate, citrus);
        }
        const vendor = buildVillagerFigure(0.28, 0.1, -0.44, Math.PI * 0.25, true);
        root.add(marketHall, towerBase, tuguShaft, tuguFruit, tuguLeaf, vendor);
      } else if (placeSlug === 'desa-lingga') {
        // Desa Budaya Lingga: Sepasang Siwaluh Jabu megah + Jambur terbuka + Geriten penyimpan tulang leluhur + Lesung Padi
        const jabuMain = buildSiwaluhJabu(-0.42, -0.24, Math.PI * 0.06, 0.86);
        jabuMain.position.y = 0.08;
        const jabuMate = buildSiwaluhJabu(0.68, -0.44, -Math.PI * 0.22, 0.62);
        jabuMate.position.y = 0.08;
        const jambur = buildKaroJambur(0.56);
        jambur.position.set(-0.24, 0.1, 0.78);
        jambur.rotation.y = Math.PI * 0.18;

        const geriten = buildKaroGeriten(0.82, 0.1, 0.56);
        const losung = buildLosungProps(0.24, 0.1, 0.62, 0.35);
        const villager = buildVillagerFigure(-0.08, 0.1, 0.34, -Math.PI * 0.15, false);
        root.add(jabuMain, jabuMate, jambur, geriten, losung, villager);
      } else {
        // Desa Budaya Dokan: Jambur Agung Pesta Tahun + Siwaluh Jabu + Rak Tenun Uis Gara + Lesung & Lumbung Padi
        const dokanRuma = buildSiwaluhJabu(-0.48, -0.34, Math.PI * 0.22, 0.84);
        dokanRuma.position.y = 0.08;
        const jamburAgung = buildKaroJambur(0.74);
        jamburAgung.position.set(0.56, 0.1, 0.28);
        jamburAgung.rotation.y = -Math.PI * 0.28;

        // Rak Jemur & Tenun Kain Adat Uis Gara Karo berwarna merah-emas-hitam di pelataran
        for (const rx of [-0.66, -0.14]) {
          const rackPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.46, 8), P.woodDark);
          rackPost.position.set(rx, 0.31, 0.78);
          root.add(rackPost);
        }
        const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.62, 8), P.woodWall);
        rackBar.rotation.z = Math.PI / 2;
        rackBar.position.set(-0.4, 0.52, 0.78);
        const uisCloth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.03), P.ulosRed);
        uisCloth.position.set(-0.4, 0.38, 0.78);
        const uisTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.035), P.gold);
        uisTrim.position.set(-0.4, 0.26, 0.78);

        // Lumbung Padi & Lesung Kayu Dokan bertingkat
        const barnStilts = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 6), P.woodDark);
        barnStilts.position.set(0.76, 0.2, -0.62);
        const barnBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.26, 0.36), P.woodWall);
        barnBody.position.set(0.76, 0.42, -0.62);
        const barnRoof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 4), P.ijukRoof);
        barnRoof.rotation.y = Math.PI / 4;
        barnRoof.position.set(0.76, 0.68, -0.62);

        const dokanLosung = buildLosungProps(0.28, 0.1, -0.64, -0.25);
        const weaver = buildVillagerFigure(-0.4, 0.1, 0.56, Math.PI, true);
        root.add(dokanRuma, jamburAgung, rackBar, uisCloth, uisTrim, barnStilts, barnBody, barnRoof, dokanLosung, weaver);
      }

      const karoLamp = buildLanternPost(0.18, 0.1, 0.56, 0.56);
      const pineCluster = buildPineTree(placeSlug === 'berastagi' ? 0.96 : 0.82);
      pineCluster.position.set(-1.02, 0.1, -0.58);
      const pineSide = buildPineTree(0.64);
      pineSide.position.set(-0.82, 0.1, -0.88);

      root.add(karoLamp, pineCluster, pineSide);
      break;
    }

    case 'pematang-purba':
    case 'pematang-raya':
    case 'sidamanik': {
      // Wilayah Simalungun: Istana Rumah Bolon Raja Purba (pematang-purba), Balai Pusaka Simalungun (pematang-raya), & Kebun Teh + Air Terjun Bah Biak (sidamanik)
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.46, 1.66, 0.62, 32), P.stone);
      terrace.position.y = -0.21;
      root.add(terrace);

      if (placeSlug === 'sidamanik') {
        // 3 teras hijau kebun teh Bah Butong + barisan semak teh + Balai Bolon + Air Terjun Bah Biak & kolam terjun
        for (const [r, h, y, col] of [
          [1.26, 0.14, 0.14, P.leafRich],
          [0.94, 0.15, 0.28, P.leafHighland],
          [0.6, 0.14, 0.42, P.leafRich],
        ] as const) {
          const tier = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.92, r, h, 24), col);
          tier.position.y = y;
          root.add(tier);
        }
        // Barisan semak teh kontur melingkar & keranjang petik daun teh
        for (let b = 0; b < 8; b++) {
          const ang = -Math.PI * 0.85 + b * 0.34;
          const bush = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), b % 2 === 0 ? P.leafHighland : P.leafRich);
          bush.scale.set(1.3, 0.65, 1.0);
          bush.position.set(Math.cos(ang) * 1.04, 0.24, Math.sin(ang) * 1.04);
          root.add(bush);
        }
        const teaBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.055, 0.13, 10), P.woodWall);
        teaBasket.position.set(0.36, 0.41, 0.46);
        const teaLeaves = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), P.leafHighland);
        teaLeaves.position.set(0.36, 0.48, 0.46);

        const teaPavilion = buildBalaiBolon(0.56);
        teaPavilion.position.set(-0.14, 0.49, -0.08);
        const teaShed = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.34), P.whitewash);
        teaShed.position.set(0.66, 0.28, -0.52);
        const shedDoor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.03), P.woodDark);
        shedDoor.position.set(0.66, 0.25, -0.35);
        const teaShedRoof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.2, 4), P.terracotta);
        teaShedRoof.rotation.y = Math.PI / 4;
        teaShedRoof.position.set(0.66, 0.5, -0.52);

        const rockCliff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 1), P.stone);
        rockCliff.scale.set(1.1, 1.45, 0.8);
        rockCliff.position.set(0.76, 0.32, 0.64);
        const waterfall = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.64), P.waterfall);
        waterfall.rotation.y = Math.PI * 0.18;
        waterfall.position.set(0.68, 0.34, 0.72);
        waterfall.name = 'animated-waterfall';
        const plungePool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.05, 16), P.poolWater);
        plungePool.position.set(0.64, 0.12, 0.86);

        const teaLamp = buildLanternPost(-0.56, 0.49, 0.56, 0.44);
        const teaPicker = buildVillagerFigure(0.24, 0.35, 0.46, -Math.PI * 0.4, false);
        root.add(teaBasket, teaLeaves, teaPavilion, teaShed, shedDoor, teaShedRoof, rockCliff, waterfall, plungePool, teaLamp, teaPicker);
      } else if (placeSlug === 'pematang-raya') {
        // Pematang Raya: Rumah Bolon Simalungun + Balai Bolon + Tugu Gotong Emas + Gerbang Batu + Lesung
        const balai = buildSimalungunBolon(0.88);
        balai.position.set(-0.34, 0.09, -0.14);
        balai.rotation.y = Math.PI * 0.1;

        const sopoRaya = buildBalaiBolon(0.58);
        sopoRaya.position.set(0.68, 0.09, 0.42);
        sopoRaya.rotation.y = -Math.PI * 0.34;

        const gotongBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.18, 16), P.stone);
        gotongBase.position.set(-0.76, 0.19, 0.74);
        const gotongPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.1, 0.52, 12), P.crimson);
        gotongPillar.position.set(-0.76, 0.54, 0.74);
        const gotongCrown = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 10, 20), P.gold);
        gotongCrown.rotation.x = Math.PI / 2;
        gotongCrown.position.set(-0.76, 0.84, 0.74);

        const losungRaya = buildLosungProps(0.72, 0.09, -0.54, 0.3);
        const rayaLamp = buildLanternPost(0.18, 0.1, 0.62, 0.52);
        const rayaElder = buildVillagerFigure(-0.08, 0.1, 0.58, Math.PI * 0.15, true);
        root.add(balai, sopoRaya, gotongBase, gotongPillar, gotongCrown, losungRaya, rayaLamp, rayaElder);
      } else {
        // Istana Raja Purba (Rumah Bolon Simalungun memanjang + Balei Bolon + Losung Padi + Gerbang Batu & Meriam Keramat)
        const bolon = buildSimalungunBolon(0.96);
        bolon.scale.set(0.95, 1.0, 1.24);
        bolon.position.set(-0.22, 0.09, -0.06);
        const balaiPendapa = buildBalaiBolon(0.6);
        balaiPendapa.position.set(0.84, 0.09, 0.44);
        balaiPendapa.rotation.y = -Math.PI * 0.38;

        const losungPavilion = buildLosungProps(0.68, 0.1, -0.68, -0.25);
        const losungRoof = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 4), P.ijukRoof);
        losungRoof.rotation.y = Math.PI / 4;
        losungRoof.position.set(0.68, 0.52, -0.68);

        for (const cx of [-0.64, -0.32]) {
          const cannonBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.22), P.stone);
          cannonBase.position.set(cx, 0.14, 0.92);
          const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.048, 0.32, 10), P.bronze);
          barrel.rotation.x = Math.PI * 0.45;
          barrel.position.set(cx, 0.22, 0.96);
          root.add(cannonBase, barrel);
        }

        const gatePole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.95, 8), P.gold);
        gatePole.position.set(-0.96, 0.56, 0.64);
        const royalBanner = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.48), P.ulosGold);
        royalBanner.position.set(-0.82, 0.78, 0.64);
        royalBanner.name = 'animated-banner';
        royalBanner.userData.baseRotY = 0;
        royalBanner.userData.phase = 0.8;

        const purbaLamp = buildLanternPost(0.32, 0.1, 0.72, 0.52);
        const purbaGuard = buildVillagerFigure(-0.54, 0.1, 0.68, 0.2, true);
        root.add(bolon, balaiPendapa, losungPavilion, losungRoof, gatePole, royalBanner, purbaLamp, purbaGuard);
      }
      break;
    }

    case 'sidikalang':
    case 'salak-pakpak': {
      // Wilayah Pakpak: Kota Kopi Sidikalang (Tugu Kopi + Teras Jemur Biji Arabika + Sapo Jojong) vs Pusat Adat Salak Pakpak (Sapo Jojong + Gapura Sulang Silima)
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.62, 0.62, 30), P.stone);
      terrace.position.y = -0.21;
      const sapo = buildPakpakSapoJojong(0.86);
      sapo.position.set(-0.24, 0.09, -0.14);

      if (placeSlug === 'sidikalang') {
        // Gudang sangrai & terpal penjemuran biji kopi Arabika Sidikalang + Tugu Kopi Raksasa + pohon kemenyan
        const coffeeDryDeck = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.08, 0.46), P.woodDark);
        coffeeDryDeck.position.set(0.62, 0.14, 0.44);
        for (const [bx, bz, mat] of [
          [0.48, 0.36, P.crimson],
          [0.64, 0.48, P.woodWall],
          [0.74, 0.34, P.crimson],
          [0.56, 0.4, P.woodWall],
        ] as const) {
          const beanPile = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.05, 10), mat);
          beanPile.position.set(bx, 0.2, bz);
          root.add(beanPile);
        }
        const roastShed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.28), P.whitewash);
        roastShed.position.set(0.76, 0.22, -0.44);
        const roastRoof = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), P.terracotta);
        roastRoof.rotation.y = Math.PI / 4;
        roastRoof.position.set(0.76, 0.42, -0.44);

        const beanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 14), P.stone);
        beanBase.position.set(-0.78, 0.18, 0.72);
        const beanSculpt = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), P.woodDark);
        beanSculpt.scale.set(0.85, 1.25, 0.7);
        beanSculpt.position.set(-0.78, 0.42, 0.72);
        const beanCrown = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 8), P.gold);
        beanCrown.position.set(-0.78, 0.64, 0.72);

        const farmer = buildVillagerFigure(0.34, 0.1, 0.56, -Math.PI * 0.3, false);
        root.add(coffeeDryDeck, roastShed, roastRoof, beanBase, beanSculpt, beanCrown, farmer);
      } else {
        // Salak Pakpak: Sapo Jojong kembar + Gerbang Adat Sulang Silima bertanduk + Lesung
        const sapoPair = buildPakpakSapoJojong(0.56);
        sapoPair.position.set(0.72, 0.09, -0.44);
        sapoPair.rotation.y = -Math.PI * 0.32;
        const pakpakGate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.14), P.crimson);
        pakpakGate.position.set(0.18, 0.54, 0.88);
        const gateCrest = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.18, 4), P.gold);
        gateCrest.rotation.y = Math.PI / 4;
        gateCrest.position.set(0.18, 0.68, 0.88);
        for (const gx of [-0.14, 0.5]) {
          const gCol = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.46, 10), P.stone);
          gCol.position.set(gx, 0.31, 0.88);
          root.add(gCol);
        }
        const pakpakLosung = buildLosungProps(0.48, 0.1, 0.52, 0.25);
        const host = buildVillagerFigure(-0.12, 0.1, 0.66, 0.1, true);
        root.add(sapoPair, pakpakGate, gateCrest, pakpakLosung, host);
      }

      // Gugus semak kopi berbuah merah, pohon kemenyan, & tiang lentera Pakpak
      for (const [cx, cz] of [
        [0.88, 0.14],
        [0.54, -0.72],
      ] as const) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 1), P.leafRich);
        bush.position.set(cx, 0.22, cz);
        const berry = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), P.crimson);
        berry.position.set(cx, 0.33, cz);
        root.add(bush, berry);
      }
      const kemenyanTree = buildPineTree(0.74);
      kemenyanTree.position.set(-0.96, 0.1, -0.46);
      const lantern = buildLanternPost(0.26, 0.1, 0.66, 0.52);
      root.add(terrace, sapo, kemenyanTree, lantern);
      break;
    }

    case 'padangsidimpuan':
    case 'panyabungan':
    case 'huta-godang': {
      // Wilayah Angkola & Mandailing: Tugu Salak & Bagas Godang (Padangsidimpuan), Alun-Alun Gordang Sambilan & Payung Kuning (Panyabungan), & Bagas Godang + Surau Limas & Pancuran Batang Gadis (Huta Godang)
      const terrace = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.62, 32), P.stone);
      terrace.position.y = -0.21;

      if (placeSlug === 'padangsidimpuan') {
        const bagas = buildMandailingBagas({ scale: 0.9, openSopo: false });
        bagas.position.set(-0.42, 0.09, -0.22);
        bagas.rotation.y = Math.PI * 0.12;
        const sopoGodang = buildMandailingBagas({ scale: 0.62, openSopo: true });
        sopoGodang.position.set(0.68, 0.09, 0.34);
        sopoGodang.rotation.y = -Math.PI * 0.4;

        for (const gx of [-0.62, -0.22]) {
          const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.48, 10), P.whitewash);
          pillar.position.set(gx, 0.32, 0.88);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 4), P.gold);
          cap.rotation.y = Math.PI / 4;
          cap.position.set(gx, 0.62, 0.88);
          root.add(pillar, cap);
        }

        // Monumen Ikonik Tugu Salak Padangsidimpuan bersisik bertingkat + rumpun salak asli
        const tuguPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.12, 16), P.whitewash);
        tuguPlinth.position.set(0.26, 0.15, 0.72);
        const tuguPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.36, 16), P.stone);
        tuguPedestal.position.set(0.26, 0.38, 0.72);
        const salakSculpt = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.42, 14), P.terracotta);
        salakSculpt.rotation.x = Math.PI;
        salakSculpt.position.set(0.26, 0.76, 0.72);
        const salakScaleRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 12), P.woodDark);
        salakScaleRing.rotation.x = Math.PI / 2;
        salakScaleRing.position.set(0.26, 0.82, 0.72);
        const salakTop = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), P.gold);
        salakTop.position.set(0.26, 0.99, 0.72);

        const salakGroveA = buildSalakClump(0.86);
        salakGroveA.position.set(0.96, 0.1, -0.34);
        const salakGroveB = buildSalakClump(0.68);
        salakGroveB.position.set(-0.96, 0.1, 0.18);
        const greeter = buildVillagerFigure(-0.08, 0.1, 0.72, 0.1, true);
        root.add(bagas, sopoGodang, tuguPlinth, tuguPedestal, salakSculpt, salakScaleRing, salakTop, salakGroveA, salakGroveB, greeter);
      } else if (placeSlug === 'panyabungan') {
        // Panyabungan: Alun-Alun Taman Raja Batu + Panggung Agung Beratap Gordang Sambilan + Payung Kuning Kebesaran + Tugu Madina
        const hallMain = buildMandailingBagas({ scale: 0.76, openSopo: true });
        hallMain.position.set(0.32, 0.09, -0.44);
        hallMain.rotation.y = -Math.PI * 0.08;

        const madinaBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.18, 16), P.whitewash);
        madinaBase.position.set(-0.78, 0.18, -0.42);
        const madinaTower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.76, 12), P.crimson);
        madinaTower.position.set(-0.78, 0.64, -0.42);
        const madinaGlobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), P.gold);
        madinaGlobe.position.set(-0.78, 1.1, -0.42);

        // Panggung Agung Gordang Sambilan beratap + rangka penyangga + ogung + 2 Payung Kuning Kebesaran
        const drumStage = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.72, 0.14, 24), P.stone);
        drumStage.position.set(0.04, 0.16, 0.56);
        const drumRack = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.16), P.woodDark);
        drumRack.position.set(0.04, 0.26, 0.56);
        for (const px of [-0.36, 0.44]) {
          const stagePost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.56, 8), P.woodDark);
          stagePost.position.set(px, 0.48, 0.56);
          root.add(stagePost);
        }
        const stageCanopy = new THREE.Mesh(new THREE.ConeGeometry(0.64, 0.24, 4), P.ijukRoof);
        stageCanopy.rotation.y = Math.PI / 4;
        stageCanopy.scale.set(1.25, 1, 0.72);
        stageCanopy.position.set(0.04, 0.86, 0.56);
        root.add(drumStage, drumRack, stageCanopy);

        for (let g = 0; g < 9; g++) {
          const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.021, 0.19 + g * 0.013, 8), P.woodWall);
          drum.rotation.x = 0.34;
          drum.position.set(-0.3 + g * 0.085, 0.36 + g * 0.005, 0.56);
          root.add(drum);
        }
        for (const px of [-0.72, 0.82]) {
          const pPole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.84, 8), P.woodDark);
          pPole.position.set(px, 0.5, 0.58);
          const parasol = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 16), P.ulosGold);
          parasol.position.set(px, 0.92, 0.58);
          const finial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), P.crimson);
          finial.position.set(px, 1.02, 0.58);
          root.add(pPole, parasol, finial);
        }
        const drummer = buildVillagerFigure(0.04, 0.22, 0.34, 0, true);
        root.add(hallMain, madinaBase, madinaTower, madinaGlobe, drummer);
      } else {
        // Huta Godang: Bagas Godang Kayu Hitam Patuan Naga + Surau Limas Tumpang Tiga berserambi + Kolam Pancuran Batu Batang Gadis
        const bagas = buildMandailingBagas({ scale: 0.88, openSopo: false });
        bagas.position.set(-0.44, 0.09, -0.24);
        bagas.rotation.y = Math.PI * 0.14;

        const surauBase = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.56), P.whitewash);
        surauBase.position.set(0.68, 0.25, -0.46);
        const surauDoor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.03), P.woodDark);
        surauDoor.position.set(0.68, 0.2, -0.17);
        const bedug = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 10), P.woodWall);
        bedug.rotation.z = Math.PI / 2;
        bedug.position.set(0.46, 0.22, -0.18);
        for (const [r, h, y] of [
          [0.48, 0.2, 0.5],
          [0.32, 0.18, 0.68],
          [0.18, 0.16, 0.84],
        ] as const) {
          const tier = new THREE.Mesh(new THREE.ConeGeometry(r, h, 4), P.ijukRoof);
          tier.rotation.y = Math.PI / 4;
          tier.position.set(0.68, y, -0.46);
          root.add(tier);
        }
        const kubahPin = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), P.gold);
        kubahPin.position.set(0.68, 0.96, -0.46);

        // Kolam Pancuran Batu Sungai Batang Gadis + 2 pancuran bambu + aliran air + batu duduk
        const poolRim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.12, 20), P.stone);
        poolRim.position.set(0.32, 0.14, 0.68);
        const poolSurf = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.04, 20), P.poolWater);
        poolSurf.position.set(0.32, 0.19, 0.68);
        const spoutStone = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 0.28), P.stone);
        spoutStone.position.set(0.74, 0.26, 0.68);
        for (const sz of [0.6, 0.76]) {
          const spoutPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.24, 8), P.woodWall);
          spoutPipe.rotation.z = Math.PI / 2;
          spoutPipe.position.set(0.6, 0.32, sz);
          const waterStream = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.14, 6), P.waterfall);
          waterStream.position.set(0.48, 0.25, sz);
          root.add(spoutPipe, waterStream);
        }
        for (const [bx, bz] of [
          [-0.08, 0.78],
          [0.06, 0.94],
        ] as const) {
          const sitStone = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.09, 8), P.stone);
          sitStone.position.set(bx, 0.14, bz);
          root.add(sitStone);
        }

        const salakGrove = buildSalakClump(0.76);
        salakGrove.position.set(-0.96, 0.1, -0.36);
        const bather = buildVillagerFigure(-0.04, 0.1, 0.62, Math.PI * 0.25, false);
        root.add(bagas, surauBase, surauDoor, bedug, kubahPin, poolRim, poolSurf, spoutStone, salakGrove, bather);
      }

      const lantern = buildLanternPost(-0.08, 0.1, 0.48, 0.56);
      const yardTree = buildHariaraTree(0.76);
      yardTree.position.set(-1.02, 0.09, 0.58);

      root.add(terrace, lantern, yardTree);
      break;
    }

    case 'barus':
    default: {
      // Barus (Kota Tua Fansur): Pelabuhan Niaga berpondasi batu karang + 2 Gudang Kapur Barus berpintu & peti rempah + Dermaga + Mercusuar + Kompleks Nisan Papan Tinggi + Kapal Layar Ganda
      const quay = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.68, 1.38), P.stone);
      quay.position.set(0.18, -0.15, 0.04);

      const jetty = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.1, 0.36), P.woodWall);
      jetty.position.set(-0.68, 0.05, 0.24);
      for (const pz of [0.1, 0.38]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.046, 0.44, 10), P.woodDark);
        piling.position.set(-1.08, -0.1, pz);
        root.add(piling);
      }
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.18, 10), P.gold);
      bollard.position.set(-1.08, 0.16, 0.12);
      const pierLamp = buildLanternPost(-0.88, 0.1, 0.36, 0.42);

      // Gudang Utama Rempah & Kamper Kapur Barus berpintu + Gudang kedua
      const warehouse = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 0.68), P.whitewash);
      warehouse.position.set(0.42, 0.4, -0.18);
      const warehouseDoor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.03), P.woodDark);
      warehouseDoor.position.set(0.42, 0.32, 0.17);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.36, 4), P.terracotta);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.22, 1, 0.92);
      roof.position.set(0.42, 0.8, -0.18);

      const spiceHall = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.44), P.woodWall);
      spiceHall.position.set(0.66, 0.34, 0.46);
      const spiceRoof = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.26, 4), P.terracotta);
      spiceRoof.rotation.y = Math.PI / 4;
      spiceRoof.position.set(0.66, 0.64, 0.46);

      // Kubah & Kompleks Makam Papan Tinggi / Batu Nisan Berukir Barus
      const papanBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.22, 16), P.whitewash);
      papanBase.position.set(-0.08, 0.28, -0.56);
      const papanDome = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), P.whitewash);
      papanDome.position.set(-0.08, 0.39, -0.56);
      const papanFinial = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 8), P.gold);
      papanFinial.position.set(-0.08, 0.62, -0.56);
      for (const nx of [-0.38, -0.24, 0.22]) {
        const nisan = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.035), P.stone);
        nisan.position.set(nx, 0.26, -0.44);
        root.add(nisan);
      }

      for (let b = 0; b < 3; b++) {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.2, 12), P.woodWall);
        barrel.position.set(-0.1 + b * 0.18, 0.29, 0.42);
        root.add(barrel);
      }

      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.18, 8), P.whitewash);
      tower.position.set(-0.56, 0.74, -0.24);
      const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.06, 12), P.stone);
      gallery.position.set(-0.56, 1.32, -0.24);
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 12), P.lampGlow);
      lantern.position.set(-0.56, 1.42, -0.24);
      lantern.name = 'night-glow-accent';
      const towerCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.14, 8), P.terracotta);
      towerCap.position.set(-0.56, 1.56, -0.24);

      // Kapal layar niaga besar Samudra Hindia (2 tiang layar Ulos + palang layar sejajar lunas kapal) mengapung di perairan dalam Barus
      const ship = buildSculptedSolu(0.76);
      ship.position.set(-1.95, -0.18, 1.15);
      ship.rotation.y = Math.PI * 0.04;
      ship.name = 'animated-boat';
      ship.userData.baseY = -0.18;
      ship.userData.worldWaterY = -1.57;
      ship.userData.phase = 3.1;

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.032, 1.08, 8), P.woodDark);
      mast.position.set(0.08, 0.56, 0);
      const yardArm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.72, 6), P.woodDark);
      yardArm.rotation.x = Math.PI / 2;
      yardArm.rotation.z = Math.PI / 6;
      yardArm.position.set(0.08, 1.04, 0.02);
      const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.76), P.ulosGold);
      sail.rotation.y = Math.PI / 6;
      sail.position.set(0.08, 0.66, 0.02);
      sail.name = 'animated-banner';
      sail.userData.baseRotY = Math.PI / 6;
      sail.userData.phase = 2.2;
      const foreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.76, 8), P.woodDark);
      foreMast.position.set(-0.32, 0.42, 0);
      const foreSail = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.52), P.ulosRed);
      foreSail.rotation.y = Math.PI / 6;
      foreSail.position.set(-0.32, 0.5, 0.02);
      const sailor = buildVillagerFigure(-0.46, 0.08, 0, Math.PI, true);
      ship.add(mast, yardArm, sail, foreMast, foreSail, sailor);

      const kapurTree = buildHariaraTree(0.75);
      kapurTree.position.set(1.06, 0.16, 0.22);

      root.add(
        quay,
        jetty,
        bollard,
        pierLamp,
        warehouse,
        warehouseDoor,
        roof,
        spiceHall,
        spiceRoof,
        papanBase,
        papanDome,
        papanFinial,
        tower,
        gallery,
        lantern,
        towerCap,
        ship,
        kapurTree,
      );
      break;
    }
  }

  enableShadows(root);
  return root;
}
