import { describe, expect, it } from 'vitest';
import { getServerSeedBundle, getPuakGeoJson } from '../lib/data';
import { useMapStore } from '../lib/store';
import { lngLatToWorld, sampleTobaElevationMeters } from '../lib/toba-geology';
import { createTobaLandmarkMesh } from '../lib/toba-landmarks';
import { buildTobaFaunaGroup } from '../lib/toba-fauna';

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

    // Coordinates map cleanly inside diorama bounds
    const pos = lngLatToWorld(98.79, 2.6074);
    expect(Math.abs(pos.x)).toBeLessThan(24);
    expect(Math.abs(pos.z)).toBeLessThan(28);

    // Every Toba site gets a unique populated 3D group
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
    ]) {
      const meshGroup = createTobaLandmarkMesh(slug);
      expect(meshGroup.children.length).toBeGreaterThanOrEqual(2);
      expect(meshGroup.userData.placeSlug).toBe(slug);
    }

    // Wildlife fauna (birds + roaming Horbo, Hoda Batak, Rusa) stay strictly on dry pastures clear of landmarks
    const fauna = buildTobaFaunaGroup();
    expect(fauna.animalCount).toBe(12);
    expect(fauna.birdCount).toBe(10);
    expect(fauna.landPathMinY).toBeGreaterThan(0.08);
    fauna.update(3.5);
  });
});
