'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Compass,
  Layers,
  Minus,
  Move,
  Plus,
  RotateCcw,
} from 'lucide-react';
import type { GuidedTourDTO, PlaceDTO, PuakDTO } from '@/lib/data';
import { useMapStore } from '@/lib/store';
import { CategoryIcon } from './CategoryIcon';
import {
  WATER_LEVEL_M,
  buildTobaDioramaGroup,
  lngLatToWorld,
  sampleTobaElevationMeters,
  worldToHeightY,
} from '@/lib/toba-geology';
import { createTobaLandmarkMesh } from '@/lib/toba-landmarks';
import { buildTobaFaunaGroup } from '@/lib/toba-fauna';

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

const OVERVIEW_CAM_POS = new THREE.Vector3(14, 38, 44);
const OVERVIEW_TARGET = new THREE.Vector3(0, 0.2, -9.5);
const OVERVIEW_2D_POS = new THREE.Vector3(0, 48, 0.5);

// Sudut pandang kamera hero per lokasi Toba agar muka arsitektur & perairan tampil jelas pada klik pertama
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
};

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
  const setMode = useMapStore((s) => s.setMode);
  const selectedPuakSlug = useMapStore((s) => s.selectedPuakSlug);
  const selectedPlaceSlug = useMapStore((s) => s.selectedPlaceSlug);
  const activeLayers = useMapStore((s) => s.activeLayers);
  const activeTourSlug = useMapStore((s) => s.activeTourSlug);
  const tourStopIndex = useMapStore((s) => s.tourStopIndex);
  const selectPlace = useMapStore((s) => s.selectPlace);
  const resetOverview = useMapStore((s) => s.resetOverview);
  const announce = useMapStore((s) => s.announce);

  const [mapReady, setMapReady] = useState(false);
  const [lowFpsAlert, setLowFpsAlert] = useState(false);
  const [projectedPins, setProjectedPins] = useState<ProjectedPin[]>([]);
  const [rovingIndex, setRovingIndex] = useState(0);
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const [panPadOpen, setPanPadOpen] = useState(false);

  // Fokus eksklusif pada wilayah geologi Toba (12 titik Danau Toba, Samosir, Pusuk Buhit, Bakara, Balige, Silindung, dll.)
  const tobaPlaces = useMemo(
    () =>
      places.filter((p) => {
        if (!p.puakSlugs.includes('toba')) return false;
        if (p.contentTypes.length === 0) return true;
        return p.contentTypes.some((t) => activeLayers.includes(t));
      }),
    [places, activeLayers],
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

  const sceneRefs = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    landmarks: Map<string, { group: THREE.Group; anchor: THREE.Vector3 }>;
    tourGroup: THREE.Group;
    flyToTarget: { camPos: THREE.Vector3; target: THREE.Vector3; progress: number; startPos: THREE.Vector3; startTarget: THREE.Vector3 } | null;
  } | null>(null);
  const prevModeRef = useRef(mode);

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
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 220);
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
    sunLight.position.set(28, 42, 22);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.radius = 2.4;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 120;
    const d = 34;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#A6D1DC', 0.45);
    rimLight.position.set(-26, 18, -28);
    scene.add(rimLight);

    const isDarkTheme = () => document.documentElement.getAttribute('data-theme') === 'dark';
    const applyAtmosphere = () => {
      const dark = isDarkTheme();
      const skyHex = dark ? '#141923' : '#EFE6D5';
      scene.background = new THREE.Color(skyHex);
      scene.fog = new THREE.FogExp2(skyHex, dark ? 0.0072 : 0.0064);
      hemiLight.color.set(dark ? '#8BA3C7' : '#FFF8EC');
      hemiLight.groundColor.set(dark ? '#28221D' : '#6B5344');
      hemiLight.intensity = dark ? 0.85 : 1.18;
      sunLight.color.set(dark ? '#FFD8A6' : '#FFF3DC');
      sunLight.intensity = dark ? 1.28 : 1.85;
      rimLight.color.set(dark ? '#5584A3' : '#A6D1DC');
      rimLight.intensity = dark ? 0.6 : 0.45;
      renderer.toneMappingExposure = dark ? 0.96 : 1.04;
    };
    applyAtmosphere();

    const themeObs = new MutationObserver(applyAtmosphere);
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    // Geologi Tanah Toba + Air Danau Toba
    const { group: dioramaGroup, waterMesh } = buildTobaDioramaGroup();
    scene.add(dioramaGroup);

    // Satwa Khas Toba: Burung Elang/Kuntul terbang & Horbo/Hoda/Rusa berkeliaran
    const faunaRig = buildTobaFaunaGroup();
    scene.add(faunaRig.group);

    const tourGroup = new THREE.Group();
    tourGroup.name = 'tour-route-group';
    scene.add(tourGroup);

    // Bangunan & Landmark 3D Unik tiap lokasi Toba
    const landmarks = new Map<string, { group: THREE.Group; anchor: THREE.Vector3 }>();
    const clickableMeshes: THREE.Object3D[] = [];

    for (const pl of places.filter((p) => p.puakSlugs.includes('toba'))) {
      const { x, z } = lngLatToWorld(pl.lng, pl.lat);
      const sampledElev = sampleTobaElevationMeters(pl.lng, pl.lat);
      const groundY =
        pl.slug === 'danau-toba' || pl.slug === 'pangururan'
          ? 0.0
          : worldToHeightY(sampledElev);

      const meshGroup = createTobaLandmarkMesh(pl.slug);
      meshGroup.position.set(x, groundY, z);
      scene.add(meshGroup);
      landmarks.set(pl.slug, { group: meshGroup, anchor: new THREE.Vector3(x, groundY, z) });

      meshGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.userData.placeSlug = pl.slug;
          clickableMeshes.push(child);
        }
      });
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(OVERVIEW_TARGET);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.minDistance = 8;
    controls.maxDistance = 68;
    controls.maxPolarAngle = modeRef.current === '2d' ? 0.05 : Math.PI * 0.42;
    controls.minPolarAngle = modeRef.current === '2d' ? 0.01 : 0.14;
    controls.update();

    sceneRefs.current = { camera, controls, landmarks, tourGroup, flyToTarget: null };

    // Raycaster klik & hover langsung pada model 3D di atas peta
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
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
      const slug = hitPlaceAt(e.clientX, e.clientY);
      renderer.domElement.style.cursor = slug ? 'pointer' : 'grab';
      if (slug !== hoveredSlugRef.current) {
        setHoveredSlug(slug);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Abaikan jika drag orbit
      const slug = hitPlaceAt(e.clientX, e.clientY);
      if (slug) {
        selectPlace(slug);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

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
        const shortName = getShortPinLabel(pin.place.name);
        const fullHW = Math.max(36, (shortName.length * 6.4 + 34) / 2) + 5;
        const fullHH = 16;
        const preferCompact = !isSel && camDist > 42 && pin.place.kind === 'village';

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

      // Animasi riak air & elemen hidup pada seluruh miniatur Toba
      waterMesh.position.y = reducedMotion ? 0 : Math.sin(t * 1.05) * 0.018;
      const waterMat = waterMesh.material as THREE.MeshPhysicalMaterial;
      if (!reducedMotion && waterMat.normalMap) {
        waterMat.normalMap.offset.set((t * 0.014) % 1, (t * 0.01) % 1);
      }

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

      // Animasi lembut titik henti Tur Terpandu aktif
      tourGroup.traverse((child) => {
        if (child.name === 'tour-stop-active') {
          const pulse = reducedMotion ? 1 : 1 + 0.14 * Math.sin(t * 3.2);
          child.scale.set(pulse, pulse, 1);
        }
      });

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
      renderer.render(scene, camera);

      if (now - lastPinUpdate > 32) {
        projectPinsNow();
        lastPinUpdate = now;
      }

      if (controlsChanging && !fly) {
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
      themeObs.disconnect();
      resizeObs?.disconnect();
      window.removeEventListener('resize', onResize);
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
      sceneRefs.current = null;
      setMapReady(false);
    };
  }, [places, selectPlace, announce, setMode]);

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

    // Tambahkan titik kurva per segmen mengikuti kontur elevasi Toba
    if (tobaStops.length >= 2) {
      const routeSamples: THREE.Vector3[] = [];
      const subSteps = 16;
      for (let i = 0; i < tobaStops.length - 1; i++) {
        const a = tobaStops[i].place;
        const b = tobaStops[i + 1].place;
        for (let k = 0; k < (i === tobaStops.length - 2 ? subSteps + 1 : subSteps); k++) {
          const frac = k / subSteps;
          const lng = a.lng + (b.lng - a.lng) * frac;
          const lat = a.lat + (b.lat - a.lat) * frac;
          const { x, z } = lngLatToWorld(lng, lat);
          const elev = Math.max(WATER_LEVEL_M + 8, sampleTobaElevationMeters(lng, lat));
          const arcLift = Math.sin(frac * Math.PI) * 0.24;
          routeSamples.push(new THREE.Vector3(x, worldToHeightY(elev) + 0.34 + arcLift, z));
        }
      }
      const curve = new THREE.CatmullRomCurve3(routeSamples);
      const tubeGeo = new THREE.TubeGeometry(curve, Math.max(48, routeSamples.length * 2), 0.085, 8, false);
      const tubeMat = new THREE.MeshStandardMaterial({
        color: '#E5B84B',
        emissive: '#B57B1C',
        emissiveIntensity: 0.55,
        roughness: 0.35,
      });
      sr.tourGroup.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    for (const stop of tobaStops) {
      const isActiveStop = stop.originalIdx === tourStopIndex;
      const ringGeo = new THREE.RingGeometry(isActiveStop ? 0.85 : 0.62, isActiveStop ? 1.12 : 0.78, 32);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: isActiveStop ? '#9E2A22' : '#E5B84B',
        transparent: true,
        opacity: isActiveStop ? 0.92 : 0.68,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(stop.anchor.x, stop.anchor.y + 0.16, stop.anchor.z);
      if (isActiveStop) {
        ring.name = 'tour-stop-active';
      }
      sr.tourGroup.add(ring);
    }
  }, [activeTourSlug, tourStopIndex, mapReady, guidedTours, places]);

  // Smooth flyTo saat tempat dipilih atau mode 2D <-> 3D berubah (tanpa rebuild WebGL)
  useEffect(() => {
    const sr = sceneRefs.current;
    if (!sr || !mapReady) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const is2d = mode === '2d';
    const modeChanged = prevModeRef.current !== mode;
    prevModeRef.current = mode;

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
          ? new THREE.Vector3(0, 20, 0.35)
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
    } else if (modeChanged) {
      scheduleFlyTo(is2d ? OVERVIEW_2D_POS.clone() : OVERVIEW_CAM_POS.clone(), OVERVIEW_TARGET.clone());
    }
  }, [selectedPlaceSlug, mapReady, mode]);

  const moveCameraBy = (opts: { zoomFactor?: number; panX?: number; panZ?: number; rotateRad?: number; tilt2d?: boolean }) => {
    const sr = sceneRefs.current;
    if (!sr) return;
    const offset = sr.camera.position.clone().sub(sr.controls.target);

    if (opts.zoomFactor) {
      offset.multiplyScalar(opts.zoomFactor);
      const len = offset.length();
      if (len >= 8 && len <= 68) {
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

      {/* HUD Kontrol Kamera Ringkas Non-Drag (WCAG 2.2 SC 2.5.7) */}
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
            <Plus size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Perkecil"
            aria-label="Perkecil diorama"
            onClick={() => moveCameraBy({ zoomFactor: 1.25 })}
            className="map-camera-btn"
          >
            <Minus size={17} aria-hidden="true" />
          </button>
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
            <RotateCcw size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Putar 45 derajat"
            aria-label="Putar diorama 45 derajat"
            onClick={() => moveCameraBy({ rotateRad: Math.PI / 4 })}
            className="map-camera-btn"
          >
            <Compass size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Geser arah kamera"
            aria-label="Kontrol geser kamera"
            aria-expanded={panPadOpen}
            onClick={() => setPanPadOpen((v) => !v)}
            className={panPadOpen ? 'map-camera-btn map-camera-btn--active' : 'map-camera-btn'}
          >
            <Move size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            title={mode === '3d' ? 'Tampilan Atas 2D' : 'Tampilan 3D'}
            aria-label="Ubah sudut pandang atas 2D atau miring 3D"
            onClick={() => moveCameraBy({ tilt2d: mode === '3d' })}
            className="map-camera-btn map-camera-tilt-desktop"
          >
            <Layers size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
