'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Bike,
  Compass,
  Eye,
  Footprints,
  Layers,
  LogOut,
  MapPin,
  Minus,
  Moon,
  Move,
  Plane,
  Plus,
  RotateCcw,
  Ship,
  SlidersHorizontal,
  Sun,
  Sunrise,
  Sunset,
  Umbrella,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { GuidedTourDTO, PlaceDTO, PuakDTO } from '@/lib/data';
import { useMapStore, type TimeOfDay, type VehicleKind } from '@/lib/store';
import { CategoryIcon } from './CategoryIcon';
import {
  DIORAMA_BOUNDS,
  WATER_LEVEL_M,
  buildTobaDioramaGroup,
  lngLatToWorld,
  sampleTobaElevationMeters,
  worldToHeightY,
} from '@/lib/toba-geology';
import {
  SAMOSIR_ISLAND_RING,
  SIBANDANG_ISLAND_RING,
  TOBA_OUTER_RING,
  type LngLatPt,
} from '@/lib/toba-geodata';
import { createTobaLandmarkMesh } from '@/lib/toba-landmarks';
import { buildTobaFaunaGroup } from '@/lib/toba-fauna';
import {
  buildTobaCharacterRig,
  getSpawnCoordinatesForPlace,
  type ExplorerControlInput,
  type TobaCharacterRig,
} from '@/lib/toba-character';
import { createExplorerAudioController } from '@/lib/explorer-audio';

interface MapCanvasProps {
  puakList: PuakDTO[];
  places: PlaceDTO[];
  puakGeoJson: Record<string, unknown> | null;
  guidedTours?: GuidedTourDTO[];
}

interface ProjectedPin {
  place: PlaceDTO;
  x: number;
  y: number;
  visible: boolean;
  compact: boolean;
}

const OVERVIEW_LAKE_CENTER = lngLatToWorld(98.83, 2.61);
const OVERVIEW_CAM_POS = new THREE.Vector3(OVERVIEW_LAKE_CENTER.x + 14, 48, OVERVIEW_LAKE_CENTER.z + 52);
const OVERVIEW_TARGET = new THREE.Vector3(OVERVIEW_LAKE_CENTER.x, 0.2, OVERVIEW_LAKE_CENTER.z);
const OVERVIEW_2D_POS = new THREE.Vector3(OVERVIEW_LAKE_CENTER.x, 82, OVERVIEW_LAKE_CENTER.z + 0.5);

function buildPuakView(lng: number, lat: number, offset: [number, number, number]): { camPos: THREE.Vector3; target: THREE.Vector3 } {
  const pt = lngLatToWorld(lng, lat);
  const y = worldToHeightY(sampleTobaElevationMeters(lng, lat));
  const target = new THREE.Vector3(pt.x, Math.max(-1.0, y), pt.z);
  return { camPos: new THREE.Vector3(pt.x + offset[0], offset[1], pt.z + offset[2]), target };
}

function ringToRadarPath(ring: readonly LngLatPt[]): string {
  if (ring.length === 0) return '';
  return (
    ring
      .map(([lng, lat], idx) => {
        const wp = lngLatToWorld(lng, lat);
        const rx = 48 + (wp.x / DIORAMA_BOUNDS.worldWidth) * 86;
        const ry = 84 + (wp.z / DIORAMA_BOUNDS.worldDepth) * 150.5;
        return `${idx === 0 ? 'M' : 'L'}${rx.toFixed(1)},${ry.toFixed(1)}`;
      })
      .join(' ') + ' Z'
  );
}

const RADAR_LAKE_PATH = ringToRadarPath(TOBA_OUTER_RING);
const RADAR_SAMOSIR_PATH = ringToRadarPath(SAMOSIR_ISLAND_RING);
const RADAR_SIBANDANG_PATH = ringToRadarPath(SIBANDANG_ISLAND_RING);

// Fokus kamera wilayah saat memilih salah satu dari 6 Puak di header (skala 1:1 penuh 112x196)
const PUAK_CAMERA_VIEWS: Record<string, { camPos: THREE.Vector3; target: THREE.Vector3 }> = {
  toba: { camPos: OVERVIEW_CAM_POS.clone(), target: OVERVIEW_TARGET.clone() },
  karo: buildPuakView(98.50, 3.14, [7, 16, 14]),
  simalungun: buildPuakView(98.84, 2.92, [9, 16, 15]),
  pakpak: buildPuakView(98.32, 2.65, [11, 16, 13]),
  angkola: buildPuakView(99.2725, 1.3775, [-7, 15, 16]),
  mandailing: buildPuakView(99.59, 0.78, [-7, 16, 17]),
};

// Sudut pandang kamera hero per lokasi 23 situs lintas 6 Puak
const SITE_CAMERA_OFFSETS: Record<string, THREE.Vector3> = {
  'danau-toba': new THREE.Vector3(9.5, 13.5, 14.5),
  'pulau-samosir': new THREE.Vector3(6.8, 8.2, 10.6),
  'pusuk-buhit': new THREE.Vector3(8.2, 8.4, 9.4),
  pangururan: new THREE.Vector3(4.6, 8.6, -7.8),
  tomok: new THREE.Vector3(6.2, 7.8, 9.8),
  ambarita: new THREE.Vector3(6.2, 8.0, 9.8),
  bakara: new THREE.Vector3(6.8, 9.4, 9.6),
  balige: new THREE.Vector3(-4.8, 9.2, -10.8),
  laguboti: new THREE.Vector3(5.4, 8.4, 9.8),
  muara: new THREE.Vector3(6.8, 8.8, 9.4),
  tarutung: new THREE.Vector3(5.4, 7.2, 8.6),
  barus: new THREE.Vector3(5.6, 8.2, 8.0),
  berastagi: new THREE.Vector3(5.8, 7.2, 9.2),
  'desa-lingga': new THREE.Vector3(-5.2, 6.8, 8.6),
  'desa-dokan': new THREE.Vector3(5.6, 7.0, 8.8),
  'pematang-purba': new THREE.Vector3(5.8, 7.4, 9.0),
  'pematang-raya': new THREE.Vector3(5.6, 7.2, 8.8),
  sidamanik: new THREE.Vector3(5.8, 7.2, 8.8),
  sidikalang: new THREE.Vector3(6.4, 7.0, 8.4),
  'salak-pakpak': new THREE.Vector3(6.2, 7.0, 8.2),
  padangsidimpuan: new THREE.Vector3(-5.4, 7.4, 8.8),
  panyabungan: new THREE.Vector3(-5.2, 7.2, 8.6),
  'huta-godang': new THREE.Vector3(-5.4, 7.4, 8.6),
};

function headingToCompass(yaw: number): { deg: number; cardinal: string } {
  const deg = Math.round(((((-yaw * 180) / Math.PI) % 360) + 360) % 360) % 360;
  const dirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const cardinal = dirs[Math.round(deg / 45) % 8];
  return { deg, cardinal };
}

function getTimeLabel(t: TimeOfDay, isEn: boolean): string {
  switch (t) {
    case 'pagi':
      return isEn ? 'Dawn' : 'Pagi';
    case 'senja':
      return isEn ? 'Dusk' : 'Senja';
    case 'malam':
      return isEn ? 'Night' : 'Malam';
    case 'siang':
    default:
      return isEn ? 'Day' : 'Siang';
  }
}

function getShortPinLabel(name: string): string {
  const noParen = name.replace(/\s*\([^)]*\)/g, '').trim();
  const ampIdx = noParen.indexOf(' & ');
  return ampIdx > 0 ? noParen.slice(0, ampIdx).trim() : noParen;
}

function checkWebGL2Supported(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return false;
    (gl as WebGLRenderingContext).getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export default function MapCanvas({ places, guidedTours = [] }: MapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pinRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const mode = useMapStore((s) => s.mode);
  const locale = useMapStore((s) => s.locale);
  const setMode = useMapStore((s) => s.setMode);
  const selectedPuakSlug = useMapStore((s) => s.selectedPuakSlug);
  const selectedPlaceSlug = useMapStore((s) => s.selectedPlaceSlug);
  const activeLayers = useMapStore((s) => s.activeLayers);
  const activeTourSlug = useMapStore((s) => s.activeTourSlug);
  const tourStopIndex = useMapStore((s) => s.tourStopIndex);
  const selectPlace = useMapStore((s) => s.selectPlace);
  const resetOverview = useMapStore((s) => s.resetOverview);
  const announce = useMapStore((s) => s.announce);
  const characterMode = useMapStore((s) => s.characterMode);
  const characterView = useMapStore((s) => s.characterView);
  const characterSpawnSlug = useMapStore((s) => s.characterSpawnSlug);
  const characterTeleportSeq = useMapStore((s) => s.characterTeleportSeq);
  const setCharacterMode = useMapStore((s) => s.setCharacterMode);
  const toggleCharacterView = useMapStore((s) => s.toggleCharacterView);
  const explorerAircraftMode = useMapStore((s) => s.explorerAircraftMode);
  const toggleExplorerAircraftMode = useMapStore((s) => s.toggleExplorerAircraftMode);
  const explorerOnFoot = useMapStore((s) => s.explorerOnFoot);
  const toggleExplorerOnFoot = useMapStore((s) => s.toggleExplorerOnFoot);
  const motorSummonSeq = useMapStore((s) => s.motorSummonSeq);
  const summonMotorToPlayer = useMapStore((s) => s.summonMotorToPlayer);
  const spawnCharacterAt = useMapStore((s) => s.spawnCharacterAt);
  const timeOfDay = useMapStore((s) => s.timeOfDay);
  const cycleTimeOfDay = useMapStore((s) => s.cycleTimeOfDay);
  const explorerAudio = useMapStore((s) => s.explorerAudio);
  const toggleExplorerAudio = useMapStore((s) => s.toggleExplorerAudio);
  const fpsSensitivity = useMapStore((s) => s.fpsSensitivity);
  const setFpsSensitivity = useMapStore((s) => s.setFpsSensitivity);
  const visitedPlaceSlugs = useMapStore((s) => s.visitedPlaceSlugs);
  const markPlaceVisited = useMapStore((s) => s.markPlaceVisited);

  const [mapReady, setMapReady] = useState(false);
  const [lowFpsAlert, setLowFpsAlert] = useState(false);
  const [projectedPins, setProjectedPins] = useState<ProjectedPin[]>([]);
  const [rovingIndex, setRovingIndex] = useState(0);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [panPadOpen, setPanPadOpen] = useState(false);
  const [pointerLocked, setPointerLocked] = useState(false);
  const [charSettingsOpen, setCharSettingsOpen] = useState(false);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const [touchBoost, setTouchBoost] = useState(false);
  const [explorerHud, setExplorerHud] = useState<{
    vehicle: VehicleKind;
    speedKmh: number;
    elevationMeters: number;
    isBridgeDeck: boolean;
    waterBody: string;
    nearbySlug: string | null;
    transformNotice: string | null;
    x: number;
    z: number;
    yaw: number;
    parachuteOpen?: boolean;
    nearMotor?: boolean;
    motorDistanceM?: number;
  }>({
    vehicle: 'pejalan',
    speedKmh: 0,
    elevationMeters: WATER_LEVEL_M,
    isBridgeDeck: false,
    waterBody: 'none',
    nearbySlug: null,
    transformNotice: null,
    x: 0,
    z: 0,
    yaw: 0,
    parachuteOpen: false,
    nearMotor: true,
    motorDistanceM: 0,
  });

  // Seluruh 23 titik budaya lintas 6 Puak di Sumatra Utara disaring aktif sesuai filter kategori
  const tobaPlaces = useMemo(
    () =>
      places.filter((p) => {
        if (selectedPuakSlug && !p.puakSlugs.includes(selectedPuakSlug) && !p.isCrossPuak) {
          return false;
        }
        if (p.contentTypes.length === 0) return true;
        return p.contentTypes.some((t) => activeLayers.includes(t));
      }),
    [places, activeLayers, selectedPuakSlug],
  );

  // Refs untuk sinkronisasi Three.js loop tanpa re-init scene saat filter/pilihan berubah
  const tobaPlacesRef = useRef(tobaPlaces);
  tobaPlacesRef.current = tobaPlaces;
  const selectedPuakRef = useRef(selectedPuakSlug);
  selectedPuakRef.current = selectedPuakSlug;
  const selectedSlugRef = useRef(selectedPlaceSlug);
  selectedSlugRef.current = selectedPlaceSlug;
  const hoveredSlugRef = useRef(hoveredSlug);
  hoveredSlugRef.current = hoveredSlug;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const localeRef = useRef(locale);
  localeRef.current = locale;
  const characterModeRef = useRef(characterMode);
  characterModeRef.current = characterMode;
  const characterViewRef = useRef(characterView);
  characterViewRef.current = characterView;
  const explorerAircraftModeRef = useRef(explorerAircraftMode);
  explorerAircraftModeRef.current = explorerAircraftMode;
  const explorerOnFootRef = useRef(explorerOnFoot);
  explorerOnFootRef.current = explorerOnFoot;
  const charSpawnRef = useRef(characterSpawnSlug);
  charSpawnRef.current = characterSpawnSlug;
  const timeOfDayRef = useRef(timeOfDay);
  timeOfDayRef.current = timeOfDay;
  const explorerAudioRef = useRef(explorerAudio);
  explorerAudioRef.current = explorerAudio;
  const fpsSensitivityRef = useRef(fpsSensitivity);
  fpsSensitivityRef.current = fpsSensitivity;

  const virtualDriveRef = useRef({ forward: 0, steer: 0, climb: 0, boost: false, jump: false });
  const lookDeltaRef = useRef({ yaw: 0, pitch: 0 });
  const nearbySlugRef = useRef<string | null>(null);
  const transformTimeoutRef = useRef<number | null>(null);
  const audioCtrlRef = useRef<ReturnType<typeof createExplorerAudioController> | null>(null);

  const sceneRefs = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    landmarks: Map<string, { group: THREE.Group; anchor: THREE.Vector3 }>;
    tourGroup: THREE.Group;
    characterRig: TobaCharacterRig;
    rendererDom: HTMLCanvasElement;
    applyAtmosphere: () => void;
    flyToTarget: { camPos: THREE.Vector3; target: THREE.Vector3; progress: number; startPos: THREE.Vector3; startTarget: THREE.Vector3 } | null;
  } | null>(null);
  const prevModeRef = useRef(mode);
  const prevPuakRef = useRef(selectedPuakSlug);
  const prevCharModeRef = useRef(characterMode);
  const prevTeleportSeqRef = useRef(characterTeleportSeq);

  useEffect(() => {
    if (!checkWebGL2Supported()) {
      setMode('list');
      announce('WebGL tidak tersedia pada perangkat ini. Dialihkan ke Mode Daftar Aksesibel.');
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 1000;
    const height = container.clientHeight || 620;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 420);
    camera.position.copy(modeRef.current === '2d' ? OVERVIEW_2D_POS : OVERVIEW_CAM_POS);

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Pencahayaan Hangat Diorama Museum (Sinkron Terang <-> Gelap)
    const hemiLight = new THREE.HemisphereLight('#FFF8EC', '#6B5344', 1.18);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF3DC', 1.85);
    sunLight.position.set(42, 76, 35);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.radius = 2.4;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 260;
    const d = 92;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#A6D1DC', 0.45);
    rimLight.position.set(-26, 18, -28);
    scene.add(rimLight);

    // Geologi 6 Puak Tanah Batak + Air Danau Toba & Samudra Hindia + Collider Pohon/Batu
    const { group: dioramaGroup, waterMesh, colliders, sampleSurfaceY, updateEnvironment } = buildTobaDioramaGroup();
    scene.add(dioramaGroup);

    // Satwa Khas Toba: Burung Elang/Kuntul terbang & Horbo/Hoda/Rusa berkeliaran
    const faunaRig = buildTobaFaunaGroup();
    scene.add(faunaRig.group);

    // Rig Karakter Penjelajah Amfibi (Motor di Daratan <-> Perahu Solu di Air + Collider Hutan/Batu)
    const characterRig = buildTobaCharacterRig(colliders);
    characterRig.group.visible = characterModeRef.current;
    characterRig.vfxGroup.visible = characterModeRef.current;
    scene.add(characterRig.group, characterRig.vfxGroup);

    if (!audioCtrlRef.current) {
      audioCtrlRef.current = createExplorerAudioController();
    }

    const tourGroup = new THREE.Group();
    tourGroup.name = 'tour-route-group';
    scene.add(tourGroup);

    // Bangunan & Landmark 3D Unik di seluruh 23 lokasi (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing)
    const landmarks = new Map<string, { group: THREE.Group; anchor: THREE.Vector3 }>();
    const clickableMeshes: THREE.Object3D[] = [];
    const lanternMaterials: THREE.MeshStandardMaterial[] = [];

    for (const pl of places) {
      const { x, z } = lngLatToWorld(pl.lng, pl.lat);
      const groundY =
        pl.slug === 'danau-toba' || pl.slug === 'pangururan'
          ? 0.0
          : sampleSurfaceY(x, z);

      const meshGroup = createTobaLandmarkMesh(pl.slug);
      meshGroup.position.set(x, groundY, z);
      scene.add(meshGroup);
      landmarks.set(pl.slug, { group: meshGroup, anchor: new THREE.Vector3(x, groundY, z) });

      meshGroup.traverse((child) => {
        if (child.name === 'animated-boat' && typeof child.userData.worldWaterY === 'number') {
          const syncedBaseY = child.userData.worldWaterY - groundY;
          child.userData.baseY = syncedBaseY;
          child.position.y = syncedBaseY;
        }
        if ((child as THREE.Mesh).isMesh) {
          child.userData.placeSlug = pl.slug;
          clickableMeshes.push(child);
          if (child.name === 'night-glow-accent') {
            const mat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (mat && !lanternMaterials.includes(mat)) {
              lanternMaterials.push(mat);
            }
          }
        }
      });
    }

    const isDarkTheme = () => document.documentElement.getAttribute('data-theme') === 'dark';
    const applyAtmosphere = () => {
      const dark = isDarkTheme();
      const tod = timeOfDayRef.current;
      let skyHex = dark ? '#141923' : '#EFE6D5';
      let fogDensity = dark ? 0.0028 : 0.0018;
      let hemiSky = dark ? '#8BA3C7' : '#FFF8EC';
      let hemiGround = dark ? '#28221D' : '#6B5344';
      let hemiInt = dark ? 0.85 : 1.18;
      let sunColor = dark ? '#FFD8A6' : '#FFF3DC';
      let sunInt = dark ? 1.28 : 1.85;
      let sunPos: [number, number, number] = [42, 76, 35];
      let rimColor = dark ? '#5584A3' : '#A6D1DC';
      let rimInt = dark ? 0.6 : 0.45;
      let exposure = dark ? 0.96 : 1.04;
      let lanternGlow = dark ? 1.1 : 0.65;

      if (tod === 'pagi') {
        skyHex = '#F6DAC4';
        fogDensity = 0.0024;
        hemiSky = '#FFE2C7';
        hemiGround = '#5F4B3D';
        hemiInt = 1.02;
        sunColor = '#FFB978';
        sunInt = 1.68;
        sunPos = [64, 28, 18];
        rimColor = '#B6CBE8';
        rimInt = 0.55;
        exposure = 1.02;
        lanternGlow = 0.75;
      } else if (tod === 'senja') {
        skyHex = '#D98562';
        fogDensity = 0.0028;
        hemiSky = '#F8AA7B';
        hemiGround = '#3E2B26';
        hemiInt = 0.92;
        sunColor = '#FF7E42';
        sunInt = 1.75;
        sunPos = [-64, 22, -18];
        rimColor = '#8474A8';
        rimInt = 0.7;
        exposure = 0.98;
        lanternGlow = 1.55;
      } else if (tod === 'malam') {
        skyHex = '#0C1322';
        fogDensity = 0.0032;
        hemiSky = '#5A79AD';
        hemiGround = '#1A1C24';
        hemiInt = 0.68;
        sunColor = '#C4D7FF';
        sunInt = 0.85;
        sunPos = [-22, 36, 26];
        rimColor = '#3C6D8E';
        rimInt = 0.72;
        exposure = 0.92;
        lanternGlow = 2.45;
      }

      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.FogExp2(skyHex, fogDensity);
      hemiLight.color.set(hemiSky);
      hemiLight.groundColor.set(hemiGround);
      hemiLight.intensity = hemiInt;
      sunLight.color.set(sunColor);
      sunLight.intensity = sunInt;
      sunLight.position.set(sunPos[0], sunPos[1], sunPos[2]);
      rimLight.color.set(rimColor);
      rimLight.intensity = rimInt;
      renderer.toneMappingExposure = exposure;
      for (const lm of lanternMaterials) {
        lm.emissiveIntensity = lanternGlow;
      }
    };
    applyAtmosphere();

    const themeObs = new MutationObserver(applyAtmosphere);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(OVERVIEW_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.minDistance = 8;
    controls.maxDistance = 240;
    controls.maxPolarAngle = modeRef.current === '2d' ? 0.05 : Math.PI * 0.42;
    controls.minPolarAngle = modeRef.current === '2d' ? 0.01 : 0.14;
    controls.update();

    sceneRefs.current = {
      camera,
      controls,
      landmarks,
      tourGroup,
      characterRig,
      rendererDom: renderer.domElement,
      applyAtmosphere,
      flyToTarget: null,
    };

    // Raycaster klik & hover langsung pada model 3D di atas peta + Kontrol FPS/Mouse-Look Karakter
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };
    let isLookDragging = false;
    let lastLookPos = { x: 0, y: 0 };
    const pressedKeys = new Set<string>();

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (characterModeRef.current) {
        isLookDragging = true;
        lastLookPos = { x: e.clientX, y: e.clientY };
      }
    };

    const hitPlaceAt = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      for (const hit of hits) {
        const slug = hit.object.userData.placeSlug as string | undefined;
        if (slug && tobaPlacesRef.current.some((p) => p.slug === slug)) {
          return slug;
        }
      }
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (characterModeRef.current) {
        const sens = fpsSensitivityRef.current;
        if (document.pointerLockElement === renderer.domElement) {
          lookDeltaRef.current.yaw -= e.movementX * 0.0032 * sens;
          lookDeltaRef.current.pitch -= e.movementY * 0.0026 * sens;
          renderer.domElement.style.cursor = 'none';
          return;
        }
        if (isLookDragging) {
          const dx = e.clientX - lastLookPos.x;
          const dy = e.clientY - lastLookPos.y;
          lookDeltaRef.current.yaw -= dx * 0.0042 * sens;
          lookDeltaRef.current.pitch -= dy * 0.0032 * sens;
          lastLookPos = { x: e.clientX, y: e.clientY };
          renderer.domElement.style.cursor = 'grabbing';
          return;
        }
        renderer.domElement.style.cursor = 'crosshair';
        return;
      }

      const slug = hitPlaceAt(e.clientX, e.clientY);
      renderer.domElement.style.cursor = slug ? 'pointer' : 'grab';
      if (slug !== hoveredSlugRef.current) {
        setHoveredSlug(slug);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (characterModeRef.current) {
        isLookDragging = false;
        if (dist <= 5 && document.pointerLockElement !== renderer.domElement) {
          try {
            const p = renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
            if (p && typeof p.catch === 'function') p.catch(() => {});
          } catch {
            // Pointer lock fallback tetap bekerja melalui seret mouse & keyboard
          }
        }
        return;
      }

      if (dist > 6) return; // Abaikan jika drag orbit
      const slug = hitPlaceAt(e.clientX, e.clientY);
      if (slug) {
        selectPlace(slug);
      }
    };

    const onPointerLockChange = () => {
      setPointerLocked(document.pointerLockElement === renderer.domElement);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!characterModeRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      pressedKeys.add(e.code);

      if (!e.repeat) {
        if (e.code === 'KeyV') {
          toggleCharacterView();
        } else if (e.code === 'KeyF') {
          toggleExplorerAircraftMode();
        } else if (e.code === 'KeyG' && !explorerAircraftModeRef.current) {
          toggleExplorerOnFoot();
        } else if (e.code === 'KeyM' && !explorerAircraftModeRef.current) {
          summonMotorToPlayer();
        } else if (e.code === 'KeyE' && !explorerAircraftModeRef.current && nearbySlugRef.current) {
          if (document.pointerLockElement) document.exitPointerLock?.();
          selectPlace(nearbySlugRef.current);
        } else if (e.code === 'KeyR') {
          const sp = getSpawnCoordinatesForPlace(charSpawnRef.current);
          characterRig.teleportTo(sp.x, sp.z, sp.yaw);
          characterRig.resetCameraPitch();
        } else if (e.code === 'KeyC') {
          cycleTimeOfDay();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };

    const onWindowBlur = () => {
      pressedKeys.clear();
      isLookDragging = false;
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);

    // Resize observer + window resize
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const resizeObs =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            onResize();
            projectPinsNow();
          })
        : null;
    resizeObs?.observe(container);

    // Render loop + proyeksi HTML pin + FPS monitor saat kamera aktif bergerak
    let rafId = 0;
    let lastPinUpdate = 0;
    let lastHudUpdate = 0;
    let activeFrames = 0;
    let fpsWindowStart = performance.now();
    let lowFpsAccum = 0;
    let controlsChanging = false;

    controls.addEventListener('start', () => {
      controlsChanging = true;
      if (sceneRefs.current) sceneRefs.current.flyToTarget = null;
      fpsWindowStart = performance.now();
      activeFrames = 0;
    });
    controls.addEventListener('end', () => {
      controlsChanging = false;
    });

    const projectPinsNow = () => {
      const w = container.clientWidth || 1000;
      const h = container.clientHeight || 620;
      const hasSidePanel = Boolean(selectedSlugRef.current || selectedPuakRef.current);
      const drawerReserve = hasSidePanel ? (w >= 1024 ? 446 : w >= 768 ? 376 : 0) : 0;
      const minPinTopY = w < 768 ? 84 : 88;
      const camDist = camera.position.distanceTo(controls.target);

      const raw = tobaPlacesRef.current
        .map((pl) => {
          const entry = landmarks.get(pl.slug);
          if (!entry) return { place: pl, x: -999, y: -999, visible: false, compact: false };
          const worldPt = entry.anchor.clone().add(new THREE.Vector3(0, 2.35, 0));
          const projected = worldPt.project(camera);
          const inFront = projected.z > -1 && projected.z < 1;
          const sx = (projected.x * 0.5 + 0.5) * w;
          const sy = (-projected.y * 0.5 + 0.5) * h;
          const visible =
            inFront && sx >= 24 && sx <= w - drawerReserve - 24 && sy >= minPinTopY && sy <= h - 76;
          return { place: pl, x: sx, y: sy, visible, compact: false };
        })
        .sort((a, b) => {
          const aSel = a.place.slug === selectedSlugRef.current ? 0 : 1;
          const bSel = b.place.slug === selectedSlugRef.current ? 0 : 1;
          if (aSel !== bSel) return aSel - bSel;
          const aPri = a.place.kind === 'hub' || a.place.slug === 'pusuk-buhit' ? 0 : 1;
          const bPri = b.place.kind === 'hub' || b.place.slug === 'pusuk-buhit' ? 0 : 1;
          return aPri - bPri || a.y - b.y;
        });

      const placedBoxes: Array<{ cx: number; cy: number; hw: number; hh: number }> = [];
      const minX = 24;
      const maxX = Math.max(minX + 60, w - drawerReserve - 24);
      const minY = minPinTopY;
      const maxY = Math.max(minY + 60, h - 72);

      const overlapsAny = (cx: number, cy: number, hw: number, hh: number) =>
        placedBoxes.some((b) => Math.abs(cx - b.cx) < hw + b.hw && Math.abs(cy - b.cy) < hh + b.hh);

      const tryOffsets: ReadonlyArray<[number, number]> = [
        [0, 0],
        [0, -28],
        [0, 28],
        [-32, 0],
        [32, 0],
        [-28, -24],
        [28, -24],
        [-28, 24],
        [28, 24],
      ];

      for (const pin of raw) {
        if (!pin.visible) continue;
        const isSel = pin.place.slug === selectedSlugRef.current;
        const isHov = pin.place.slug === hoveredSlugRef.current;
        const shortName = getShortPinLabel(pin.place.name);
        const fullHW = Math.max(36, (shortName.length * 6.4 + 34) / 2) + 5;
        const fullHH = 16;
        const isPrimaryPin =
          pin.place.kind === 'hub' ||
          pin.place.slug === 'pusuk-buhit' ||
          pin.place.slug === 'danau-toba';
        const preferCompact =
          !isSel &&
          !isHov &&
          (modeRef.current === '2d' || camDist > 38) &&
          !isPrimaryPin;

        if (!preferCompact && !overlapsAny(pin.x, pin.y - 13, fullHW, fullHH)) {
          pin.compact = false;
          placedBoxes.push({ cx: pin.x, cy: pin.y - 13, hw: fullHW, hh: fullHH });
          continue;
        }

        if (isSel) {
          pin.compact = false;
          let placed = false;
          for (const [dx, dy] of tryOffsets) {
            const nx = Math.max(minX + fullHW, Math.min(maxX - fullHW, pin.x + dx));
            const ny = Math.max(minY + 26, Math.min(maxY, pin.y + dy));
            if (!overlapsAny(nx, ny - 13, fullHW, fullHH)) {
              pin.x = nx;
              pin.y = ny;
              placedBoxes.push({ cx: nx, cy: ny - 13, hw: fullHW, hh: fullHH });
              placed = true;
              break;
            }
          }
          if (!placed) {
            placedBoxes.push({ cx: pin.x, cy: pin.y - 13, hw: fullHW, hh: fullHH });
          }
          continue;
        }

        // Untuk titik padat, ciutkan ke dot halus dan geser agar 100% bebas tumpukan
        const dotR = 14;
        pin.compact = true;
        let placedCompact = false;
        for (const [dx, dy] of tryOffsets) {
          const nx = pin.x + dx;
          const ny = pin.y + dy;
          if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
          if (!overlapsAny(nx, ny - 12, dotR, dotR)) {
            pin.x = nx;
            pin.y = ny;
            placedBoxes.push({ cx: nx, cy: ny - 12, hw: dotR, hh: dotR });
            placedCompact = true;
            break;
          }
        }
        if (!placedCompact) {
          pin.visible = false;
        }
      }

      setProjectedPins(raw);
    };

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const clock = new THREE.Clock();
    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = reducedMotion ? 0 : clock.elapsedTime;
      const scaleAlpha = 1 - Math.exp(-10 * dt);

      // Animasi riak air, awan, kabut danau, air terjun Sipiso-piso & uap kawah Karo
      waterMesh.position.y = reducedMotion ? 0 : Math.sin(t * 1.05) * 0.018;
      const waterMat = waterMesh.material as THREE.MeshPhysicalMaterial;
      if (!reducedMotion && waterMat.normalMap) {
        waterMat.normalMap.offset.set((t * 0.014) % 1, (t * 0.01) % 1);
      }
      updateEnvironment(t, timeOfDayRef.current, reducedMotion);

      for (const [slug, entry] of landmarks.entries()) {
        const activeFilterMatch = tobaPlacesRef.current.some((p) => p.slug === slug);
        entry.group.visible = activeFilterMatch;
        if (!activeFilterMatch) continue;

        const isSelected = selectedSlugRef.current === slug;
        const isHovered = hoveredSlugRef.current === slug;
        // Skala bangunan sangat halus (<= 1.06) agar pondasi tetap menapak rapat di teras tanpa melayang
        const targetScale = isSelected ? 1.06 : isHovered ? 1.04 : 1.0;
        entry.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), scaleAlpha);

        entry.group.traverse((child) => {
          if (child.name === 'selection-halo') {
            const mat = (child as THREE.Mesh).material as THREE.MeshBasicMaterial;
            mat.opacity = isSelected ? 0.84 + 0.12 * Math.sin(t * 2.4) : isHovered ? 0.68 : 0.34;
            const haloS = isSelected ? 1.05 + 0.04 * Math.sin(t * 2.4) : 1.0;
            child.scale.set(haloS, haloS, 1);
          } else if (child.name === 'animated-mist') {
            child.rotation.z = t * 0.26;
            child.position.y = 0.96 + Math.sin(t * 1.2) * 0.05;
          } else if (child.name === 'animated-mist-outer') {
            child.rotation.z = -t * 0.18;
            child.position.y = 1.12 + Math.cos(t * 1.05) * 0.04;
          } else if (child.name === 'animated-boat') {
            const baseY = typeof child.userData.baseY === 'number' ? child.userData.baseY : 0;
            const phase = typeof child.userData.phase === 'number' ? child.userData.phase : 0;
            child.position.y = baseY + Math.sin(t * 1.55 + phase) * 0.032;
            child.rotation.z = Math.sin(t * 1.15 + phase) * 0.04;
            child.rotation.x = Math.cos(t * 0.9 + phase) * 0.025;
          } else if (child.name === 'animated-banner') {
            const baseRotY = typeof child.userData.baseRotY === 'number' ? child.userData.baseRotY : 0;
            const phase = typeof child.userData.phase === 'number' ? child.userData.phase : 0;
            child.rotation.y = baseRotY + Math.sin(t * 2.4 + phase) * 0.1;
          } else if (child.name === 'animated-puppet') {
            const baseY = typeof child.userData.baseY === 'number' ? child.userData.baseY : 0.36;
            const beat = (1 - Math.cos(t * 2.6)) * 0.5;
            child.position.y = baseY + beat * 0.018;
            child.rotation.y = Math.sin(t * 1.1) * 0.34;
            child.rotation.z = Math.sin(t * 1.3) * 0.032;
          } else if (child.name === 'puppet-arm-left') {
            child.rotation.x = -0.32 + Math.sin(t * 2.6) * 0.28;
            child.rotation.z = 0.18 + Math.cos(t * 2.6) * 0.14;
          } else if (child.name === 'puppet-arm-right') {
            child.rotation.x = -0.32 + Math.sin(t * 2.6 + 0.35) * 0.28;
            child.rotation.z = -(0.18 + Math.cos(t * 2.6 + 0.35) * 0.14);
          } else if (child.name === 'puppet-head') {
            child.rotation.x = Math.sin(t * 2.6) * 0.06;
            child.rotation.y = Math.sin(t * 1.1) * 0.1;
          } else if (child.name === 'animated-waterfall') {
            const wmat = (child as THREE.Mesh).material as THREE.MeshStandardMaterial;
            wmat.emissiveIntensity = 0.22 + 0.16 * Math.sin(t * 3.8);
          }
        });
      }

      // Animasi burung terbang & hewan darat khas Toba berkeliaran di padang rumput
      if (!reducedMotion) {
        faunaRig.update(t);
      }

      // Animasi lembut titik henti & suar Tur Terpandu aktif
      tourGroup.traverse((child) => {
        if (child.name === 'tour-stop-active') {
          const pulse = reducedMotion ? 1 : 1 + 0.14 * Math.sin(t * 3.2);
          child.scale.set(pulse, pulse, 1);
        } else if (child.name === 'tour-stop-beacon') {
          if (!reducedMotion) {
            child.rotation.y = t * 1.6;
            const baseBeaconY = typeof child.userData.baseY === 'number' ? child.userData.baseY : child.position.y;
            child.position.y = baseBeaconY + Math.sin(t * 2.8) * 0.14;
          }
        }
      });

      // Update Mode Karakter Penjelajah Amfibi (Motor <-> Perahu + FPP/TPP + Paspor & Audio)
      const pushHudIfDue = (
        vehicle: VehicleKind,
        speedKmh: number,
        elevationMeters: number,
        isBridgeDeck: boolean,
        waterBody: string,
        nearbySlug: string | null,
        justTransformed: boolean,
        tx: number,
        tz: number,
        tyaw: number,
        newlyVisitedName: string | null,
        justCrashed?: boolean,
        justRespawned?: boolean,
        parachuteOpen?: boolean,
        nearMotor?: boolean,
        motorDistanceM?: number,
      ) => {
        if (justTransformed || justCrashed || justRespawned || newlyVisitedName || now - lastHudUpdate > 85) {
          lastHudUpdate = now;
          const isEn = localeRef.current === 'en';
          let notice: string | null | undefined;
          if (justCrashed) {
            notice = isEn
              ? 'Plane Crashed & Exploded! Respawning...'
              : 'Pesawat Menabrak & Meledak! Respawn...';
            announce(notice);
          } else if (justRespawned) {
            notice = isEn
              ? 'Aircraft Respawned in Mid-Air!'
              : 'Pesawat Respawn Kembali di Udara!';
            announce(notice);
          } else if (justTransformed) {
            notice =
              vehicle === 'pesawat'
                ? isEn
                  ? 'Takeoff! Flying Batak Aircraft!'
                  : 'Pesawat Perintis Lepas Landas!'
                : vehicle === 'parasut'
                  ? isEn
                    ? 'Skydiving! Press Space to open Parachute!'
                    : 'Terjun Bebas! Tekan Spasi untuk buka Parasut!'
                  : vehicle === 'perahu'
                    ? isEn
                      ? 'Transformed into Solu Boat on Water!'
                      : 'Transformasi ke Perahu Solu di Perairan!'
                    : vehicle === 'pejalan'
                      ? isEn
                        ? 'Walking on Foot!'
                        : 'Mode Jalan Kaki Aktif!'
                      : isEn
                        ? 'Riding Batak Motorcycle!'
                        : 'Mengendarai Sepeda Motor!';
            announce(notice);
          } else if (newlyVisitedName) {
            notice = isEn ? `Discovered: ${newlyVisitedName}!` : `Situs Baru Dikunjungi: ${newlyVisitedName}!`;
            announce(notice);
          }
          if (notice) {
            if (transformTimeoutRef.current) window.clearTimeout(transformTimeoutRef.current);
            transformTimeoutRef.current = window.setTimeout(() => {
              setExplorerHud((prev) => ({ ...prev, transformNotice: null }));
            }, 2200);
          }
          setExplorerHud((prev) => ({
            vehicle,
            speedKmh,
            elevationMeters,
            isBridgeDeck,
            waterBody,
            nearbySlug,
            x: tx,
            z: tz,
            yaw: tyaw,
            parachuteOpen,
            nearMotor,
            motorDistanceM,
            transformNotice: notice !== undefined ? notice : prev.transformNotice,
          }));
        }
      };

      if (characterModeRef.current) {
        characterRig.group.visible = true;
        characterRig.vfxGroup.visible = true;
        controls.enabled = false;

        const keyForward =
          (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp') ? 1 : 0) -
          (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown') ? 1 : 0);
        const keySteer =
          (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft') ? 1 : 0) -
          (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight') ? 1 : 0);
        const keyBoost = pressedKeys.has('ShiftLeft') || pressedKeys.has('ShiftRight');
        const isFlyingMode = explorerAircraftModeRef.current;
        const keyJump = !isFlyingMode && pressedKeys.has('Space');
        const keyBrake = !isFlyingMode && pressedKeys.has('KeyB');
        const keyClimb =
          (pressedKeys.has('KeyQ') || (isFlyingMode && pressedKeys.has('Space')) ? 1 : 0) -
          (pressedKeys.has('KeyE') || pressedKeys.has('KeyZ') ? 1 : 0);
        const headlightOn = timeOfDayRef.current === 'senja' || timeOfDayRef.current === 'malam';

        const ctrlInput: ExplorerControlInput = {
          forward: Math.max(-1, Math.min(1, keyForward + virtualDriveRef.current.forward)),
          steer: Math.max(-1, Math.min(1, keySteer + virtualDriveRef.current.steer)),
          boost: keyBoost || virtualDriveRef.current.boost,
          brake: keyBrake,
          jump: keyJump || virtualDriveRef.current.jump,
          climb: Math.max(-1, Math.min(1, keyClimb + virtualDriveRef.current.climb)),
          aircraftMode: isFlyingMode,
          onFoot: explorerOnFootRef.current,
          headlightOn,
          lookDeltaYaw: lookDeltaRef.current.yaw,
          lookDeltaPitch: lookDeltaRef.current.pitch,
        };
        lookDeltaRef.current.yaw = 0;
        lookDeltaRef.current.pitch = 0;

        const tel = characterRig.update(dt, t, ctrlInput, characterViewRef.current, camera, reducedMotion);

        // Deteksi lokasi budaya terdekat (radius 2.6 unit dunia) untuk info cepat [E] & stempel paspor
        let closestSlug: string | null = null;
        let closestDist = 2.6;
        for (const [slug, entry] of landmarks.entries()) {
          if (slug === 'danau-toba') continue;
          const dist = Math.hypot(tel.x - entry.anchor.x, tel.z - entry.anchor.z);
          if (dist < closestDist) {
            closestDist = dist;
            closestSlug = slug;
          }
        }
        nearbySlugRef.current = closestSlug;

        let newlyVisitedName: string | null = null;
        if (closestSlug && markPlaceVisited(closestSlug)) {
          const foundPl = places.find((p) => p.slug === closestSlug);
          newlyVisitedName = foundPl ? getShortPinLabel(foundPl.name) : closestSlug;
        }

        audioCtrlRef.current?.update(
          explorerAudioRef.current,
          tel.vehicle,
          tel.crashed ? 0 : tel.speedKmh,
          tel.justTransformed,
          tel.justCrashed,
          tel.justJumped,
        );

        pushHudIfDue(
          tel.vehicle,
          tel.speedKmh,
          tel.elevationMeters,
          tel.isBridgeDeck,
          tel.waterBody,
          closestSlug,
          tel.justTransformed,
          tel.x,
          tel.z,
          tel.yaw,
          newlyVisitedName,
          tel.justCrashed,
          tel.justRespawned,
          tel.parachuteOpen,
          tel.nearMotor,
          tel.motorDistanceM,
        );
      } else {
        characterRig.group.visible = false;
        characterRig.vfxGroup.visible = false;
        controls.enabled = true;
        audioCtrlRef.current?.update(false, 'motor', 0, false);

        // Smooth delta-time FlyTo interpolation (independen terhadap refresh rate layar)
        const fly = sceneRefs.current?.flyToTarget;
        if (fly) {
          fly.progress = Math.min(1, fly.progress + dt / 1.05);
          const ease = 1 - Math.pow(1 - fly.progress, 3);
          camera.position.lerpVectors(fly.startPos, fly.camPos, ease);
          controls.target.lerpVectors(fly.startTarget, fly.target, ease);
          if (fly.progress >= 1 && sceneRefs.current) {
            sceneRefs.current.flyToTarget = null;
          }
        }

        controls.update();
      }

      renderer.render(scene, camera);

      if (now - lastPinUpdate > 32) {
        projectPinsNow();
        lastPinUpdate = now;
      }

      if (controlsChanging && !characterModeRef.current && !sceneRefs.current?.flyToTarget) {
        activeFrames++;
        const elapsed = now - fpsWindowStart;
        if (elapsed >= 1000) {
          const fps = (activeFrames * 1000) / elapsed;
          if (fps < 8) {
            lowFpsAccum += elapsed;
            if (lowFpsAccum >= 8000) setLowFpsAlert(true);
          } else {
            lowFpsAccum = 0;
          }
          activeFrames = 0;
          fpsWindowStart = now;
        }
      }
    };

    setMapReady(true);
    projectPinsNow();
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      if (transformTimeoutRef.current) window.clearTimeout(transformTimeoutRef.current);
      if (document.pointerLockElement === renderer.domElement) {
        document.exitPointerLock?.();
      }
      themeObs.disconnect();
      resizeObs?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if ((mesh.name === 'selection-halo' || obj.parent === tourGroup) && mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      renderer.dispose();
      audioCtrlRef.current?.dispose();
      audioCtrlRef.current = null;
      sceneRefs.current = null;
      setMapReady(false);
    };
  }, [places, selectPlace, announce, setMode, cycleTimeOfDay, markPlaceVisited, toggleCharacterView, toggleExplorerAircraftMode, toggleExplorerOnFoot, summonMotorToPlayer]);

  // Sinkronisasi Atmosfer 4 Waktu (Pagi / Siang / Senja / Malam) secara instan tanpa re-init WebGL
  useEffect(() => {
    sceneRefs.current?.applyAtmosphere();
  }, [timeOfDay, mapReady]);

  // Jalur visual Tur Terpandu di atas lanskap Toba
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !mapReady) return;

    while (sr.tourGroup.children.length > 0) {
      const ch = sr.tourGroup.children[0] as THREE.Mesh;
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) {
        const mats = Array.isArray(ch.material) ? ch.material : [ch.material];
        mats.forEach((m) => m.dispose());
      }
      sr.tourGroup.remove(ch);
    }

    const tour = guidedTours.find((t) => t.slug === activeTourSlug);
    if (!tour) return;

    const tobaStops = tour.stops
      .map((s, originalIdx) => {
        const pl = places.find((p) => p.slug === s.placeSlug);
        const entry = pl ? sr.landmarks.get(pl.slug) : undefined;
        return pl && entry ? { place: pl, anchor: entry.anchor, originalIdx } : null;
      })
      .filter((v): v is { place: PlaceDTO; anchor: THREE.Vector3; originalIdx: number } => v !== null);

    if (tobaStops.length === 0) return;

    // Tambahkan kurva rute per segmen: segmen terlewati/aktif menyala emas terang, segmen berikutnya perunggu lembut
    if (tobaStops.length >= 2) {
      const subSteps = 18;
      for (let i = 0; i < tobaStops.length - 1; i++) {
        const a = tobaStops[i].place;
        const b = tobaStops[i + 1].place;
        const segSamples: THREE.Vector3[] = [];
        for (let k = 0; k <= subSteps; k++) {
          const frac = k / subSteps;
          const lng = a.lng + (b.lng - a.lng) * frac;
          const lat = a.lat + (b.lat - a.lat) * frac;
          const { x, z } = lngLatToWorld(lng, lat);
          const elev = Math.max(WATER_LEVEL_M + 8, sampleTobaElevationMeters(lng, lat));
          const arcLift = Math.sin(frac * Math.PI) * 0.28;
          segSamples.push(new THREE.Vector3(x, worldToHeightY(elev) + 0.34 + arcLift, z));
        }
        const isCompletedOrCurrent = i < tourStopIndex;
        const segCurve = new THREE.CatmullRomCurve3(segSamples);
        const tubeGeo = new THREE.TubeGeometry(segCurve, 28, isCompletedOrCurrent ? 0.095 : 0.068, 8, false);
        const tubeMat = new THREE.MeshStandardMaterial({
          color: isCompletedOrCurrent ? '#E5B84B' : '#A98448',
          emissive: isCompletedOrCurrent ? '#C98A1C' : '#5E4720',
          emissiveIntensity: isCompletedOrCurrent ? 0.72 : 0.32,
          roughness: 0.35,
        });
        sr.tourGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
      }
    }

    for (const stop of tobaStops) {
      const isActiveStop = stop.originalIdx === tourStopIndex;
      const isPassedStop = stop.originalIdx < tourStopIndex;
      const ringGeo = new THREE.RingGeometry(isActiveStop ? 0.88 : 0.62, isActiveStop ? 1.16 : 0.78, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isActiveStop ? '#9E2A22' : isPassedStop ? '#E5B84B' : '#A98448',
        transparent: true,
        opacity: isActiveStop ? 0.94 : 0.72,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(stop.anchor.x, stop.anchor.y + 0.16, stop.anchor.z);
      if (isActiveStop) {
        ring.name = 'tour-stop-active';
        const beaconGeo = new THREE.OctahedronGeometry(0.28, 0);
        const beaconMat = new THREE.MeshStandardMaterial({
          color: '#E5B84B',
          emissive: '#D48F1C',
          emissiveIntensity: 0.75,
          roughness: 0.25,
          metalness: 0.4,
        });
        const beacon = new THREE.Mesh(beaconGeo, beaconMat);
        const baseY = stop.anchor.y + 2.25;
        beacon.position.set(stop.anchor.x, baseY, stop.anchor.z);
        beacon.name = 'tour-stop-beacon';
        beacon.userData.baseY = baseY;
        sr.tourGroup.add(beacon);
      } else {
        const pinCap = new THREE.Mesh(
          new THREE.SphereGeometry(0.14, 10, 8),
          new THREE.MeshStandardMaterial({
            color: isPassedStop ? '#E5B84B' : '#B99252',
            emissive: '#7A5418',
            emissiveIntensity: 0.35,
          }),
        );
        pinCap.position.set(stop.anchor.x, stop.anchor.y + 0.36, stop.anchor.z);
        sr.tourGroup.add(pinCap);
      }
      sr.tourGroup.add(ring);
    }
  }, [activeTourSlug, tourStopIndex, mapReady, guidedTours, places]);

  // Sinkronisasi Mode Penjelajah Karakter (FOV 60°, near 0.05 FPP/TPP, & teleport lokasi)
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !mapReady) return;

    const entering = !prevCharModeRef.current && characterMode;
    const exiting = prevCharModeRef.current && !characterMode;
    const teleportChanged = prevTeleportSeqRef.current !== characterTeleportSeq;
    prevCharModeRef.current = characterMode;
    prevTeleportSeqRef.current = characterTeleportSeq;

    if (characterMode) {
      sr.flyToTarget = null;
      sr.controls.enabled = false;
      sr.camera.fov = 60;
      sr.camera.near = 0.05;
      sr.camera.updateProjectionMatrix();

      if (entering || teleportChanged) {
        const sp = getSpawnCoordinatesForPlace(characterSpawnSlug);
        const tel = sr.characterRig.teleportTo(sp.x, sp.z, sp.yaw);
        sr.characterRig.resetCameraPitch();
        setExplorerHud((prev) => ({
          ...prev,
          vehicle: tel.vehicle,
          speedKmh: 0,
          elevationMeters: tel.elevationMeters,
          isBridgeDeck: tel.isBridgeDeck,
          waterBody: tel.waterBody,
          x: tel.x,
          z: tel.z,
          yaw: tel.yaw,
        }));
      }
    } else if (exiting) {
      if (document.pointerLockElement === sr.rendererDom) {
        document.exitPointerLock?.();
      }
      sr.camera.fov = 42;
      sr.camera.near = 0.5;
      sr.camera.updateProjectionMatrix();
      sr.controls.enabled = true;
      sr.rendererDom.style.cursor = 'grab';
      if (!selectedPlaceSlug) {
        sr.flyToTarget = {
          startPos: sr.camera.position.clone(),
          startTarget: sr.controls.target.clone(),
          camPos: OVERVIEW_CAM_POS.clone(),
          target: OVERVIEW_TARGET.clone(),
          progress: 0,
        };
      }
    }
  }, [characterMode, characterSpawnSlug, characterTeleportSeq, mapReady, selectedPlaceSlug]);

  // Pindahkan motor ke samping posisi penjelajah saat tombol/tombol M ditekan
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !mapReady || !characterMode || motorSummonSeq === 0) return;
    sr.characterRig.summonMotor();
  }, [motorSummonSeq, characterMode, mapReady]);

  // Smooth flyTo saat tempat dipilih, Puak dipilih, atau mode 2D <-> 3D berubah (tanpa rebuild WebGL)
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !mapReady || characterMode) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const is2d = mode === '2d';
    const modeChanged = prevModeRef.current !== mode;
    const puakChanged = prevPuakRef.current !== selectedPuakSlug;
    prevModeRef.current = mode;
    prevPuakRef.current = selectedPuakSlug;

    sr.controls.maxPolarAngle = is2d ? 0.05 : Math.PI * 0.42;
    sr.controls.minPolarAngle = is2d ? 0.01 : 0.14;

    const scheduleFlyTo = (camPos: THREE.Vector3, target: THREE.Vector3) => {
      if (reducedMotion) {
        sr.camera.position.copy(camPos);
        sr.controls.target.copy(target);
        sr.flyToTarget = null;
      } else {
        sr.flyToTarget = {
          startPos: sr.camera.position.clone(),
          startTarget: sr.controls.target.clone(),
          camPos,
          target,
          progress: 0,
        };
      }
    };

    if (selectedPlaceSlug) {
      const entry = sr.landmarks.get(selectedPlaceSlug);
      if (entry) {
        const camOffset = is2d
          ? new THREE.Vector3(0, 22, 0.35)
          : (SITE_CAMERA_OFFSETS[selectedPlaceSlug] ?? new THREE.Vector3(7.2, 8.4, 10.6)).clone();

        // Geser target + posisi kamera sepanjang vektor kanan kamera agar subjek tetap di kiri drawer dari sudut mana pun
        const drawerShift = window.innerWidth >= 1024 ? 2.7 : 0;
        const horizRight =
          is2d || (Math.abs(camOffset.x) < 0.1 && Math.abs(camOffset.z) < 0.6)
            ? new THREE.Vector3(1, 0, 0)
            : new THREE.Vector3(camOffset.z, 0, -camOffset.x).normalize();
        const shiftVec = horizRight.multiplyScalar(drawerShift);

        const target = entry.anchor.clone().add(new THREE.Vector3(0, 0.45, 0)).add(shiftVec);
        const camPos = entry.anchor.clone().add(camOffset).add(shiftVec);
        scheduleFlyTo(camPos, target);
      }
    } else if (puakChanged && selectedPuakSlug && PUAK_CAMERA_VIEWS[selectedPuakSlug]) {
      const pv = PUAK_CAMERA_VIEWS[selectedPuakSlug];
      if (is2d) {
        scheduleFlyTo(new THREE.Vector3(pv.target.x, 28, pv.target.z + 0.5), pv.target.clone());
      } else {
        scheduleFlyTo(pv.camPos.clone(), pv.target.clone());
      }
    } else if (modeChanged || (puakChanged && !selectedPuakSlug)) {
      scheduleFlyTo(is2d ? OVERVIEW_2D_POS.clone() : OVERVIEW_CAM_POS.clone(), OVERVIEW_TARGET.clone());
    }
  }, [selectedPlaceSlug, selectedPuakSlug, mapReady, mode, characterMode]);

  const moveCameraBy = (opts: { zoomFactor?: number; panX?: number; panZ?: number; rotateRad?: number; tilt2d?: boolean }) => {
    const sr = sceneRefs.current;
    if (!sr) return;
    const offset = sr.camera.position.clone().sub(sr.controls.target);

    if (opts.zoomFactor) {
      offset.multiplyScalar(opts.zoomFactor);
      const len = offset.length();
      if (len >= 8 && len <= 240) {
        sr.camera.position.copy(sr.controls.target).add(offset);
      }
    }
    if (opts.panX || opts.panZ) {
      const delta = new THREE.Vector3(opts.panX ?? 0, 0, opts.panZ ?? 0);
      sr.camera.position.add(delta);
      sr.controls.target.add(delta);
    }
    if (opts.rotateRad) {
      offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), opts.rotateRad);
      sr.camera.position.copy(sr.controls.target).add(offset);
    }
    if (opts.tilt2d !== undefined) {
      setMode(opts.tilt2d ? '2d' : '3d');
    }
  };

  if (mode === 'list') return null;

  const hasSidePanel = Boolean(selectedPlaceSlug || selectedPuakSlug);

  return (
    <div
      role="region"
      aria-label="Diorama 3D Geologi dan Budaya Wilayah Toba"
      style={{ position: 'relative', width: '100%', height: '100%', minHeight: 0, overflow: 'hidden' }}
    >
      {!mapReady && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 5,
            background: 'linear-gradient(180deg, #EFE6D5 0%, #D9CFC0 65%, #2B7B8C 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            textAlign: 'center',
          }}
        >
          <p style={{ fontWeight: 800, fontSize: '1.25rem', margin: 0 }}>Memahat Diorama 3D Geologi Danau Toba…</p>
          <p style={{ fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
            Anda dapat langsung beralih ke Mode Daftar kapan saja.
          </p>
        </div>
      )}

      {/* Kanvas WebGL Three.js */}
      <div ref={containerRef} aria-hidden="true" style={{ width: '100%', height: '100%' }} />

      {/* Roving Tabindex Projected HTML Pins */}
      <div
        role="group"
        aria-label="Daftar titik lokasi budaya di diorama Toba"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 12 }}
      >
        {projectedPins.map((pin, idx) => {
          const isHub = pin.place.kind === 'hub' || pin.place.isCrossPuak;
          const isSelected = pin.place.slug === selectedPlaceSlug;
          return (
            <button
              key={pin.place.id}
              ref={(el) => {
                pinRefs.current[idx] = el;
              }}
              type="button"
              tabIndex={pin.visible && idx === rovingIndex ? 0 : -1}
              aria-hidden={!pin.visible}
              title={pin.place.name}
              aria-label={`${pin.place.name}${pin.place.isCrossPuak ? ' (Landmark Lintas Puak)' : ''}, ${pin.place.contentCount} kategori konten`}
              aria-pressed={isSelected}
              className={`hotspot-pin ${isHub ? 'hotspot-pin--hub' : ''} ${isSelected ? 'hotspot-pin--selected' : ''} ${pin.compact && !isSelected ? 'hotspot-pin--compact' : ''}`}
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                transform: `translate3d(${pin.x}px, ${pin.y}px, 0) translate(-50%, -100%)`,
                pointerEvents: pin.visible ? 'auto' : 'none',
                opacity: pin.visible ? 1 : 0,
              }}
              onClick={() => selectPlace(pin.place.slug)}
              onFocus={() => setRovingIndex(idx)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  const next = (idx + 1) % projectedPins.length;
                  setRovingIndex(next);
                  pinRefs.current[next]?.focus();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const prev = (idx - 1 + projectedPins.length) % projectedPins.length;
                  setRovingIndex(prev);
                  pinRefs.current[prev]?.focus();
                }
              }}
            >
              <span className="hotspot-pin-dot" aria-hidden="true">
                <CategoryIcon type={pin.place.contentTypes[0] ?? 'history_event'} size={11} />
              </span>
              <span className="hotspot-pin-label">{getShortPinLabel(pin.place.name)}</span>
            </button>
          );
        })}
      </div>

      {/* Peringatan FPS Rendah (< 8 fps saat drag > 8s) */}
      {lowFpsAlert && (
        <div
          role="alert"
          className="card-surface"
          style={{
            position: 'absolute',
            top: '76px',
            left: '50%',
            transform: 'translateX(-50%)',
            maxWidth: '300px',
            zIndex: 25,
            padding: '8px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            flexWrap: 'wrap',
          }}
        >
          <span style={{ fontSize: '0.8rem', fontWeight: 600 }}>Performa 3D lambat.</span>
          <button type="button" className="btn-primary" style={{ minHeight: '34px', fontSize: '0.78rem', padding: '4px 10px' }} onClick={() => setMode('2d')}>
            Mode 2D
          </button>
          <button type="button" className="btn-secondary" aria-label="Tutup peringatan performa" style={{ minHeight: '34px', fontSize: '0.78rem', padding: '4px 8px' }} onClick={() => setLowFpsAlert(false)}>
            Tutup
          </button>
        </div>
      )}

      {/* Retikel Halus FPS saat FPP aktif */}
      {characterMode && characterView === 'fpp' && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: '10px',
            height: '10px',
            transform: 'translate(-50%, -50%)',
            borderRadius: '999px',
            border: '1.5px solid rgba(255, 255, 255, 0.85)',
            boxShadow: '0 0 6px rgba(15, 23, 42, 0.55)',
            pointerEvents: 'none',
            zIndex: 14,
          }}
        />
      )}

      {/* Notifikasi Transformasi Motor <-> Perahu Solu & Paspor Eksplorasi */}
      {characterMode && explorerHud.transformNotice && (
        <div
          role="status"
          className="card-surface explorer-transform-toast"
        >
          {explorerHud.vehicle === 'pesawat' ? (
            <Plane size={15} aria-hidden="true" />
          ) : explorerHud.vehicle === 'perahu' ? (
            <Ship size={15} aria-hidden="true" />
          ) : (
            <Bike size={15} aria-hidden="true" />
          )}
          <span>{explorerHud.transformNotice}</span>
        </div>
      )}

      {/* Mini-Map Radar 6 Puak + Kompas Mata Angin + Progres Paspor + Klik Lompat */}
      {characterMode && !activeTourSlug && (() => {
        const compass = headingToCompass(explorerHud.yaw);
        const px = 48 + (explorerHud.x / DIORAMA_BOUNDS.worldWidth) * 86;
        const py = 84 + (explorerHud.z / DIORAMA_BOUNDS.worldDepth) * 150.5;

        let nearestPlace: PlaceDTO | null = null;
        let nearestWorldDist = Number.POSITIVE_INFINITY;
        for (const pl of places) {
          if (pl.slug === 'danau-toba') continue;
          const wp = lngLatToWorld(pl.lng, pl.lat);
          const d = Math.hypot(explorerHud.x - wp.x, explorerHud.z - wp.z);
          if (d < nearestWorldDist) {
            nearestWorldDist = d;
            nearestPlace = pl;
          }
        }
        const distMeters = Math.round(nearestWorldDist * 1580);
        const distLabel = distMeters >= 1000 ? `${(distMeters / 1000).toFixed(1)} km` : `${distMeters} m`;

        return (
          <div className="explorer-radar card-surface" aria-label="Kompas dan Mini-Peta Radar 6 Puak">
            <div className="explorer-radar-top">
              <span className="explorer-compass-pill" title={`Arah hadap ${compass.deg}°`}>
                <Compass size={12} aria-hidden="true" />
                <strong>{compass.cardinal}</strong>
                <span>{compass.deg}°</span>
              </span>
              <span
                className="explorer-passport-pill"
                title={`Paspor Eksplorasi: ${visitedPlaceSlugs.length} dari ${places.length} situs dikunjungi`}
              >
                <Award size={12} aria-hidden="true" />
                <span>
                  {visitedPlaceSlugs.length}/{places.length}
                </span>
              </span>
            </div>

            <svg viewBox="0 0 96 168" className="explorer-radar-svg" role="img" aria-label="Peta mini interaktif 6 Puak">
              <rect x="4" y="4" width="88" height="160" rx="8" fill="#5D7D47" opacity="0.24" stroke="currentColor" strokeOpacity="0.16" />
              {/* Siluet Kaldera Danau Toba, Pulau Samosir & Pulau Sibandang 1:1 OSM */}
              <path d={RADAR_LAKE_PATH} fill="#277D8F" opacity="0.78" />
              <path d={RADAR_SAMOSIR_PATH} fill="#7EA055" />
              <path d={RADAR_SIBANDANG_PATH} fill="#7EA055" />

              {places.map((pl) => {
                const wp = lngLatToWorld(pl.lng, pl.lat);
                const dx = 48 + (wp.x / DIORAMA_BOUNDS.worldWidth) * 86;
                const dy = 84 + (wp.z / DIORAMA_BOUNDS.worldDepth) * 150.5;
                const isVisited = visitedPlaceSlugs.includes(pl.slug);
                const isNear = explorerHud.nearbySlug === pl.slug;
                return (
                  <g
                    key={pl.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => spawnCharacterAt(pl.slug)}
                  >
                    <title>{`${locale === 'en' ? 'Jump to' : 'Lompat ke'} ${pl.name}`}</title>
                    <circle cx={dx} cy={dy} r="5.2" fill="transparent" />
                    {isNear && <circle cx={dx} cy={dy} r="4.4" fill="none" stroke="#FFFFFF" strokeWidth="1.2" opacity="0.9" />}
                    <circle
                      cx={dx}
                      cy={dy}
                      r={pl.kind === 'hub' ? 2.5 : 1.8}
                      fill={isVisited ? '#1F8A61' : '#E5B84B'}
                      stroke="#1F1A17"
                      strokeWidth="0.45"
                    />
                  </g>
                );
              })}

              {/* Penanda Posisi & Arah Pandang Pemain */}
              <g transform={`translate(${px}, ${py}) rotate(${compass.deg})`} style={{ pointerEvents: 'none' }}>
                <polygon
                  points="0,-7.5 4.2,3.5 0,1.2 -4.2,3.5"
                  fill={
                    explorerHud.vehicle === 'pesawat'
                      ? '#E59A24'
                      : explorerHud.vehicle === 'perahu'
                        ? '#2DB2C9'
                        : '#C9342B'
                  }
                  stroke="#FFFFFF"
                  strokeWidth="0.9"
                />
              </g>
            </svg>

            {nearestPlace && (
              <button
                type="button"
                onClick={() => spawnCharacterAt(nearestPlace.slug)}
                title={locale === 'en' ? `Click to jump to ${nearestPlace.name}` : `Klik untuk lompat ke ${nearestPlace.name}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '4px',
                  width: '100%',
                  padding: '3px 5px',
                  borderRadius: '7px',
                  border: '1px solid var(--color-border-subtle)',
                  background: 'var(--color-surface-subtle)',
                  color: 'var(--color-text-primary)',
                  fontSize: '0.62rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {getShortPinLabel(nearestPlace.name)}
                </span>
                <span style={{ color: 'var(--color-accent-primary)', flexShrink: 0 }}>{distLabel}</span>
              </button>
            )}
          </div>
        );
      })()}

      {/* HUD Mode Penjelajah Karakter FPS/FPP & TPP Amfibi */}
      {characterMode && (
        <div
          role="region"
          aria-label={locale === 'en' ? 'Amphibious Character Explorer HUD' : 'Panel Jelajah Karakter Amfibi'}
          className={hasSidePanel ? 'explorer-hud explorer-hud--with-drawer' : 'explorer-hud'}
        >
          {pointerLocked && (
            <div className="explorer-nearby-float explorer-stat-pill" style={{ backdropFilter: 'blur(12px)' }}>
              {locale === 'en' ? 'FPS Mouse Look · Esc to release' : 'Bidik Mouse FPS · Esc lepas'}
            </div>
          )}

          {explorerHud.nearbySlug && (() => {
            const nearbyPl = places.find((p) => p.slug === explorerHud.nearbySlug);
            if (!nearbyPl) return null;
            return (
              <button
                type="button"
                onClick={() => {
                  if (document.pointerLockElement) document.exitPointerLock?.();
                  selectPlace(nearbyPl.slug);
                }}
                className="btn-topbar explorer-nearby-btn explorer-nearby-float"
                title={
                  explorerAircraftMode
                    ? 'Klik untuk membuka info budaya lokasi ini'
                    : 'Tekan E untuk membuka info budaya lokasi ini'
                }
              >
                <MapPin size={14} aria-hidden="true" />
                <span>{getShortPinLabel(nearbyPl.name)}</span>
                {!explorerAircraftMode && <kbd className="map-kbd desktop-only-kbd">E</kbd>}
              </button>
            );
          })()}

          {charSettingsOpen && (
            <div className="explorer-settings-popover card-surface" role="dialog" aria-label="Pengaturan Penjelajah">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <strong style={{ fontSize: '0.76rem' }}>
                  {locale === 'en' ? 'Explorer Controls' : 'Pengaturan Penjelajah'}
                </strong>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--color-accent-primary)' }}>
                  {visitedPlaceSlugs.length}/{places.length} {locale === 'en' ? 'Visited' : 'Situs'}
                </span>
              </div>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.72rem' }}>
                <span>
                  {locale === 'en' ? 'FPS Mouse Sensitivity' : 'Sensitivitas Mouse FPS'}: <strong>{fpsSensitivity.toFixed(1)}x</strong>
                </span>
                <input
                  type="range"
                  min={0.4}
                  max={2.2}
                  step={0.1}
                  value={fpsSensitivity}
                  onChange={(e) => setFpsSensitivity(parseFloat(e.target.value))}
                />
              </label>
              <div
                style={{
                  marginTop: '8px',
                  paddingTop: '7px',
                  borderTop: '1px solid var(--color-border-subtle)',
                  fontSize: '0.68rem',
                  lineHeight: 1.45,
                  color: 'var(--color-text-secondary)',
                }}
              >
                {locale === 'en'
                  ? 'WASD Move · G Walk/Moto · M Move Moto · Space Jump/Parachute · F Fly/Skydive · Q/E Climb/Dive · Shift Boost · V FPP/TPP · C Time · R Reset'
                  : 'WASD Jalan · G Jalan Kaki/Motor · M Panggil Motor · Spasi Loncat/Parasut · F Pesawat/Terjun · Q/E Naik/Turun · Shift Turbo · V FPP/TPP · C Waktu · R Reset'}
              </div>
            </div>
          )}

          <div className="explorer-hud-card card-surface">
            <div className="explorer-hud-row">
              <span
                className={`explorer-vehicle-badge ${
                  explorerHud.vehicle === 'pesawat' || explorerHud.vehicle === 'parasut'
                    ? 'explorer-vehicle-badge--plane'
                    : explorerHud.vehicle === 'perahu'
                      ? 'explorer-vehicle-badge--boat'
                      : 'explorer-vehicle-badge--bike'
                }`}
              >
                {explorerHud.vehicle === 'pesawat' ? (
                  <Plane size={13} aria-hidden="true" />
                ) : explorerHud.vehicle === 'parasut' ? (
                  <Umbrella size={13} aria-hidden="true" />
                ) : explorerHud.vehicle === 'perahu' ? (
                  <Ship size={13} aria-hidden="true" />
                ) : explorerHud.vehicle === 'pejalan' ? (
                  <Footprints size={13} aria-hidden="true" />
                ) : (
                  <Bike size={13} aria-hidden="true" />
                )}
                <span>
                  {explorerHud.vehicle === 'pesawat'
                    ? locale === 'en'
                      ? 'Plane'
                      : 'Pesawat'
                    : explorerHud.vehicle === 'parasut'
                      ? explorerHud.parachuteOpen
                        ? locale === 'en'
                          ? 'Parachute'
                          : 'Parasut'
                        : locale === 'en'
                          ? 'Freefall'
                          : 'Terjun Bebas'
                      : explorerHud.vehicle === 'perahu'
                        ? locale === 'en'
                          ? 'Solu Boat'
                          : 'Perahu'
                        : explorerHud.vehicle === 'pejalan'
                          ? locale === 'en'
                            ? 'On Foot'
                            : 'Jalan Kaki'
                          : explorerHud.isBridgeDeck
                            ? locale === 'en'
                              ? 'Bridge'
                              : 'Jembatan'
                            : locale === 'en'
                              ? 'Moto'
                              : 'Motor'}
                </span>
              </span>

              <span className="explorer-stat-pill">
                {explorerHud.speedKmh} km/j · {explorerHud.elevationMeters} mdpl
              </span>

              <span className="map-topbar-divider" aria-hidden="true" />

              {!explorerAircraftMode && explorerHud.vehicle !== 'parasut' && (
                <button
                  type="button"
                  aria-pressed={!explorerOnFoot}
                  onClick={toggleExplorerOnFoot}
                  aria-label={
                    explorerOnFoot
                      ? locale === 'en'
                        ? 'Ride motorcycle'
                        : 'Naik sepeda motor'
                      : locale === 'en'
                        ? 'Walk on foot'
                        : 'Turun jalan kaki'
                  }
                  className={`btn-topbar explorer-action-btn ${!explorerOnFoot ? 'btn-topbar--active' : ''}`}
                  title="Tekan G untuk Jalan Kaki / Naik Motor"
                >
                  {explorerOnFoot ? <Bike size={13} aria-hidden="true" /> : <Footprints size={13} aria-hidden="true" />}
                  <span>
                    {explorerOnFoot
                      ? locale === 'en'
                        ? 'Ride Moto'
                        : 'Naik Motor'
                      : locale === 'en'
                        ? 'Walk'
                        : 'Jalan Kaki'}
                  </span>
                </button>
              )}

              {!explorerAircraftMode && explorerHud.vehicle === 'pejalan' && (
                <button
                  type="button"
                  onClick={summonMotorToPlayer}
                  aria-label={locale === 'en' ? 'Move motorcycle here' : 'Pindahkan motor ke sini'}
                  className="btn-topbar explorer-action-btn"
                  title="Tekan M untuk memindahkan motor ke dekat Anda"
                >
                  <Move size={13} aria-hidden="true" />
                  <span>{locale === 'en' ? 'Move Moto' : 'Panggil Motor'}</span>
                </button>
              )}

              {explorerHud.vehicle === 'parasut' && !explorerHud.parachuteOpen && (
                <button
                  type="button"
                  onPointerDown={() => {
                    virtualDriveRef.current.jump = true;
                  }}
                  onPointerUp={() => {
                    virtualDriveRef.current.jump = false;
                  }}
                  onClick={() => {
                    virtualDriveRef.current.jump = true;
                    window.setTimeout(() => {
                      virtualDriveRef.current.jump = false;
                    }, 120);
                  }}
                  className="btn-topbar explorer-action-btn btn-topbar--active"
                  title="Tekan Spasi untuk membuka parasut"
                >
                  <Umbrella size={13} aria-hidden="true" />
                  <span>{locale === 'en' ? 'Open Chute' : 'Buka Parasut'}</span>
                </button>
              )}

              <button
                type="button"
                aria-pressed={explorerAircraftMode}
                onClick={toggleExplorerAircraftMode}
                aria-label={
                  explorerAircraftMode
                    ? locale === 'en'
                      ? 'Jump out and skydive'
                      : 'Terjun dari pesawat'
                    : locale === 'en'
                      ? 'Toggle airplane flight mode'
                      : 'Ganti ke mode Pesawat Terbang'
                }
                className={`btn-topbar explorer-action-btn ${explorerAircraftMode ? 'btn-topbar--active' : ''}`}
                title={
                  explorerAircraftMode
                    ? 'Tekan F untuk Terjun Payung dari Pesawat'
                    : 'Tekan F untuk Terbang dengan Pesawat Perintis'
                }
              >
                <Plane size={13} aria-hidden="true" />
                <span>
                  {explorerAircraftMode
                    ? locale === 'en'
                      ? 'Skydive'
                      : 'Terjun'
                    : locale === 'en'
                      ? 'Fly'
                      : 'Pesawat'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleCharacterView}
                aria-label={locale === 'en' ? 'Switch FPP or TPP camera view' : 'Ganti sudut pandang FPP atau TPP'}
                className="btn-topbar explorer-action-btn"
                title="Tekan V untuk ganti FPP / TPP"
              >
                <Eye size={13} aria-hidden="true" />
                <span>{characterView === 'fpp' ? 'FPP' : 'TPP'}</span>
              </button>

              <label style={{ display: 'inline-flex', alignItems: 'center', fontSize: '0.72rem' }}>
                <span className="visually-hidden">Pindah titik mulai karakter</span>
                <select
                  aria-label={locale === 'en' ? 'Jump character to location' : 'Pindahkan karakter ke lokasi'}
                  value={characterSpawnSlug ?? 'pematang-purba'}
                  onChange={(e) => spawnCharacterAt(e.target.value)}
                  className="explorer-spawn-select"
                >
                  <optgroup label="Puak Toba">
                    <option value="pangururan">Pangururan (Jembatan)</option>
                    <option value="danau-toba">Danau Toba (Air)</option>
                    <option value="tomok">Tomok</option>
                    <option value="ambarita">Ambarita</option>
                    <option value="pulau-samosir">Pulau Samosir</option>
                    <option value="pusuk-buhit">Pusuk Buhit</option>
                    <option value="bakara">Bakara</option>
                    <option value="balige">Balige</option>
                    <option value="laguboti">Laguboti</option>
                    <option value="muara">Muara</option>
                    <option value="tarutung">Tarutung</option>
                    <option value="barus">Barus (Pantai)</option>
                  </optgroup>
                  <optgroup label="Puak Karo">
                    <option value="berastagi">Berastagi (Karo)</option>
                    <option value="desa-lingga">Desa Lingga</option>
                    <option value="desa-dokan">Desa Dokan</option>
                  </optgroup>
                  <optgroup label="Puak Simalungun">
                    <option value="pematang-purba">Pematang Purba</option>
                    <option value="pematang-raya">Pematang Raya</option>
                    <option value="sidamanik">Sidamanik</option>
                  </optgroup>
                  <optgroup label="Puak Pakpak">
                    <option value="sidikalang">Sidikalang</option>
                    <option value="salak-pakpak">Salak (Pakpak)</option>
                  </optgroup>
                  <optgroup label="Angkola & Mandailing">
                    <option value="padangsidimpuan">Padangsidimpuan</option>
                    <option value="panyabungan">Panyabungan</option>
                    <option value="huta-godang">Huta Godang</option>
                  </optgroup>
                </select>
              </label>

              <span className="map-topbar-divider" aria-hidden="true" />

              <button
                type="button"
                aria-pressed={explorerAudio}
                aria-label={locale === 'en' ? 'Toggle vehicle & boat audio' : 'Nyalakan/Matikan suara motor & perahu'}
                title={locale === 'en' ? 'Vehicle & Water Audio' : 'Suara Motor & Air Perahu'}
                onClick={toggleExplorerAudio}
                className={`btn-topbar explorer-icon-btn ${explorerAudio ? 'btn-topbar--active' : ''}`}
              >
                {explorerAudio ? <Volume2 size={13} aria-hidden="true" /> : <VolumeX size={13} aria-hidden="true" />}
              </button>

              <button
                type="button"
                aria-label={locale === 'en' ? 'Cycle atmosphere time of day' : 'Ganti suasana waktu (Pagi/Siang/Senja/Malam)'}
                title={`Waktu [C]: ${getTimeLabel(timeOfDay, locale === 'en')}`}
                onClick={cycleTimeOfDay}
                className="btn-topbar explorer-icon-btn"
              >
                {timeOfDay === 'pagi' ? (
                  <Sunrise size={13} aria-hidden="true" />
                ) : timeOfDay === 'senja' ? (
                  <Sunset size={13} aria-hidden="true" />
                ) : timeOfDay === 'malam' ? (
                  <Moon size={13} aria-hidden="true" />
                ) : (
                  <Sun size={13} aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                aria-expanded={charSettingsOpen}
                aria-label={locale === 'en' ? 'Explorer settings' : 'Pengaturan penjelajah'}
                title="Sensitivitas FPS, Pintasan Tombol & Paspor"
                onClick={() => setCharSettingsOpen((v) => !v)}
                className={`btn-topbar explorer-icon-btn ${charSettingsOpen ? 'btn-topbar--active' : ''}`}
              >
                <SlidersHorizontal size={13} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setCharacterMode(false)}
                aria-label={locale === 'en' ? 'Exit Character Mode' : 'Keluar Mode Karakter'}
                className="btn-topbar explorer-exit-btn"
              >
                <LogOut size={13} aria-hidden="true" />
                <span>{locale === 'en' ? 'Exit' : 'Keluar'}</span>
              </button>
            </div>
          </div>

          {/* Joystick Analog Sentuh + Tombol Turbo (Bawah Kanan saat Mode Karakter) */}
          <div
            className={hasSidePanel ? 'explorer-touch-pad explorer-touch-pad--with-drawer' : 'explorer-touch-pad'}
            role="group"
            aria-label="Joystick analog penjelajah karakter"
          >
            <div
              className="explorer-joystick-base"
              role="application"
              aria-label="Tuas analog arah karakter"
              onPointerDown={(e) => {
                (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
                const rect = e.currentTarget.getBoundingClientRect();
                const dx = e.clientX - (rect.left + rect.width * 0.5);
                const dy = e.clientY - (rect.top + rect.height * 0.5);
                const maxR = rect.width * 0.36;
                const dist = Math.hypot(dx, dy) || 1;
                const clamp = Math.min(1, dist / maxR);
                const nx = (dx / dist) * clamp;
                const ny = (dy / dist) * clamp;
                setJoyKnob({ x: nx * maxR, y: ny * maxR });
                virtualDriveRef.current.forward = -ny;
                virtualDriveRef.current.steer = -nx;
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0 && e.pointerType === 'mouse') return;
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const dx = e.clientX - (rect.left + rect.width * 0.5);
                const dy = e.clientY - (rect.top + rect.height * 0.5);
                const maxR = rect.width * 0.36;
                const dist = Math.hypot(dx, dy) || 1;
                const clamp = Math.min(1, dist / maxR);
                const nx = (dx / dist) * clamp;
                const ny = (dy / dist) * clamp;
                setJoyKnob({ x: nx * maxR, y: ny * maxR });
                virtualDriveRef.current.forward = -ny;
                virtualDriveRef.current.steer = -nx;
              }}
              onPointerUp={(e) => {
                if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                  e.currentTarget.releasePointerCapture(e.pointerId);
                }
                setJoyKnob({ x: 0, y: 0 });
                virtualDriveRef.current.forward = 0;
                virtualDriveRef.current.steer = 0;
              }}
              onPointerCancel={() => {
                setJoyKnob({ x: 0, y: 0 });
                virtualDriveRef.current.forward = 0;
                virtualDriveRef.current.steer = 0;
              }}
            >
              <div
                className="explorer-joystick-knob"
                style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
              />
            </div>

            {explorerAircraftMode && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <button
                  type="button"
                  aria-label={locale === 'en' ? 'Climb higher' : 'Terbang lebih tinggi'}
                  title="Naik (Q)"
                  onPointerDown={() => {
                    virtualDriveRef.current.climb = 1;
                  }}
                  onPointerUp={() => {
                    virtualDriveRef.current.climb = 0;
                  }}
                  onPointerLeave={() => {
                    virtualDriveRef.current.climb = 0;
                  }}
                  onPointerCancel={() => {
                    virtualDriveRef.current.climb = 0;
                  }}
                  className="map-camera-btn explorer-turbo-btn"
                >
                  <ArrowUp size={14} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={locale === 'en' ? 'Descend lower' : 'Turun lebih rendah'}
                  title="Turun (E)"
                  onPointerDown={() => {
                    virtualDriveRef.current.climb = -1;
                  }}
                  onPointerUp={() => {
                    virtualDriveRef.current.climb = 0;
                  }}
                  onPointerLeave={() => {
                    virtualDriveRef.current.climb = 0;
                  }}
                  onPointerCancel={() => {
                    virtualDriveRef.current.climb = 0;
                  }}
                  className="map-camera-btn explorer-turbo-btn"
                >
                  <ArrowDown size={14} aria-hidden="true" />
                </button>
              </div>
            )}

            {!explorerAircraftMode &&
              (explorerHud.vehicle === 'motor' ||
                explorerHud.vehicle === 'pejalan' ||
                (explorerHud.vehicle === 'parasut' && !explorerHud.parachuteOpen)) && (
              <button
                type="button"
                aria-label={locale === 'en' ? 'Jump motorcycle' : 'Loncat motor'}
                title="Loncat (Spasi)"
                onPointerDown={() => {
                  virtualDriveRef.current.jump = true;
                }}
                onPointerUp={() => {
                  virtualDriveRef.current.jump = false;
                }}
                onPointerLeave={() => {
                  virtualDriveRef.current.jump = false;
                }}
                onPointerCancel={() => {
                  virtualDriveRef.current.jump = false;
                }}
                className="map-camera-btn explorer-turbo-btn"
              >
                <ArrowUp size={14} aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              aria-pressed={touchBoost}
              aria-label={locale === 'en' ? 'Toggle turbo boost' : 'Aktifkan/Matikan mode cepat Turbo'}
              title="Turbo (Shift)"
              onClick={() => {
                setTouchBoost((prev) => {
                  const next = !prev;
                  virtualDriveRef.current.boost = next;
                  return next;
                });
              }}
              className={`map-camera-btn explorer-turbo-btn ${touchBoost ? 'map-camera-btn--active' : ''}`}
            >
              <Zap size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* HUD Kontrol Kamera Ringkas Non-Drag (WCAG 2.2 SC 2.5.7) */}
      {!characterMode && (
      <div
        role="group"
        aria-label="Kontrol kamera diorama 3D non-drag"
        className={hasSidePanel ? 'map-camera-hud map-camera-hud--with-drawer' : 'map-camera-hud'}
      >
        {panPadOpen && (
          <div className="map-pan-popover" role="group" aria-label="Geser arah kamera">
            <div />
            <button
              type="button"
              aria-label="Geser kamera ke utara"
              onClick={() => moveCameraBy({ panZ: -4 })}
              className="map-camera-btn"
            >
              <ArrowUp size={16} aria-hidden="true" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Geser kamera ke barat"
              onClick={() => moveCameraBy({ panX: -4 })}
              className="map-camera-btn"
            >
              <ArrowLeft size={16} aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Tutup kontrol geser kamera"
              onClick={() => setPanPadOpen(false)}
              className="map-camera-btn"
              style={{ fontSize: '0.7rem', fontWeight: 700 }}
            >
              OK
            </button>
            <button
              type="button"
              aria-label="Geser kamera ke timur"
              onClick={() => moveCameraBy({ panX: 4 })}
              className="map-camera-btn"
            >
              <ArrowRight size={16} aria-hidden="true" />
            </button>
            <div />
            <button
              type="button"
              aria-label="Geser kamera ke selatan"
              onClick={() => moveCameraBy({ panZ: 4 })}
              className="map-camera-btn"
            >
              <ArrowDown size={16} aria-hidden="true" />
            </button>
            <div />
          </div>
        )}

        <div className="map-camera-dock">
          <button
            type="button"
            title="Perbesar"
            aria-label="Perbesar diorama"
            onClick={() => moveCameraBy({ zoomFactor: 0.78 })}
            className="map-camera-btn"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Perkecil"
            aria-label="Perkecil diorama"
            onClick={() => moveCameraBy({ zoomFactor: 1.25 })}
            className="map-camera-btn"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <span className="map-dock-divider" aria-hidden="true" />
          <button
            type="button"
            title="Reset kamera ke overview Toba"
            aria-label="Reset kamera ke overview Toba"
            onClick={() => {
              resetOverview();
              if (sceneRefs.current) {
                sceneRefs.current.flyToTarget = {
                  startPos: sceneRefs.current.camera.position.clone(),
                  startTarget: sceneRefs.current.controls.target.clone(),
                  camPos: OVERVIEW_CAM_POS.clone(),
                  target: OVERVIEW_TARGET.clone(),
                  progress: 0,
                };
              }
            }}
            className="map-camera-btn"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Putar 45 derajat"
            aria-label="Putar diorama 45 derajat"
            onClick={() => moveCameraBy({ rotateRad: Math.PI / 4 })}
            className="map-camera-btn"
          >
            <Compass size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Geser arah kamera"
            aria-label="Kontrol geser kamera"
            aria-expanded={panPadOpen}
            onClick={() => setPanPadOpen((v) => !v)}
            className={panPadOpen ? 'map-camera-btn map-camera-btn--active' : 'map-camera-btn'}
          >
            <Move size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            title={mode === '3d' ? 'Tampilan Atas 2D' : 'Tampilan 3D'}
            aria-label="Ubah sudut pandang atas 2D atau miring 3D"
            onClick={() => moveCameraBy({ tilt2d: mode === '3d' })}
            className="map-camera-btn map-camera-tilt-desktop"
          >
            <Layers size={15} aria-hidden="true" />
          </button>
        </div>
      </div>
      )}
    </div>
  );
}
