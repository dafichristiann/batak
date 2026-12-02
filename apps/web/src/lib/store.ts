'use client';

import { create } from 'zustand';
import { ALL_HOTSPOT_TYPES, type ContentEntityType, type SupportedLocale } from '@tanah-batak/shared';

export type ViewMode = '3d' | '2d' | 'list';
export type SheetSnap = 'peek' | 'half' | 'expanded';

export interface CameraPose {
  lng: number;
  lat: number;
  zoom: number;
  pitch: number;
  bearing: number;
}

export const OVERVIEW_CAMERA: CameraPose = {
  lng: 98.85,
  lat: 2.35,
  zoom: 7.4,
  pitch: 48,
  bearing: -10,
};

interface MapExplorerState {
  mode: ViewMode;
  locale: SupportedLocale;
  selectedPuakSlug: string | null;
  selectedPlaceSlug: string | null;
  activeTab: ContentEntityType;
  activeLayers: ContentEntityType[];
  sheetSnap: SheetSnap;
  searchOpen: boolean;
  helpOpen: boolean;
  correctionTarget: { placeId?: string; contentId?: string; label: string } | null;
  liveAnnouncement: string;
  cameraPose: CameraPose;
  activeTourSlug: string | null;
  tourStopIndex: number;
  ambiencePlaying: boolean;
  setMode: (mode: ViewMode) => void;
  setLocale: (locale: SupportedLocale) => void;
  selectPuak: (slug: string | null) => void;
  selectPlace: (slug: string | null, tab?: ContentEntityType) => void;
  setActiveTab: (tab: ContentEntityType) => void;
  toggleLayer: (layer: ContentEntityType) => void;
  resetLayers: () => void;
  setSheetSnap: (snap: SheetSnap) => void;
  setSearchOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
  setCorrectionTarget: (target: { placeId?: string; contentId?: string; label: string } | null) => void;
  announce: (msg: string) => void;
  setCameraPose: (pose: CameraPose) => void;
  startTour: (slug: string) => void;
  setTourStopIndex: (idx: number) => void;
  stopTour: () => void;
  toggleAmbience: () => void;
  resetOverview: () => void;
}

const DEFAULT_LAYERS: ContentEntityType[] = [...ALL_HOTSPOT_TYPES];

export const useMapStore = create<MapExplorerState>((set) => ({
  mode: '3d',
  locale: 'id',
  selectedPuakSlug: null,
  selectedPlaceSlug: null,
  activeTab: 'clan',
  activeLayers: DEFAULT_LAYERS,
  sheetSnap: 'half',
  searchOpen: false,
  helpOpen: false,
  correctionTarget: null,
  liveAnnouncement: '',
  cameraPose: OVERVIEW_CAMERA,
  activeTourSlug: null,
  tourStopIndex: 0,
  ambiencePlaying: false,

  setMode: (mode) =>
    set({
      mode,
      liveAnnouncement:
        mode === 'list'
          ? 'Mode Daftar Aksesibel aktif.'
          : mode === '2d'
            ? 'Mode Peta 2D Ringan aktif.'
            : 'Mode Peta 3D aktif.',
    }),

  setLocale: (locale) =>
    set({
      locale,
      liveAnnouncement: locale === 'en' ? 'Language switched to English.' : 'Bahasa diubah ke Bahasa Indonesia.',
    }),

  selectPuak: (slug) =>
    set({
      selectedPuakSlug: slug,
      selectedPlaceSlug: null,
      liveAnnouncement: slug ? `Memasuki wilayah puak ${slug}.` : 'Kembali ke gambaran umum Sumatera Utara.',
    }),

  selectPlace: (slug, tab) =>
    set((s) => ({
      selectedPlaceSlug: slug,
      activeTab: tab ?? s.activeTab,
      sheetSnap: 'half',
      liveAnnouncement: slug ? `Membuka panel lokasi ${slug}.` : 'Panel lokasi ditutup.',
    })),

  setActiveTab: (activeTab) => set({ activeTab }),

  toggleLayer: (layer) =>
    set((s) => {
      const exists = s.activeLayers.includes(layer);
      const next = exists ? s.activeLayers.filter((l) => l !== layer) : [...s.activeLayers, layer];
      return {
        activeLayers: next,
        liveAnnouncement: `Filter ${layer} ${exists ? 'dinonaktifkan' : 'diaktifkan'}.`,
      };
    }),

  resetLayers: () =>
    set({
      activeLayers: DEFAULT_LAYERS,
      liveAnnouncement: 'Semua kategori hotspot ditampilkan.',
    }),

  setSheetSnap: (sheetSnap) => set({ sheetSnap }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setHelpOpen: (helpOpen) => set({ helpOpen }),
  setCorrectionTarget: (correctionTarget) => set({ correctionTarget }),
  announce: (liveAnnouncement) => set({ liveAnnouncement }),
  setCameraPose: (cameraPose) => set({ cameraPose }),
  startTour: (slug) =>
    set({
      activeTourSlug: slug,
      tourStopIndex: 0,
      liveAnnouncement: `Memulai tur terpandu ${slug}.`,
    }),
  setTourStopIndex: (tourStopIndex) => set({ tourStopIndex }),
  stopTour: () =>
    set({
      activeTourSlug: null,
      tourStopIndex: 0,
      liveAnnouncement: 'Tur terpandu dihentikan.',
    }),
  toggleAmbience: () =>
    set((s) => ({
      ambiencePlaying: !s.ambiencePlaying,
      liveAnnouncement: !s.ambiencePlaying ? 'Audio ambience peta dinyalakan.' : 'Audio ambience peta dimatikan.',
    })),
  resetOverview: () =>
    set({
      selectedPuakSlug: null,
      selectedPlaceSlug: null,
      activeTourSlug: null,
      tourStopIndex: 0,
      cameraPose: OVERVIEW_CAMERA,
      liveAnnouncement: 'Kamera kembali ke overview Sumatera Utara.',
    }),
}));
