'use client';

import { create } from 'zustand';
import { ALL_HOTSPOT_TYPES, type ContentEntityType, type SupportedLocale } from '@tanah-batak/shared';

export type ViewMode = '3d' | '2d' | 'list';
export type CharacterViewMode = 'fpp' | 'tpp';
export type VehicleKind = 'pejalan' | 'motor' | 'perahu' | 'pesawat' | 'parasut';
export type TimeOfDay = 'pagi' | 'siang' | 'senja' | 'malam';
export type SheetSnap = 'peek' | 'half' | 'expanded';

const TIME_ORDER: ReadonlyArray<TimeOfDay> = ['pagi', 'siang', 'senja', 'malam'];
const PASSPORT_STORAGE_KEY = 'tanah_batak_passport_v1';

function loadInitialPassport(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(PASSPORT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function savePassport(slugs: string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PASSPORT_STORAGE_KEY, JSON.stringify(slugs));
  } catch {
    // Abaikan jika storage penuh/diblokir
  }
}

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
  characterMode: boolean;
  characterView: CharacterViewMode;
  explorerAircraftMode: boolean;
  explorerOnFoot: boolean;
  motorSummonSeq: number;
  characterSpawnSlug: string | null;
  characterTeleportSeq: number;
  timeOfDay: TimeOfDay;
  explorerAudio: boolean;
  fpsSensitivity: number;
  visitedPlaceSlugs: string[];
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
  setCharacterMode: (enabled: boolean, spawnSlug?: string | null) => void;
  setCharacterView: (view: CharacterViewMode) => void;
  toggleCharacterView: () => void;
  setExplorerAircraftMode: (enabled: boolean) => void;
  toggleExplorerAircraftMode: () => void;
  setExplorerOnFoot: (onFoot: boolean) => void;
  toggleExplorerOnFoot: () => void;
  summonMotorToPlayer: () => void;
  spawnCharacterAt: (slug: string) => void;
  setTimeOfDay: (time: TimeOfDay) => void;
  cycleTimeOfDay: () => void;
  toggleExplorerAudio: () => void;
  setFpsSensitivity: (val: number) => void;
  markPlaceVisited: (slug: string) => boolean;
  resetPassport: () => void;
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
  characterMode: false,
  characterView: 'tpp',
  explorerAircraftMode: false,
  explorerOnFoot: true,
  motorSummonSeq: 0,
  characterSpawnSlug: null,
  characterTeleportSeq: 0,
  timeOfDay: 'siang',
  explorerAudio: false,
  fpsSensitivity: 1.0,
  visitedPlaceSlugs: loadInitialPassport(),

  setMode: (mode) =>
    set((s) => ({
      mode,
      characterMode: mode === '3d' ? s.characterMode : false,
      explorerAircraftMode: mode === '3d' ? s.explorerAircraftMode : false,
      liveAnnouncement:
        mode === 'list'
          ? 'Mode Daftar Aksesibel aktif.'
          : mode === '2d'
            ? 'Mode Peta 2D Ringan aktif.'
            : 'Mode Peta 3D aktif.',
    })),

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
  setCharacterMode: (enabled, spawnSlug) =>
    set((s) => ({
      mode: enabled ? '3d' : s.mode,
      characterMode: enabled,
      explorerAircraftMode: enabled ? s.explorerAircraftMode : false,
      selectedPlaceSlug: enabled ? null : s.selectedPlaceSlug,
      selectedPuakSlug: enabled ? null : s.selectedPuakSlug,
      characterSpawnSlug: enabled ? (spawnSlug ?? s.characterSpawnSlug ?? 'pematang-purba') : s.characterSpawnSlug,
      characterTeleportSeq: enabled && spawnSlug !== undefined ? s.characterTeleportSeq + 1 : s.characterTeleportSeq,
      liveAnnouncement: enabled
        ? 'Mode Penjelajah Karakter aktif: Jalan Kaki atau naik Motor (tekan G), otomatis menjadi Perahu Solu di air, atau tekan F untuk Pesawat.'
        : 'Keluar dari Mode Penjelajah Karakter.',
    })),
  setCharacterView: (characterView) =>
    set({
      characterView,
      liveAnnouncement:
        characterView === 'fpp'
          ? 'Sudut pandang FPP (Orang Pertama) aktif.'
          : 'Sudut pandang TPP (Orang Ketiga) aktif.',
    }),
  toggleCharacterView: () =>
    set((s) => {
      const next = s.characterView === 'fpp' ? 'tpp' : 'fpp';
      return {
        characterView: next,
        liveAnnouncement:
          next === 'fpp' ? 'Sudut pandang FPP (Orang Pertama) aktif.' : 'Sudut pandang TPP (Orang Ketiga) aktif.',
      };
    }),
  setExplorerAircraftMode: (enabled) =>
    set({
      explorerAircraftMode: enabled,
      liveAnnouncement: enabled
        ? 'Mode Pesawat Terbang aktif! Gunakan W/Shift untuk terbang dan Q/E untuk naik atau turun.'
        : 'Keluar pesawat: terjun bebas / parasut jika di udara, atau kembali ke darat.',
    }),
  toggleExplorerAircraftMode: () =>
    set((s) => {
      const next = !s.explorerAircraftMode;
      return {
        explorerAircraftMode: next,
        liveAnnouncement: next
          ? 'Mode Pesawat Terbang aktif! Gunakan W/Shift untuk terbang dan Q/E untuk naik atau turun.'
          : 'Keluar pesawat: terjun bebas / parasut jika di udara, atau kembali ke darat.',
      };
    }),
  setExplorerOnFoot: (onFoot) =>
    set({
      explorerOnFoot: onFoot,
      liveAnnouncement: onFoot
        ? 'Turun ke mode Jalan Kaki: jelajahi situs dengan bebas, tekan G untuk naik motor lagi atau M panggil motor.'
        : 'Naik sepeda motor penjelajah!',
    }),
  toggleExplorerOnFoot: () =>
    set((s) => {
      const next = !s.explorerOnFoot;
      return {
        explorerOnFoot: next,
        liveAnnouncement: next
          ? 'Turun ke mode Jalan Kaki: motor diparkir di lokasi ini.'
          : 'Naik sepeda motor penjelajah!',
      };
    }),
  summonMotorToPlayer: () =>
    set((s) => ({
      motorSummonSeq: s.motorSummonSeq + 1,
      liveAnnouncement: 'Sepeda motor dipindahkan ke sebelah posisi Anda.',
    })),
  spawnCharacterAt: (slug) =>
    set((s) => ({
      mode: '3d',
      characterMode: true,
      selectedPlaceSlug: null,
      selectedPuakSlug: null,
      characterSpawnSlug: slug,
      characterTeleportSeq: s.characterTeleportSeq + 1,
      liveAnnouncement: `Menuju titik awal karakter di ${slug}.`,
    })),
  setTimeOfDay: (timeOfDay) =>
    set({
      timeOfDay,
      liveAnnouncement: `Suasana waktu diorama diubah ke ${timeOfDay}.`,
    }),
  cycleTimeOfDay: () =>
    set((s) => {
      const idx = TIME_ORDER.indexOf(s.timeOfDay);
      const next = TIME_ORDER[(idx + 1) % TIME_ORDER.length];
      return {
        timeOfDay: next,
        liveAnnouncement: `Suasana waktu diorama diubah ke ${next}.`,
      };
    }),
  toggleExplorerAudio: () =>
    set((s) => ({
      explorerAudio: !s.explorerAudio,
      liveAnnouncement: !s.explorerAudio ? 'Efek suara penjelajah aktif.' : 'Efek suara penjelajah dimatikan.',
    })),
  setFpsSensitivity: (val) =>
    set({
      fpsSensitivity: Math.max(0.4, Math.min(2.2, val)),
    }),
  markPlaceVisited: (slug) => {
    let added = false;
    set((s) => {
      if (s.visitedPlaceSlugs.includes(slug)) return s;
      added = true;
      const next = [...s.visitedPlaceSlugs, slug];
      savePassport(next);
      return { visitedPlaceSlugs: next };
    });
    return added;
  },
  resetPassport: () => {
    savePassport([]);
    set({
      visitedPlaceSlugs: [],
      liveAnnouncement: 'Paspor eksplorasi situs direset.',
    });
  },
  resetOverview: () =>
    set({
      characterMode: false,
      explorerAircraftMode: false,
      selectedPuakSlug: null,
      selectedPlaceSlug: null,
      activeTourSlug: null,
      tourStopIndex: 0,
      cameraPose: OVERVIEW_CAMERA,
      liveAnnouncement: 'Kamera kembali ke overview Sumatera Utara.',
    }),
}));
