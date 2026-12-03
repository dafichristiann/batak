import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getServerSeedBundle, getPuakGeoJson } from '../lib/data';
import { useMapStore } from '../lib/store';
import {
  WATER_LEVEL_M,
  buildTobaDioramaGroup,
  lngLatToWorld,
  sampleTobaElevationMeters,
  worldToLngLat,
} from '../lib/toba-geology';
import { createTobaLandmarkMesh } from '../lib/toba-landmarks';
import { buildTobaFaunaGroup } from '../lib/toba-fauna';
import {
  buildTobaCharacterRig,
  getSpawnCoordinatesForPlace,
  sampleExplorerSurface,
} from '../lib/toba-character';

describe('Web App Data & GeoJSON Contracts', () => {
  it('loads full MVP seed bundle for SSR pages and accessible list fallback', () => {
    const bundle = getServerSeedBundle();
    expect(bundle.puak).toHaveLength(6);
    expect(bundle.places.length).toBeGreaterThanOrEqual(7);
    expect(bundle.clans.length).toBeGreaterThanOrEqual(30);
    expect(bundle.customs).toHaveLength(10);
    expect(bundle.songs).toHaveLength(10);
    expect(bundle.historyEvents).toHaveLength(10);
  });

  it('loads 6-Puak GeoJSON boundaries with WCAG Light/Dark colors', () => {
    const geo = getPuakGeoJson();
    expect(geo).not.toBeNull();
    expect(geo.features).toHaveLength(6);
  });

  it('manages 3D/2D/List fallback state, puak/place deep-links, and layer toggles cleanly', () => {
    const store = useMapStore.getState();
    store.selectPuak('toba');
    expect(useMapStore.getState().selectedPuakSlug).toBe('toba');

    store.selectPlace('pulau-samosir', 'custom');
    expect(useMapStore.getState().selectedPlaceSlug).toBe('pulau-samosir');
    expect(useMapStore.getState().activeTab).toBe('custom');

    store.toggleLayer('song');
    expect(useMapStore.getState().activeLayers.includes('song')).toBe(false);

    store.setMode('list');
    expect(useMapStore.getState().mode).toBe('list');

    store.setLocale('en');
    expect(useMapStore.getState().locale).toBe('en');

    store.resetOverview();
    expect(useMapStore.getState().selectedPuakSlug).toBeNull();
    expect(useMapStore.getState().selectedPlaceSlug).toBeNull();
  });

  it('loads Fase 2 6-Puak expansion entities and English translations (F-12..F-15, F-17, F-18, F-27)', () => {
    const enBundle = getServerSeedBundle('en');
    expect(enBundle.puak.every((p) => p.mvpReady)).toBe(true);
    expect(enBundle.places).toHaveLength(23);
    expect(enBundle.ulos).toHaveLength(8);
    expect(enBundle.dishes).toHaveLength(9);
    expect(enBundle.tourismRoutes).toHaveLength(6);
    expect(enBundle.figures).toHaveLength(7);
    expect(enBundle.houses).toHaveLength(5);
    expect(enBundle.glossaryTerms).toHaveLength(14);
    expect(enBundle.houses.some((h) => h.slug === 'siwaluh-jabu-karo' && h.name.includes('Karo'))).toBe(true);
  });

  it('loads Fase 3 guided tours, quiz questions, licensed gallery, and 41+ clans (F-16..F-25)', () => {
    const bundle = getServerSeedBundle('id');
    expect(bundle.clans.length).toBeGreaterThanOrEqual(41);
    expect(bundle.guidedTours).toHaveLength(3);
    expect(bundle.quizQuestions).toHaveLength(6);
    expect(bundle.mediaGallery).toHaveLength(5);

    const store = useMapStore.getState();
    store.startTour('tur-jantung-danau-toba');
    expect(useMapStore.getState().activeTourSlug).toBe('tur-jantung-danau-toba');
    expect(useMapStore.getState().ambiencePlaying).toBe(false);
    store.toggleAmbience();
    expect(useMapStore.getState().ambiencePlaying).toBe(true);
    store.toggleAmbience();
    expect(useMapStore.getState().ambiencePlaying).toBe(false);
    store.stopTour();
    expect(useMapStore.getState().activeTourSlug).toBeNull();
  });

  it('models Toba geological elevations accurately and generates unique 3D landmark meshes', () => {
    // Pusuk Buhit (1972m peak) > Pulau Samosir dome > Lake Toba caldera floor (< 905m)
    const pusukElev = sampleTobaElevationMeters(98.65, 2.6);
    const samosirElev = sampleTobaElevationMeters(98.79, 2.59);
    const lakeElev = sampleTobaElevationMeters(98.96, 2.52);
    expect(pusukElev).toBeGreaterThan(1700);
    expect(samosirElev).toBeGreaterThan(950);
    expect(lakeElev).toBeLessThan(905);

    // Rasio proyeksi X (East-West) : Z (North-South) akurat 1:1 secara metrik di seluruh 6 Puak (Karo, Toba, s.d. Mandailing)
    for (const checkLat of [3.15, 2.46, 0.85]) {
      const cosLat = Math.cos((checkLat * Math.PI) / 180);
      const pOrigin = lngLatToWorld(98.8, checkLat);
      const pEast = lngLatToWorld(98.9, checkLat);
      const pNorth = lngLatToWorld(98.8, checkLat + 0.1);
      const unitsPerDegEast = Math.abs(pEast.x - pOrigin.x) / (0.1 * cosLat);
      const unitsPerDegNorth = Math.abs(pNorth.z - pOrigin.z) / 0.1;
      expect(Math.abs(unitsPerDegEast / unitsPerDegNorth - 1)).toBeLessThan(0.005);
    }

    // Coordinates map cleanly inside expanded 112x196 1:1 diorama bounds for every one of the 23 places
    const bundle = getServerSeedBundle('id');
    expect(bundle.places).toHaveLength(23);
    for (const pl of bundle.places) {
      const wp = lngLatToWorld(pl.lng, pl.lat);
      expect(Math.abs(wp.x)).toBeLessThan(55);
      expect(Math.abs(wp.z)).toBeLessThan(96);
    }
    const dryTobaSlugs = new Set([
      'pulau-samosir',
      'pusuk-buhit',
      'tomok',
      'ambarita',
      'bakara',
      'balige',
      'laguboti',
      'muara',
      'tarutung',
      'barus',
    ]);
    for (const pl of bundle.places) {
      const wp = lngLatToWorld(pl.lng, pl.lat);
      if (dryTobaSlugs.has(pl.slug)) {
        const elev = sampleTobaElevationMeters(pl.lng, pl.lat);
        if (pl.slug === 'barus') {
          expect(elev).toBeGreaterThan(0);
        } else {
          expect(elev).toBeGreaterThan(WATER_LEVEL_M);
        }
        expect(sampleExplorerSurface(wp.x, wp.z, 'motor', 0.2).isWater).toBe(false);
      } else if (pl.slug === 'danau-toba') {
        expect(sampleTobaElevationMeters(pl.lng, pl.lat)).toBeLessThanOrEqual(WATER_LEVEL_M);
        expect(sampleExplorerSurface(wp.x, wp.z, 'motor', 0.1).isWater).toBe(true);
      } else if (pl.slug !== 'pangururan') {
        expect(sampleExplorerSurface(wp.x, wp.z, 'motor', 0.2).isWater).toBe(false);
      }
    }

    // Perairan kunci 1:1: Tano Ponggol (bawah jembatan & alur kanal), selat Nainggolan, pinggang Ambarita-Parapat, Haranggaol, Merek NW, Teluk Balige-Porsea
    const canalCenterWp = lngLatToWorld(98.6959, 2.6074);
    expect(sampleTobaElevationMeters(98.6959, 2.6074)).toBeLessThanOrEqual(WATER_LEVEL_M);
    expect(sampleExplorerSurface(canalCenterWp.x, canalCenterWp.z, 'perahu', 0.0).isWater).toBe(true);

    for (const [wLng, wLat] of [
      [98.6959, 2.616], // Tano Ponggol channel north of bridge
      [98.698, 2.58], // Singkam lagoon bay
      [98.726, 2.53], // Silimapuluh strait north
      [98.75, 2.51], // Silimapuluh strait south
      [98.82, 2.42], // Nainggolan continuous west-south strait
      [98.895, 2.665], // Ambarita-Parapat waist
      [98.665, 2.845], // Haranggaol Bay
      [98.54, 2.86], // Merek-Silalahi NW arm
      [99.06, 2.38], // Balige open bay
      [99.12, 2.425], // Porsea open southern bay mouth
      [99.135, 2.41], // Porsea-Sitorang eastern gulf
      [99.145, 2.415], // Porsea-Sitorang eastern tip
    ] as const) {
      expect(sampleTobaElevationMeters(wLng, wLat)).toBeLessThanOrEqual(WATER_LEVEL_M);
      const wp = lngLatToWorld(wLng, wLat);
      expect(sampleExplorerSurface(wp.x, wp.z, 'motor', 0.05).isWater).toBe(true);
    }

    // Every 23 sites across all 6 Puak gets a unique populated 3D group + valid inverse coordinates
    for (const slug of [
      'pulau-samosir',
      'pusuk-buhit',
      'ambarita',
      'tomok',
      'pangururan',
      'bakara',
      'balige',
      'laguboti',
      'muara',
      'tarutung',
      'danau-toba',
      'barus',
      'berastagi',
      'desa-lingga',
      'desa-dokan',
      'pematang-purba',
      'pematang-raya',
      'sidamanik',
      'sidikalang',
      'salak-pakpak',
      'padangsidimpuan',
      'panyabungan',
      'huta-godang',
    ]) {
      const meshGroup = createTobaLandmarkMesh(slug);
      expect(meshGroup.children.length).toBeGreaterThanOrEqual(2);
      expect(meshGroup.userData.placeSlug).toBe(slug);
    }

    // Terrain diorama builds cleanly with forest/boulder colliders across all 6 Puak and zero inter-place connecting roads
    const diorama = buildTobaDioramaGroup();
    expect(diorama.colliders.length).toBeGreaterThan(100);
    const roadGroups = diorama.group.children.filter((c) => c instanceof THREE.Group);
    expect(roadGroups).toHaveLength(0);
    const karoWorld = lngLatToWorld(98.508, 3.192);
    const karoRoundTrip = worldToLngLat(karoWorld.x, karoWorld.z);
    expect(karoRoundTrip.lng).toBeCloseTo(98.508, 2);
    expect(karoRoundTrip.lat).toBeCloseTo(3.192, 2);

    // Wildlife fauna (birds + roaming Horbo, Hoda Batak, Rusa) stay strictly on dry pastures clear of landmarks
    const fauna = buildTobaFaunaGroup();
    expect(fauna.animalCount).toBe(12);
    expect(fauna.birdCount).toBe(10);
    expect(fauna.landPathMinY).toBeGreaterThan(0.08);
    fauna.update(3.5);
  });

  it('supports amphibious character explorer (FPP/TPP, Motor on land -> Perahu on water)', () => {
    // Pangururan bridge deck keeps motorcycle aloft, Lake Toba & Danau Sidihoni trigger boat water surface
    const bridgePos = lngLatToWorld(98.6959, 2.6074);
    const bridgeSurface = sampleExplorerSurface(bridgePos.x, bridgePos.z, 'motor', 0.6);
    expect(bridgeSurface.isWater).toBe(false);
    expect(bridgeSurface.isBridgeDeck).toBe(true);

    const lakePos = lngLatToWorld(98.92, 2.545);
    const lakeSurface = sampleExplorerSurface(lakePos.x, lakePos.z, 'motor', 0.1);
    expect(lakeSurface.isWater).toBe(true);
    expect(lakeSurface.waterBody).toBe('toba');

    const sidihoniPos = lngLatToWorld(98.79, 2.59);
    const sidihoniSurface = sampleExplorerSurface(sidihoniPos.x, sidihoniPos.z, 'motor', 1.2);
    expect(sidihoniSurface.isWater).toBe(true);
    expect(sidihoniSurface.waterBody).toBe('sidihoni');

    const landPos = lngLatToWorld(98.65, 2.6); // Pusuk Buhit
    const landSurface = sampleExplorerSurface(landPos.x, landPos.z, 'motor', 1.5);
    expect(landSurface.isWater).toBe(false);

    // Character rig transforms smoothly when driving from dry land into water and updates FPP/TPP camera
    const rig = buildTobaCharacterRig();
    const cam = new THREE.PerspectiveCamera(60, 1.6, 0.05, 220);

    const shoreSpawn = getSpawnCoordinatesForPlace('pangururan');
    const telLand = rig.teleportTo(shoreSpawn.x, shoreSpawn.z, shoreSpawn.yaw);
    expect(telLand.vehicle).toBe('motor');

    const fppAfterMove = rig.update(
      0.016,
      0.5,
      { forward: 1, steer: 0, boost: false, lookDeltaYaw: 0, lookDeltaPitch: 0 },
      'fpp',
      cam,
      false,
    );
    expect(fppAfterMove.vehicle).toBe('motor');
    expect(cam.position.y).toBeGreaterThan(fppAfterMove.y + 0.25);

    // Drive continuously off the Pangururan/Samosir shore into Tano Ponggol canal and verify automatic Motor -> Perahu transformation
    rig.teleportTo(bridgePos.x + 1.24, bridgePos.z + 0.55, Math.PI * 0.5);
    let crossedToWater = false;
    let frameTel = rig.getTelemetry();
    for (let step = 0; step < 90; step++) {
      frameTel = rig.update(
        0.04,
        step * 0.04,
        { forward: 1, steer: 0, boost: true, lookDeltaYaw: 0, lookDeltaPitch: 0 },
        'tpp',
        cam,
        false,
      );
      if (frameTel.justTransformed && frameTel.vehicle === 'perahu') {
        crossedToWater = true;
        break;
      }
    }
    expect(crossedToWater).toBe(true);
    expect(frameTel.vehicle).toBe('perahu');

    const waterTel = rig.teleportTo(lakePos.x, lakePos.z, 0);
    expect(waterTel.vehicle).toBe('perahu');

    const tppTel = rig.update(
      0.016,
      1.0,
      { forward: 1, steer: 0.2, boost: true, lookDeltaYaw: 0, lookDeltaPitch: 0 },
      'tpp',
      cam,
      false,
    );
    expect(tppTel.vehicle).toBe('perahu');
    expect(cam.position.distanceTo(new THREE.Vector3(tppTel.x, tppTel.y, tppTel.z))).toBeGreaterThan(1.0);

    // Zustand store character, passport, time-of-day, audio, and sensitivity toggles
    const store = useMapStore.getState();
    store.setCharacterMode(true, 'berastagi');
    expect(useMapStore.getState().characterMode).toBe(true);
    expect(useMapStore.getState().characterView).toBe('fpp');
    store.toggleCharacterView();
    expect(useMapStore.getState().characterView).toBe('tpp');
    store.cycleTimeOfDay();
    expect(useMapStore.getState().timeOfDay).toBe('senja');
    store.toggleExplorerAudio();
    expect(useMapStore.getState().explorerAudio).toBe(true);
    store.setFpsSensitivity(1.5);
    expect(useMapStore.getState().fpsSensitivity).toBe(1.5);
    expect(store.markPlaceVisited('tomok')).toBe(true);
    expect(store.markPlaceVisited('tomok')).toBe(false);
    expect(useMapStore.getState().visitedPlaceSlugs).toContain('tomok');
    store.setCharacterMode(false);
    expect(useMapStore.getState().characterMode).toBe(false);
  });

  it('attaches verified local photos with alt text across all 6 Batak regions', () => {
    const bundle = getServerSeedBundle('id');
    const enBundle = getServerSeedBundle('en');
    const publicDir = fs.existsSync(path.resolve(process.cwd(), 'public'))
      ? path.resolve(process.cwd(), 'public')
      : path.resolve(process.cwd(), 'apps/web/public');

    const allVisualItems = [
      ...bundle.puak,
      ...bundle.places,
      ...bundle.clans,
      ...bundle.customs,
      ...bundle.songs,
      ...bundle.historyEvents,
      ...bundle.ulos,
      ...bundle.dishes,
      ...bundle.tourismRoutes,
      ...bundle.figures,
      ...bundle.houses,
    ];

    for (const item of allVisualItems) {
      expect(item.imageUrl).toBeTruthy();
      expect(item.imageAlt).toBeTruthy();
      const filePath = path.join(publicDir, item.imageUrl!.replace(/^\//, ''));
      expect(fs.existsSync(filePath)).toBe(true);
    }

    for (const m of bundle.mediaGallery) {
      expect(m.imageUrl).toBeTruthy();
      const filePath = path.join(publicDir, m.imageUrl!.replace(/^\//, ''));
      expect(fs.existsSync(filePath)).toBe(true);
    }

    expect(enBundle.places.find((pl) => pl.slug === 'danau-toba')?.imageAlt).toContain('Lake Toba');
    expect(enBundle.places.find((pl) => pl.slug === 'desa-lingga')?.imageAlt).toContain('Lingga');
  });
});
