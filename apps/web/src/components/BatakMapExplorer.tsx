'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Filter,
  Flag,
  HelpCircle,
  Layers,
  Menu,
  Moon,
  Pause,
  Play,
  Search,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  User,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ALL_HOTSPOT_TYPES, type ContentEntityType } from '@tanah-batak/shared';
import type { SeedBundle } from '@/lib/data';
import { useMapStore } from '@/lib/store';
import { CategoryIcon, getCategoryLabel, getShortCategoryLabel } from './CategoryIcon';
import { CulturalImage } from './CulturalImage';
import { SearchModal } from './SearchModal';
import { CorrectionModal } from './CorrectionModal';
import { BatakArchiveDirectory } from './BatakArchiveDirectory';

const MapCanvas = dynamic(() => import('./MapCanvas'), {
  ssr: false,
  loading: () => (
    <div
      style={{
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--color-bg-canvas)',
        fontWeight: 700,
      }}
    >
      Menyiapkan kanvas peta interaktif…
    </div>
  ),
});

export function BatakMapExplorer({
  bundleId,
  bundleEn,
  puakGeoJson,
}: {
  bundleId: SeedBundle;
  bundleEn: SeedBundle;
  puakGeoJson: Record<string, unknown> | null;
}) {
  const mode = useMapStore((s) => s.mode);
  const setMode = useMapStore((s) => s.setMode);
  const locale = useMapStore((s) => s.locale);
  const setLocale = useMapStore((s) => s.setLocale);
  const selectedPuakSlug = useMapStore((s) => s.selectedPuakSlug);
  const selectPuak = useMapStore((s) => s.selectPuak);
  const selectedPlaceSlug = useMapStore((s) => s.selectedPlaceSlug);
  const selectPlace = useMapStore((s) => s.selectPlace);
  const activeTab = useMapStore((s) => s.activeTab);
  const setActiveTab = useMapStore((s) => s.setActiveTab);
  const activeLayers = useMapStore((s) => s.activeLayers);
  const toggleLayer = useMapStore((s) => s.toggleLayer);
  const resetLayers = useMapStore((s) => s.resetLayers);
  const sheetSnap = useMapStore((s) => s.sheetSnap);
  const setSheetSnap = useMapStore((s) => s.setSheetSnap);
  const setSearchOpen = useMapStore((s) => s.setSearchOpen);
  const helpOpen = useMapStore((s) => s.helpOpen);
  const setHelpOpen = useMapStore((s) => s.setHelpOpen);
  const setCorrectionTarget = useMapStore((s) => s.setCorrectionTarget);
  const liveAnnouncement = useMapStore((s) => s.liveAnnouncement);
  const activeTourSlug = useMapStore((s) => s.activeTourSlug);
  const tourStopIndex = useMapStore((s) => s.tourStopIndex);
  const startTour = useMapStore((s) => s.startTour);
  const setTourStopIndex = useMapStore((s) => s.setTourStopIndex);
  const stopTour = useMapStore((s) => s.stopTour);
  const ambiencePlaying = useMapStore((s) => s.ambiencePlaying);
  const toggleAmbience = useMapStore((s) => s.toggleAmbience);
  const characterMode = useMapStore((s) => s.characterMode);
  const setCharacterMode = useMapStore((s) => s.setCharacterMode);
  const spawnCharacterAt = useMapStore((s) => s.spawnCharacterAt);
  const timeOfDay = useMapStore((s) => s.timeOfDay);
  const cycleTimeOfDay = useMapStore((s) => s.cycleTimeOfDay);
  const visitedPlaceSlugs = useMapStore((s) => s.visitedPlaceSlugs);

  type PopoverKind = 'none' | 'puak' | 'filter' | 'utility' | 'tour';
  const [darkMode, setDarkMode] = useState(false);
  const [openPopover, setOpenPopover] = useState<PopoverKind>('none');
  const [tourAutoPlay, setTourAutoPlay] = useState(false);

  const themeHydratedRef = useRef(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem('tanah_batak_theme');
      if (saved === 'dark') setDarkMode(true);
    } catch {
      // ignore
    } finally {
      themeHydratedRef.current = true;
    }
  }, []);
  const topbarRef = useRef<HTMLDivElement | null>(null);
  const filterDockRef = useRef<HTMLDivElement | null>(null);
  const ambienceCtxRef = useRef<AudioContext | null>(null);
  const bundle = locale === 'en' ? bundleEn : bundleId;

  const togglePopover = (target: Exclude<PopoverKind, 'none'>) =>
    setOpenPopover((cur) => (cur === target ? 'none' : target));

  useEffect(() => {
    if (!tourAutoPlay || !activeTourSlug || characterMode) return;
    const tour = bundle.guidedTours.find((t) => t.slug === activeTourSlug);
    if (!tour || tourStopIndex >= tour.stops.length - 1) {
      setTourAutoPlay(false);
      return;
    }
    const id = window.setTimeout(() => {
      const nxt = tourStopIndex + 1;
      setTourStopIndex(nxt);
      selectPlace(tour.stops[nxt].placeSlug);
    }, 6000);
    return () => window.clearTimeout(id);
  }, [tourAutoPlay, activeTourSlug, tourStopIndex, characterMode, bundle.guidedTours, setTourStopIndex, selectPlace]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenPopover('none');
        if (helpOpen) setHelpOpen(false);
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const node = e.target as Node | null;
      if (!node) return;
      if (topbarRef.current?.contains(node) || filterDockRef.current?.contains(node)) return;
      setOpenPopover('none');
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, [helpOpen, setHelpOpen]);

  // F-25 Audio Ambience Web Audio (petikan hasapi pentatonik & ketukan gondang lembut, mati secara default)
  useEffect(() => {
    if (!ambiencePlaying) {
      if (ambienceCtxRef.current) {
        void ambienceCtxRef.current.close();
        ambienceCtxRef.current = null;
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    ambienceCtxRef.current = ctx;

    // Nada pentatonik Toba (D4, E4, F#4, A4, B4, D5) dengan pola melodi tenang
    const hasapiScale = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33];
    const pattern = [0, 2, 3, 4, 3, 2, -1, 1, 2, 3, 5, 4, 3, -1, 2, 0];
    let step = 0;

    // Drone senar bas tipis (D3) sebagai alas akustik lembut
    const bassOsc = ctx.createOscillator();
    const bassGain = ctx.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.setValueAtTime(146.83, ctx.currentTime);
    bassGain.gain.setValueAtTime(0.008, ctx.currentTime);
    bassOsc.connect(bassGain);
    bassGain.connect(ctx.destination);
    bassOsc.start();

    const triggerHasapiNote = (freq: number, startAt: number) => {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const env = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startAt);
      harm.type = 'sine';
      harm.frequency.setValueAtTime(freq * 2, startAt);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1250, startAt);
      filter.frequency.exponentialRampToValueAtTime(380, startAt + 0.65);

      env.gain.setValueAtTime(0.0001, startAt);
      env.gain.linearRampToValueAtTime(0.026, startAt + 0.016);
      env.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.78);

      const harmGain = ctx.createGain();
      harmGain.gain.setValueAtTime(0.28, startAt);

      osc.connect(filter);
      harm.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(env);
      env.connect(ctx.destination);

      osc.start(startAt);
      harm.start(startAt);
      osc.stop(startAt + 0.82);
      harm.stop(startAt + 0.82);
    };

    const triggerGondangPulse = (startAt: number) => {
      const drum = ctx.createOscillator();
      const env = ctx.createGain();
      drum.type = 'sine';
      drum.frequency.setValueAtTime(112, startAt);
      drum.frequency.exponentialRampToValueAtTime(64, startAt + 0.16);
      env.gain.setValueAtTime(0.0001, startAt);
      env.gain.linearRampToValueAtTime(0.02, startAt + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.24);
      drum.connect(env);
      env.connect(ctx.destination);
      drum.start(startAt);
      drum.stop(startAt + 0.26);
    };

    const tick = () => {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime + 0.03;
      const idx = pattern[step % pattern.length];
      if (idx >= 0) {
        triggerHasapiNote(hasapiScale[idx], now);
      }
      if (step % 4 === 0) {
        triggerGondangPulse(now);
      }
      step += 1;
    };

    tick();
    const timer = window.setInterval(tick, 440);

    return () => {
      window.clearInterval(timer);
      void ctx.close();
      ambienceCtxRef.current = null;
    };
  }, [ambiencePlaying]);

  // Sync URL query params saat cold load (deep link)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const puakParam = params.get('puak');
    const placeParam = params.get('place');
    const tabParam = params.get('tab') as ContentEntityType | null;
    const langParam = params.get('lang');
    if (langParam === 'en' || langParam === 'id') setLocale(langParam);
    if (puakParam) selectPuak(puakParam);
    if (placeParam) selectPlace(placeParam, tabParam ?? 'clan');
  }, [selectPlace, selectPuak, setLocale]);

  // Update URL search query tanpa reload
  useEffect(() => {
    const params = new URLSearchParams();
    if (locale === 'en') params.set('lang', 'en');
    if (selectedPuakSlug) params.set('puak', selectedPuakSlug);
    if (selectedPlaceSlug) params.set('place', selectedPlaceSlug);
    if (selectedPlaceSlug && activeTab) params.set('tab', activeTab);
    if (activeLayers.length > 0 && activeLayers.length < ALL_HOTSPOT_TYPES.length) {
      params.set('layers', activeLayers.join(','));
    }
    const qs = params.toString();
    const targetUrl = qs ? `/peta?${qs}` : '/peta';
    window.history.replaceState(window.history.state, '', targetUrl);
  }, [locale, selectedPuakSlug, selectedPlaceSlug, activeTab, activeLayers]);

  useEffect(() => {
    document.documentElement.setAttribute('lang', locale);
    try {
      window.localStorage.setItem('tanah_batak_lang', locale);
    } catch {
      // ignore
    }
  }, [locale]);

  useEffect(() => {
    if (!themeHydratedRef.current) return;
    const nextTheme = darkMode ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', nextTheme);
    try {
      window.localStorage.setItem('tanah_batak_theme', nextTheme);
    } catch {
      // ignore
    }
  }, [darkMode]);

  const activePuak = bundle.puak.find((p) => p.slug === selectedPuakSlug) ?? null;
  const activePlace = bundle.places.find((pl) => pl.slug === selectedPlaceSlug) ?? null;

  const placeClans = activePlace
    ? bundle.clans.filter((c) => c.originPlace === activePlace.slug)
    : [];
  const placeCustoms = activePlace
    ? bundle.customs.filter((cu) => cu.placeSlugs.includes(activePlace.slug))
    : [];
  const placeSongs = activePlace
    ? bundle.songs.filter((s) => s.placeSlugs.includes(activePlace.slug))
    : [];
  const placeHistory = activePlace
    ? bundle.historyEvents.filter((h) => h.placeSlugs.includes(activePlace.slug))
    : [];
  const placeUlos = activePlace
    ? bundle.ulos.filter((u) => u.placeSlugs.includes(activePlace.slug))
    : [];
  const placeDishes = activePlace
    ? bundle.dishes.filter((d) => d.placeSlugs.includes(activePlace.slug))
    : [];
  const placeTourism = activePlace
    ? bundle.tourismRoutes.filter((t) => t.placeSlugs.includes(activePlace.slug))
    : [];
  const placeFigures = activePlace
    ? bundle.figures.filter((f) => f.placeSlugs.includes(activePlace.slug))
    : [];
  const placeHouses = activePlace
    ? bundle.houses.filter((h) => h.placeSlugs.includes(activePlace.slug))
    : [];

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        minHeight: mode === 'list' ? '100vh' : '100dvh',
        height: mode === 'list' ? 'auto' : '100dvh',
        overflow: mode === 'list' ? 'visible' : 'hidden',
      }}
    >
      {/* Screen Reader Live Announcements */}
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Interactive Map Stage (100dvh in 3D/2D, auto in List mode) */}
      <section
        aria-label="Panggung Peta Interaktif Tanah Batak"
        className={mode === 'list' ? 'map-stage map-stage--list' : 'map-stage'}
      >
        {/* Floating Dual-Island Top Header (Single-Row Sticky in List Mode) */}
        <div
          ref={topbarRef}
          className={mode === 'list' ? 'map-topbar-wrap map-topbar-wrap--list' : 'map-topbar-wrap'}
        >
          <header className="map-topbar">
            <div className="map-topbar-island map-topbar-left">
              <Link href={locale === 'en' ? '/?lang=en' : '/'} className="map-brand" style={{ textDecoration: 'none', color: 'inherit' }}>
                <span className="map-brand-dot" aria-hidden="true" />
                <span>Tanah Batak</span>
              </Link>
              <span className="map-topbar-divider" aria-hidden="true" />
              <div className="map-puak-wrap" style={{ position: 'relative' }}>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={openPopover === 'puak'}
                  onClick={() => togglePopover('puak')}
                  className={`btn-topbar map-puak-trigger ${openPopover === 'puak' ? 'btn-topbar--active' : ''}`}
                >
                  <span className="map-puak-label">
                    {activePuak ? (
                      <>
                        <span className="desktop-only-label">Puak </span>
                        {activePuak.name}
                      </>
                    ) : (
                      <>
                        Overview
                        <span className="desktop-only-label">
                          {locale === 'en' ? ' (6)' : ' · 6 Puak'}
                        </span>
                      </>
                    )}
                  </span>
                  <ChevronDown size={13} aria-hidden="true" style={{ flexShrink: 0, opacity: 0.7 }} />
                </button>

                {openPopover === 'puak' && (
                  <div
                    role="listbox"
                    aria-label={locale === 'en' ? 'Select Batak Puak Region' : 'Pilih Wilayah Puak Batak'}
                    className="map-popover map-popover--puak"
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selectedPuakSlug === null}
                      onClick={() => {
                        selectPuak(null);
                        setOpenPopover('none');
                      }}
                      className={`map-menu-row ${selectedPuakSlug === null ? 'map-menu-row--active' : ''}`}
                    >
                      <span>{locale === 'en' ? 'Overview (All 6 Puak)' : 'Overview (Semua 6 Puak)'}</span>
                      {selectedPuakSlug === null && <Check size={15} aria-hidden="true" />}
                    </button>
                    {bundle.puak.map((p) => (
                      <button
                        key={p.slug}
                        type="button"
                        role="option"
                        aria-selected={selectedPuakSlug === p.slug}
                        onClick={() => {
                          selectPuak(p.slug);
                          setOpenPopover('none');
                        }}
                        className={`map-menu-row ${selectedPuakSlug === p.slug ? 'map-menu-row--active' : ''}`}
                      >
                        <span>
                          <span style={{ display: 'block' }}>Puak {p.name}</span>
                          <span style={{ display: 'block', fontSize: '0.73rem', fontWeight: 500, color: 'var(--color-text-secondary)' }}>
                            {p.kinshipSystem}
                          </span>
                        </span>
                        {selectedPuakSlug === p.slug && <Check size={15} aria-hidden="true" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="map-topbar-island map-topbar-right">
              {/* Segmented Mode Switcher */}
              <div role="group" aria-label="Mode tampilan peta" className="map-segmented">
                {(['3d', '2d', 'list'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={mode === m}
                    onClick={() => {
                      setMode(m);
                      setOpenPopover('none');
                    }}
                    className={`map-segmented-btn ${mode === m ? 'map-segmented-btn--active' : ''}`}
                  >
                    {m === 'list' ? (locale === 'en' ? 'List' : 'Daftar') : m.toUpperCase()}
                  </button>
                ))}
              </div>

              <span className="map-topbar-divider" aria-hidden="true" />

              {/* Character Explorer FPS/FPP Mode Trigger */}
              <button
                type="button"
                aria-pressed={characterMode}
                aria-label={
                  locale === 'en'
                    ? 'Explore 3D map as character (FPP/TPP, Motorcycle, Boat & Plane)'
                    : 'Jelajah Peta dengan Karakter (FPP/TPP, Motor, Perahu & Pesawat)'
                }
                title={
                  locale === 'en'
                    ? 'Character Explorer (Motorcycle, Boat & Plane)'
                    : 'Jelajah Karakter (Motor, Perahu & Pesawat)'
                }
                onClick={() => {
                  setOpenPopover('none');
                  if (mode === 'list') setMode('3d');
                  setCharacterMode(!characterMode, selectedPlaceSlug ?? 'pematang-purba');
                }}
                className={`btn-topbar ${characterMode ? 'btn-topbar--active' : ''}`}
              >
                <User size={14} aria-hidden="true" />
                <span className="desktop-only-label">{locale === 'en' ? 'Explore' : 'Jelajah'}</span>
              </button>

              {/* Search Trigger */}
              <button
                type="button"
                aria-label="Cari (Ctrl+K)"
                title="Cari cepat (Ctrl+K)"
                onClick={() => {
                  setOpenPopover('none');
                  setSearchOpen(true);
                }}
                className="btn-topbar"
              >
                <Search size={14} aria-hidden="true" />
                <span className="desktop-only-label">{locale === 'en' ? 'Search' : 'Cari'}</span>
              </button>

              {/* Utility Menu Popover Trigger (includes Guided Tours & Archive) */}
              <button
                type="button"
                aria-label={locale === 'en' ? 'Settings, tours, archive, and menu' : 'Menu, tur, arsip, dan pengaturan'}
                aria-expanded={openPopover === 'utility' || openPopover === 'tour'}
                onClick={() => togglePopover('utility')}
                className={`btn-topbar ${openPopover === 'utility' || openPopover === 'tour' || activeTourSlug ? 'btn-topbar--active' : ''}`}
              >
                <Menu size={15} aria-hidden="true" />
                <span className="desktop-only-label">Menu</span>
              </button>
            </div>

            {/* Utility Cluster Popover */}
            {openPopover === 'utility' && (
              <div
                role="dialog"
                aria-label={locale === 'en' ? 'Preferences and navigation' : 'Preferensi dan navigasi'}
                className="map-popover map-popover--utility"
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '6px 10px 8px',
                    borderBottom: '1px solid var(--color-border-subtle)',
                    marginBottom: '6px',
                  }}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>
                    {locale === 'en' ? 'Language' : 'Bahasa'}
                  </span>
                  <div className="map-segmented" role="group" aria-label="Pilih bahasa">
                    {(['id', 'en'] as const).map((lang) => (
                      <button
                        key={lang}
                        type="button"
                        aria-pressed={locale === lang}
                        onClick={() => setLocale(lang)}
                        className={`map-segmented-btn ${locale === lang ? 'map-segmented-btn--active' : ''}`}
                      >
                        {lang.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  aria-pressed={ambiencePlaying}
                  onClick={toggleAmbience}
                  className={`map-menu-row ${ambiencePlaying ? 'map-menu-row--active' : ''}`}
                >
                  <span>{locale === 'en' ? 'Map Ambience Audio' : 'Audio Ambience Peta'}</span>
                  {ambiencePlaying ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  onClick={cycleTimeOfDay}
                  className="map-menu-row"
                >
                  <span>
                    {locale === 'en' ? 'Atmosphere: ' : 'Suasana Waktu: '}
                    <strong>{timeOfDay}</strong>
                  </span>
                  {timeOfDay === 'pagi' ? (
                    <Sunrise size={16} aria-hidden="true" />
                  ) : timeOfDay === 'senja' ? (
                    <Sunset size={16} aria-hidden="true" />
                  ) : timeOfDay === 'malam' ? (
                    <Moon size={16} aria-hidden="true" />
                  ) : (
                    <Sun size={16} aria-hidden="true" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setDarkMode((d) => !d)}
                  className="map-menu-row"
                >
                  <span>
                    {darkMode
                      ? locale === 'en'
                        ? 'Switch to Light Mode'
                        : 'Ganti ke Mode Terang'
                      : locale === 'en'
                        ? 'Switch to Dark Mode'
                        : 'Ganti ke Mode Gelap'}
                  </span>
                  {darkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
                </button>

                <button
                  type="button"
                  onClick={() => setOpenPopover('tour')}
                  className={`map-menu-row ${activeTourSlug ? 'map-menu-row--active' : ''}`}
                >
                  <span>{locale === 'en' ? 'Guided Map Tours' : 'Tur Terpandu di Peta'}</span>
                  <Compass size={16} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenPopover('none');
                    setHelpOpen(true);
                  }}
                  className="map-menu-row"
                >
                  <span>{locale === 'en' ? 'Exploration Guide' : 'Panduan Eksplorasi'}</span>
                  <HelpCircle size={16} aria-hidden="true" />
                </button>

                <Link
                  href={locale === 'en' ? '/arsip?lang=en' : '/arsip'}
                  onClick={() => setOpenPopover('none')}
                  className="map-menu-row"
                >
                  <span>{locale === 'en' ? 'Directory (Archive)' : 'Arsip'}</span>
                  <BookOpen size={16} aria-hidden="true" />
                </Link>

                <Link
                  href={locale === 'en' ? '/puak?lang=en' : '/puak'}
                  onClick={() => setOpenPopover('none')}
                  className="map-menu-row"
                >
                  <span>{locale === 'en' ? '6 Batak Regions' : '6 Puak Batak'}</span>
                  <Layers size={16} aria-hidden="true" />
                </Link>

                <Link
                  href={locale === 'en' ? '/script?lang=en' : '/script'}
                  onClick={() => setOpenPopover('none')}
                  className="map-menu-row"
                >
                  <span>Surat Batak</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>/script</span>
                </Link>

                <Link
                  href={locale === 'en' ? '/kinship?lang=en' : '/kinship'}
                  onClick={() => setOpenPopover('none')}
                  className="map-menu-row"
                >
                  <span>{locale === 'en' ? 'Kinship Checker' : 'Cek Kekerabatan'}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>/kinship</span>
                </Link>

                <Link
                  href={locale === 'en' ? '/profil?lang=en' : '/profil'}
                  onClick={() => setOpenPopover('none')}
                  className="map-menu-row"
                >
                  <span>{locale === 'en' ? 'Creator Profile · Dafi' : 'Profil · Dafi Christian'}</span>
                  <User size={16} aria-hidden="true" />
                </Link>

                <div style={{ borderTop: '1px solid var(--color-border-subtle)', marginTop: '6px', paddingTop: '6px' }}>
                  <Link href={locale === 'en' ? '/?lang=en' : '/'} className="map-menu-row" onClick={() => setOpenPopover('none')}>
                    <span>{locale === 'en' ? 'Landing Home' : 'Beranda Tanah Batak'}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>/</span>
                  </Link>
                  <Link href="/admin" className="map-menu-row" onClick={() => setOpenPopover('none')}>
                    <span>CMS Editorial</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>/admin</span>
                  </Link>
                </div>
              </div>
            )}

            {/* Guided Tours Picker Popover */}
            {openPopover === 'tour' && (
              <div
                role="dialog"
                aria-label={locale === 'en' ? 'Select Guided Map Tour' : 'Pilih Tur Terpandu Peta'}
                className="map-popover map-popover--tour"
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', padding: '0 2px' }}>
                  <strong style={{ fontSize: '0.82rem' }}>
                    {locale === 'en' ? 'Guided Map Tours' : 'Tur Terpandu di Peta'}
                  </strong>
                  <button
                    type="button"
                    aria-label={locale === 'en' ? 'Close tour picker' : 'Tutup pilihan tur'}
                    onClick={() => setOpenPopover('none')}
                    className="btn-topbar"
                    style={{ minHeight: '30px', minWidth: '30px', padding: '0 4px' }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
                <div style={{ display: 'grid', gap: '7px', maxHeight: '62vh', overflowY: 'auto', paddingRight: '2px' }}>
                  {bundle.guidedTours.map((t) => {
                    const puakObj = bundle.puak.find((p) => p.slug === t.puakSlug);
                    return (
                      <button
                        key={t.slug}
                        type="button"
                        className={`map-menu-row ${activeTourSlug === t.slug ? 'map-menu-row--active' : ''}`}
                        style={{
                          border: '1px solid var(--color-border-subtle)',
                          padding: '9px 10px',
                          alignItems: 'flex-start',
                          textAlign: 'left',
                        }}
                        onClick={() => {
                          setTourAutoPlay(false);
                          startTour(t.slug);
                          setOpenPopover('none');
                          if (t.stops[0]) {
                            selectPlace(t.stops[0].placeSlug);
                          }
                        }}
                      >
                        <span style={{ display: 'grid', gap: '3px', width: '100%' }}>
                          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                            <strong style={{ fontSize: '0.8rem', lineHeight: 1.3 }}>{t.title}</strong>
                          </span>
                          <span style={{ fontSize: '0.7rem', lineHeight: 1.38, color: 'var(--color-text-secondary)' }}>
                            {t.description}
                          </span>
                          <span style={{ fontSize: '0.67rem', fontWeight: 600, color: 'var(--color-accent-primary)', marginTop: '2px' }}>
                            {puakObj?.name ?? t.puakSlug} · {t.stops.length} {locale === 'en' ? 'stops' : 'titik'} · ~{t.durationMinutes} min
                          </span>
                          <span style={{ fontSize: '0.65rem', color: 'var(--color-text-muted)', lineHeight: 1.3 }}>
                            {t.stops.map((s) => s.placeName).join(' → ')}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </header>
        </div>

        {/* Bottom-Left Collapsible Layer Filter Dock (9 Kategori Budaya) */}
        {mode !== 'list' && (
          <div ref={filterDockRef} className="map-filter-dock">
            {openPopover === 'filter' && (
              <div className="map-filter-popover" role="dialog" aria-label={locale === 'en' ? 'Filter hotspot layers' : 'Filter lapisan kategori'}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '0.86rem' }}>
                    {locale === 'en' ? 'Cultural Categories' : 'Kategori Budaya'}
                  </strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {activeLayers.length < ALL_HOTSPOT_TYPES.length && (
                      <button
                        type="button"
                        onClick={resetLayers}
                        className="btn-topbar"
                        style={{ minHeight: '32px', padding: '0 8px', fontSize: '0.76rem', color: 'var(--color-accent-primary)' }}
                      >
                        {locale === 'en' ? 'Show all' : 'Semua'}
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={locale === 'en' ? 'Close layer filter' : 'Tutup filter lapisan'}
                      onClick={() => setOpenPopover('none')}
                      className="btn-topbar"
                      style={{ minHeight: '32px', minWidth: '32px', padding: 0 }}
                    >
                      <X size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {activePuak && !activePuak.mvpReady && (
                  <p style={{ margin: '0 0 8px', fontSize: '0.76rem', color: 'var(--color-text-secondary)' }}>
                    {locale === 'en'
                      ? 'Layer filters apply to Toba diorama pins.'
                      : 'Filter lapisan aktif pada titik diorama wilayah Toba.'}
                  </p>
                )}

                <div role="group" aria-label="Filter kategori hotspot" className="map-filter-grid">
                  {ALL_HOTSPOT_TYPES.map((layer) => {
                    const active = activeLayers.includes(layer);
                    const disabledForNonToba = Boolean(activePuak && !activePuak.mvpReady);
                    return (
                      <button
                        key={layer}
                        type="button"
                        disabled={disabledForNonToba}
                        aria-pressed={active}
                        onClick={() => toggleLayer(layer)}
                        className={`map-filter-chip ${active && !disabledForNonToba ? 'map-filter-chip--active' : ''}`}
                      >
                        <CategoryIcon type={layer} size={14} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {getCategoryLabel(layer, locale)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              aria-label={`Filter Layer (${activeLayers.length}/${ALL_HOTSPOT_TYPES.length})`}
              aria-expanded={openPopover === 'filter'}
              onClick={() => togglePopover('filter')}
              className="map-filter-trigger"
            >
              <Filter size={15} aria-hidden="true" />
              <span className="desktop-only-label">Layer</span>
              <span
                className={`map-filter-count ${activeLayers.length < ALL_HOTSPOT_TYPES.length ? 'map-filter-count--filtered' : ''}`}
              >
                {activeLayers.length}/{ALL_HOTSPOT_TYPES.length}
              </span>
            </button>
          </div>
        )}

        {/* Help Centered Modal */}
        {helpOpen && (
          <div
            role="presentation"
            onClick={() => setHelpOpen(false)}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'var(--color-scrim)',
              zIndex: 60,
              display: 'grid',
              placeItems: 'center',
              padding: '16px',
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Panduan Eksplorasi Tanah Batak"
              className="card-surface"
              onClick={(e) => e.stopPropagation()}
              style={{ width: 'min(420px, 100%)', padding: '16px', borderRadius: '12px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '0.94rem' }}>
                  {locale === 'en' ? 'How to Explore' : 'Cara Menjelajah'}
                </strong>
                <button
                  type="button"
                  aria-label="Tutup panduan"
                  onClick={() => setHelpOpen(false)}
                  className="btn-topbar btn-topbar--bordered"
                  style={{ minHeight: '34px', minWidth: '34px', padding: 0 }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
              <ul style={{ margin: '10px 0 0', paddingLeft: '18px', fontSize: '0.78rem', lineHeight: 1.48, color: 'var(--color-text-secondary)', display: 'grid', gap: '5px' }}>
                <li>Pilih puak lewat pemilih wilayah di header kiri atas untuk melihat ringkasan adatnya.</li>
                <li>Klik bangunan 3D atau pin lokasi, atau tekan Tab lalu tombol Panah untuk navigasi keyboard.</li>
                <li>Gunakan tombol kontrol kamera kanan-bawah (+, -, reset, putar, dan geser) tanpa drag.</li>
                <li>Klik tombol <strong>Jelajah</strong> di header (atau ikon Karakter kanan-bawah) untuk berkeliling dalam sudut pandang FPS/FPP &amp; TPP: naik Motor di darat lalu otomatis berubah menjadi Perahu Solu saat masuk air.</li>
                <li>Buka menu Layer di kiri bawah untuk menyaring 9 kategori budaya secara selektif.</li>
                <li>Tekan <code>Ctrl+K</code> untuk mencari marga, tempat, adat, lagu, atau sejarah.</li>
              </ul>
            </div>
          </div>
        )}

        {/* Three.js Diorama 3D/2D Canvas */}
        {mode !== 'list' && (
          <MapCanvas
            puakList={bundle.puak}
            places={bundle.places}
            puakGeoJson={puakGeoJson}
            guidedTours={bundle.guidedTours}
          />
        )}

        {/* Kontrol Langkah Tur Terpandu Aktif (F-21) */}
        {activeTourSlug && (() => {
          const tour = bundle.guidedTours.find((t) => t.slug === activeTourSlug);
          const stop = tour?.stops[tourStopIndex];
          if (!tour || !stop) return null;
          const stopPlace = bundle.places.find((p) => p.slug === stop.placeSlug);
          const stopPuak = stopPlace ? bundle.puak.find((pk) => pk.slug === stopPlace.puakSlugs[0]) : undefined;
          const isLastStop = tourStopIndex >= tour.stops.length - 1;
          return (
            <div
              role="region"
              aria-label={tour.title}
              className={mode === 'list' ? 'card-surface' : 'card-surface map-tour-banner'}
              style={{
                margin: mode === 'list' ? '12px 16px' : 0,
                borderRadius: '12px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  {tour.title} ({tourStopIndex + 1}/{tour.stops.length})
                </span>
                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                  <button
                    type="button"
                    onClick={() => setTourAutoPlay((v) => !v)}
                    className={`btn-topbar ${tourAutoPlay ? 'btn-topbar--active' : ''}`}
                    style={{ minHeight: '26px', padding: '0 7px', fontSize: '0.7rem' }}
                    title={locale === 'en' ? 'Auto-play tour stops' : 'Putar otomatis titik tur'}
                  >
                    {tourAutoPlay ? <Pause size={11} aria-hidden="true" /> : <Play size={11} aria-hidden="true" />}
                    <span>{tourAutoPlay ? (locale === 'en' ? 'Pause' : 'Jeda') : locale === 'en' ? 'Auto' : 'Putar'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTourAutoPlay(false);
                      stopTour();
                    }}
                    className="btn-topbar"
                    style={{ minHeight: '26px', padding: '0 7px', fontSize: '0.71rem' }}
                  >
                    {locale === 'en' ? 'Exit' : 'Tutup'}
                  </button>
                </div>
              </div>

              {/* Stepper Interaktif antar titik tur */}
              <div style={{ display: 'flex', gap: '4px', marginBottom: '8px' }} role="tablist" aria-label={locale === 'en' ? 'Tour stops' : 'Titik tur'}>
                {tour.stops.map((st, idx) => {
                  const active = idx === tourStopIndex;
                  const passed = idx < tourStopIndex;
                  return (
                    <button
                      key={st.placeSlug}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      title={`${idx + 1}. ${st.placeName}`}
                      onClick={() => {
                        setTourAutoPlay(false);
                        setTourStopIndex(idx);
                        selectPlace(st.placeSlug);
                      }}
                      style={{
                        flex: 1,
                        height: '6px',
                        borderRadius: '999px',
                        border: 'none',
                        cursor: 'pointer',
                        padding: 0,
                        backgroundColor: active
                          ? 'var(--color-accent-primary)'
                          : passed
                            ? 'var(--color-accent-secondary)'
                            : 'var(--color-border-strong)',
                        opacity: active ? 1 : passed ? 0.72 : 0.35,
                        transition: 'all 180ms ease',
                      }}
                    />
                  );
                })}
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start', marginBottom: '6px' }}>
                {stopPlace?.imageUrl && (
                  <img
                    src={stopPlace.imageUrl}
                    alt={stop.placeName}
                    style={{
                      width: '50px',
                      height: '50px',
                      borderRadius: '8px',
                      objectFit: 'cover',
                      flexShrink: 0,
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  />
                )}
                <div style={{ minWidth: 0, flex: 1 }}>
                  <strong style={{ display: 'block', fontSize: '0.9rem', lineHeight: 1.25 }}>{stop.placeName}</strong>
                  <span style={{ display: 'inline-block', fontSize: '0.68rem', fontWeight: 600, color: 'var(--color-text-muted)', marginTop: '2px' }}>
                    {stopPuak?.name ?? tour.puakSlug}
                    {typeof stop.elevationMeters === 'number' ? ` · ~${stop.elevationMeters.toLocaleString('id-ID')} mdpl` : ''}
                  </span>
                </div>
              </div>

              <p style={{ margin: '0 0 7px', fontSize: '0.76rem', lineHeight: 1.44, color: 'var(--color-text-secondary)' }}>
                {stop.caption}
              </p>

              {stop.visualCue && (
                <div
                  style={{
                    marginBottom: '9px',
                    padding: '6px 8px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-surface-subtle)',
                    border: '1px solid var(--color-border-subtle)',
                    fontSize: '0.71rem',
                    lineHeight: 1.38,
                    color: 'var(--color-text-primary)',
                    display: 'flex',
                    gap: '6px',
                    alignItems: 'flex-start',
                  }}
                >
                  <Sparkles size={13} aria-hidden="true" style={{ flexShrink: 0, marginTop: '2px', color: 'var(--color-accent-secondary)' }} />
                  <span>
                    <strong>{locale === 'en' ? '3D Highlight: ' : 'Sorotan 3D: '}</strong>
                    {stop.visualCue}
                  </span>
                </div>
              )}

              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  disabled={tourStopIndex <= 0}
                  className="archive-btn"
                  onClick={() => {
                    setTourAutoPlay(false);
                    const prev = tourStopIndex - 1;
                    setTourStopIndex(prev);
                    selectPlace(tour.stops[prev].placeSlug);
                  }}
                >
                  ← {locale === 'en' ? 'Prev' : 'Sebelumnya'}
                </button>
                <button
                  type="button"
                  className="archive-btn"
                  onClick={() => {
                    setTourAutoPlay(false);
                    spawnCharacterAt(stop.placeSlug);
                  }}
                  title={locale === 'en' ? 'Explore this stop in 3D Explorer' : 'Turun Jelajah langsung di titik ini'}
                >
                  <User size={12} aria-hidden="true" /> {locale === 'en' ? 'Explore' : 'Jelajahi'}
                </button>
                {isLastStop ? (
                  <button
                    type="button"
                    className="archive-btn archive-btn--primary"
                    onClick={() => {
                      setTourAutoPlay(false);
                      stopTour();
                    }}
                  >
                    <Check size={12} aria-hidden="true" /> {locale === 'en' ? 'Finish' : 'Selesai'}
                  </button>
                ) : (
                  <button
                    type="button"
                    className="archive-btn archive-btn--primary"
                    onClick={() => {
                      setTourAutoPlay(false);
                      const nxt = tourStopIndex + 1;
                      setTourStopIndex(nxt);
                      selectPlace(tour.stops[nxt].placeSlug);
                    }}
                  >
                    {locale === 'en' ? 'Next Stop' : 'Titik Berikutnya'} →
                  </button>
                )}
              </div>
            </div>
          );
        })()}

        {/* Panel Wilayah Puak (Saat Puak dipilih tetapi belum pilih Place) */}
        {activePuak && !activePlace && mode !== 'list' && (
          <aside
            role="complementary"
            aria-label={`Ringkasan Puak ${activePuak.name}`}
            className="card-surface map-side-panel map-side-panel--puak"
            style={{
              zIndex: 24,
              padding: '14px 16px',
            }}
          >
            {activePuak.imageUrl && (
              <div style={{ margin: '-14px -16px 12px' }}>
                <CulturalImage
                  src={activePuak.imageUrl}
                  alt={activePuak.imageAlt ?? `Puak ${activePuak.name}`}
                  objectPosition={activePuak.imageObjectPosition}
                  objectFit={activePuak.imageObjectFit}
                  variant="card"
                />
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
              <div>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  Wilayah Budaya · {activePuak.kinshipSystem}
                </span>
                <h2 style={{ margin: '2px 0 4px', fontSize: '1.16rem', lineHeight: 1.25 }}>Puak {activePuak.name}</h2>
              </div>
              <button
                type="button"
                aria-label="Tutup panel puak"
                onClick={() => selectPuak(null)}
                className="btn-topbar btn-topbar--bordered"
                style={{ minHeight: '34px', minWidth: '34px', padding: 0 }}
              >
                <X size={15} aria-hidden="true" />
              </button>
            </div>

            <p style={{ margin: '0 0 8px', fontSize: '0.78rem', lineHeight: 1.46, color: 'var(--color-text-secondary)' }}>
              {activePuak.summary}
            </p>
            <p style={{ margin: '0 0 10px', fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>
              Istilah klen: <strong>{activePuak.clanTerm}</strong> · Aksara: <strong>{activePuak.scriptLabel}</strong> · Paspor: <strong>{visitedPlaceSlugs.length}/{bundle.places.length}</strong> situs
            </p>

            {(() => {
              const firstSite = bundle.places.find((pl) => pl.puakSlugs.includes(activePuak.slug));
              if (!firstSite) return null;
              return (
                <button
                  type="button"
                  onClick={() => spawnCharacterAt(firstSite.slug)}
                  className="btn-secondary"
                  style={{ width: '100%', minHeight: '34px', fontSize: '0.76rem', borderRadius: '8px', marginBottom: '8px' }}
                >
                  <User size={14} aria-hidden="true" />
                  {locale === 'en' ? `Explore ${activePuak.name} in 3D` : `Jelajahi Wilayah ${activePuak.name}`}
                </button>
              );
            })()}

            <Link
              href={locale === 'en' ? `/puak/${activePuak.slug}?lang=en` : `/puak/${activePuak.slug}`}
              className="btn-primary"
              style={{ width: '100%', minHeight: '36px', fontSize: '0.78rem', borderRadius: '8px' }}
            >
              {locale === 'en' ? `Open ${activePuak.name} Profile` : `Buka Profil ${activePuak.name}`}
            </Link>
          </aside>
        )}

        {/* Panel Konten Lokasi (Desktop Right Drawer <-> Mobile Bottom Sheet) */}
        {activePlace && (
          <aside
            role="complementary"
            aria-label={`Detail Lokasi ${activePlace.name}`}
            className={mode === 'list' ? 'card-surface' : 'card-surface map-side-panel map-side-panel--drawer'}
            style={{
              position: mode === 'list' ? 'static' : undefined,
              width: mode === 'list' ? '100%' : undefined,
              maxHeight:
                mode === 'list'
                  ? 'none'
                  : sheetSnap === 'peek'
                    ? '30dvh'
                    : sheetSnap === 'expanded'
                      ? '86dvh'
                      : undefined,
              zIndex: 28,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              margin: mode === 'list' ? '0 auto 16px' : 0,
              maxWidth: mode === 'list' ? '1120px' : undefined,
            }}
          >
            {/* Compact Sticky Title & Window Controls Bar */}
            <div className="map-drawer-top">
              <h2 style={{ margin: 0, fontSize: '1.12rem', lineHeight: 1.25 }}>{activePlace.name}</h2>
              <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                <button
                  type="button"
                  aria-label="Ubah tinggi panel"
                  onClick={() =>
                    setSheetSnap(sheetSnap === 'half' ? 'expanded' : sheetSnap === 'expanded' ? 'peek' : 'half')
                  }
                  className="btn-topbar btn-topbar--bordered"
                  style={{ minHeight: '34px', minWidth: '34px', padding: 0 }}
                >
                  {sheetSnap === 'expanded' ? <ChevronDown size={15} /> : <ChevronUp size={15} />}
                </button>
                <button
                  type="button"
                  aria-label="Tutup panel lokasi"
                  onClick={() => selectPlace(null)}
                  className="btn-topbar btn-topbar--bordered"
                  style={{ minHeight: '34px', minWidth: '34px', padding: 0 }}
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Unified Scrollable Drawer Container: Hero + Actions + Tabs + List Content */}
            <div
              key={activePlace.slug}
              className={mode === 'list' ? 'map-drawer-scroll map-drawer-scroll--list' : 'map-drawer-scroll'}
            >
              {activePlace.imageUrl && (
                <div className="map-drawer-hero">
                  <CulturalImage
                    src={activePlace.imageUrl}
                    alt={activePlace.imageAlt ?? activePlace.name}
                    objectPosition={activePlace.imageObjectPosition}
                    objectFit={activePlace.imageObjectFit}
                    variant="card"
                  />
                </div>
              )}

              <div className="map-drawer-intro">
                <p
                  style={{
                    margin: '0 0 10px',
                    fontSize: '0.78rem',
                    lineHeight: 1.48,
                    color: 'var(--color-text-secondary)',
                  }}
                >
                  {activePlace.description}
                </p>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'nowrap' }}>
                  <Link
                    href={locale === 'en' ? `/places/${activePlace.slug}?lang=en` : `/places/${activePlace.slug}`}
                    className="btn-primary"
                    style={{
                      minHeight: '34px',
                      fontSize: '0.76rem',
                      padding: '5px 11px',
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {locale === 'en' ? 'Full Site Profile' : 'Profil Lokasi Lengkap'}
                  </Link>
                  <button
                    type="button"
                    onClick={() => spawnCharacterAt(activePlace.slug)}
                    className="btn-secondary"
                    style={{
                      minHeight: '34px',
                      fontSize: '0.76rem',
                      padding: '5px 10px',
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <User size={13} aria-hidden="true" />
                    {locale === 'en' ? 'Explore Here' : 'Jelajahi di Peta'}
                  </button>
                  <button
                    type="button"
                    aria-label={locale === 'en' ? 'Report Correction' : 'Laporkan Koreksi'}
                    title={locale === 'en' ? 'Report Correction' : 'Laporkan Koreksi'}
                    onClick={() => setCorrectionTarget({ placeId: activePlace.id, label: activePlace.name })}
                    className="btn-secondary"
                    style={{
                      marginLeft: 'auto',
                      flexShrink: 0,
                      width: '34px',
                      minWidth: '34px',
                      minHeight: '34px',
                      padding: 0,
                      borderRadius: '8px',
                    }}
                  >
                    <Flag size={14} aria-hidden="true" />
                  </button>
                </div>
                {activePlace.gallery && activePlace.gallery.length > 1 && (
                  <div
                    aria-label={locale === 'en' ? 'Location visual highlights' : 'Galeri visual lokasi'}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: `repeat(${Math.min(3, activePlace.gallery.length - 1)}, minmax(0, 1fr))`,
                      gap: '6px',
                      marginTop: '10px',
                    }}
                  >
                    {activePlace.gallery.slice(1, 4).map((g, gIdx) => (
                      <Link
                        key={`${g.url}-${gIdx}`}
                        href={locale === 'en' ? `/places/${activePlace.slug}?lang=en#heading-place-gallery` : `/places/${activePlace.slug}#heading-place-gallery`}
                        title={g.caption}
                        style={{
                          display: 'block',
                          height: '54px',
                          borderRadius: '7px',
                          overflow: 'hidden',
                          border: '1px solid var(--color-border-subtle)',
                        }}
                      >
                        <img
                          src={g.url}
                          alt={g.alt}
                          loading="lazy"
                          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                        />
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Grid Tab Kategori 3x3 Simetris */}
              <div
                role="tablist"
                aria-label="Kategori budaya di lokasi ini"
                className="map-tablist"
              >
                {(() => {
                  const countByTab: Partial<Record<ContentEntityType, number>> = {
                    clan: placeClans.length,
                    custom: placeCustoms.length,
                    song: placeSongs.length,
                    history_event: placeHistory.length,
                    ulos: placeUlos.length,
                    dish: placeDishes.length,
                    tourism: placeTourism.length,
                    figure: placeFigures.length,
                    house: placeHouses.length,
                  };
                  return ALL_HOTSPOT_TYPES.map((tab) => {
                    const selected = activeTab === tab;
                    const hasItems = (countByTab[tab] ?? 0) > 0;
                    return (
                      <button
                        key={tab}
                        role="tab"
                        type="button"
                        title={getCategoryLabel(tab, locale)}
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab)}
                        className={`map-tab-btn ${selected ? 'map-tab-btn--active' : !hasItems ? 'map-tab-btn--muted' : ''}`}
                      >
                        <CategoryIcon type={tab} size={13} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {getShortCategoryLabel(tab, locale)}
                        </span>
                      </button>
                    );
                  });
                })()}
              </div>

              {/* Tab Panel Body */}
              <div role="tabpanel" className="map-drawer-body">
              {(() => {
                const detailLabel = locale === 'en' ? 'Read Full Detail →' : 'Baca Detail Lengkap →';
                const renderDrawerList = (
                  items: Array<{
                    key: string;
                    title: string;
                    body: string;
                    href: string;
                    meta?: string;
                    metaColor?: string;
                    sacredWarning?: boolean;
                    imageUrl?: string;
                    imageAlt?: string;
                    imageObjectPosition?: string;
                    imageObjectFit?: 'cover' | 'contain';
                  }>,
                  emptyNode: React.ReactNode
                ) =>
                  items.length === 0 ? (
                    <p className="map-drawer-empty">{emptyNode}</p>
                  ) : (
                    items.map((item) => (
                      <div
                        key={item.key}
                        className={`map-drawer-card ${item.imageUrl ? 'map-drawer-card--media' : ''}`}
                      >
                        {item.imageUrl && (
                          <CulturalImage
                            src={item.imageUrl}
                            alt={item.imageAlt ?? item.title}
                            objectPosition={item.imageObjectPosition}
                            objectFit={item.imageObjectFit}
                            variant="drawer"
                          />
                        )}
                        <div className="map-drawer-card-content">
                          {item.sacredWarning && (
                            <div
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px',
                                color: 'var(--color-status-warning)',
                                fontSize: '0.68rem',
                                fontWeight: 700,
                                marginBottom: '4px',
                              }}
                            >
                              <AlertTriangle size={12} aria-hidden="true" />
                              Konten Sakral · Ditulis dengan Konsultasi Narasumber
                            </div>
                          )}
                          {item.meta && (
                            <span
                              className="map-drawer-meta"
                              style={item.metaColor ? { color: item.metaColor } : undefined}
                            >
                              {item.meta}
                            </span>
                          )}
                          <strong className="map-drawer-title">{item.title}</strong>
                          <p className="map-drawer-desc">{item.body}</p>
                          <Link href={locale === 'en' ? `${item.href}?lang=en` : item.href} className="map-drawer-link">
                            {detailLabel}
                          </Link>
                        </div>
                      </div>
                    ))
                  );

                switch (activeTab) {
                  case 'clan':
                    return renderDrawerList(
                      placeClans.map((c) => ({
                        key: c.slug,
                        title: c.name,
                        body: c.story,
                        href: `/clans/${c.slug}`,
                        imageUrl: c.imageUrl,
                        imageAlt: c.imageAlt,
                      })),
                      <>
                        Belum ada entri marga asal langsung pada titik ini. Jelajahi{' '}
                        <Link href={locale === 'en' ? '/clans?lang=en' : '/clans'}>{locale === 'en' ? 'Clan Directory' : 'Direktori Marga'}</Link>.
                      </>
                    );
                  case 'custom':
                    return renderDrawerList(
                      placeCustoms.map((cu) => ({
                        key: cu.slug,
                        title: cu.title,
                        body: cu.body,
                        href: `/customs/${cu.slug}`,
                        sacredWarning: cu.sensitivity === 'sacred_restricted',
                        imageUrl: cu.imageUrl,
                        imageAlt: cu.imageAlt,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No custom entry linked to this site.'
                          : 'Belum ada entri adat terhubung ke titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/customs?lang=en' : '/customs'}>{locale === 'en' ? 'Explore Customs' : 'Daftar Adat'}</Link>.
                      </>
                    );
                  case 'song':
                    return renderDrawerList(
                      placeSongs.map((s) => ({
                        key: s.slug,
                        title: s.title,
                        body: s.desc,
                        href: `/songs/${s.slug}`,
                        imageUrl: s.imageUrl,
                        imageAlt: s.imageAlt,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No song directly linked to this site.'
                          : 'Belum ada lagu terhubung langsung ke titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/songs?lang=en' : '/songs'}>{locale === 'en' ? 'Explore Songs' : 'Katalog Lagu'}</Link>.
                      </>
                    );
                  case 'history_event':
                    return renderDrawerList(
                      placeHistory.map((h) => ({
                        key: h.slug,
                        meta: h.eraLabel,
                        title: h.title,
                        body: h.body,
                        href: `/history/${h.slug}`,
                        imageUrl: h.imageUrl,
                        imageAlt: h.imageAlt,
                        imageObjectPosition: h.imageObjectPosition,
                        imageObjectFit: h.imageObjectFit,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No historical event linked to this site.'
                          : 'Belum ada peristiwa sejarah pada titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/history?lang=en' : '/history'}>
                          {locale === 'en' ? 'Historical Timeline' : 'Linimasa Sejarah'}
                        </Link>.
                      </>
                    );
                  case 'ulos':
                    return renderDrawerList(
                      placeUlos.map((u) => ({
                        key: u.slug,
                        meta: u.localTerm,
                        title: u.title,
                        body: u.meaning,
                        href: `/ulos/${u.slug}`,
                        imageUrl: u.imageUrl,
                        imageAlt: u.imageAlt,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No textile entry linked directly here.'
                          : 'Belum ada entri tenun terhubung langsung ke titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/ulos?lang=en' : '/ulos'}>{locale === 'en' ? 'Explore Ulos Catalog' : 'Lihat Katalog Ulos'}</Link>.
                      </>
                    );
                  case 'dish':
                    return renderDrawerList(
                      placeDishes.map((d) => ({
                        key: d.slug,
                        meta: d.dietaryStatus === 'non_halal' ? 'Non-Halal' : 'Halal',
                        metaColor:
                          d.dietaryStatus === 'non_halal'
                            ? 'var(--color-status-warning)'
                            : 'var(--color-status-success)',
                        title: d.title,
                        body: d.body,
                        href: `/dishes/${d.slug}`,
                        imageUrl: d.imageUrl,
                        imageAlt: d.imageAlt,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No culinary dish linked directly here.'
                          : 'Belum ada kuliner khas terhubung langsung ke titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/dishes?lang=en' : '/dishes'}>{locale === 'en' ? 'Explore Cuisine' : 'Lihat Direktori Kuliner'}</Link>.
                      </>
                    );
                  case 'tourism':
                    return renderDrawerList(
                      placeTourism.map((t) => ({
                        key: t.slug,
                        meta: t.durationLabel,
                        title: t.title,
                        body: t.body,
                        href: `/tourism/${t.slug}`,
                        imageUrl: t.imageUrl,
                        imageAlt: t.imageAlt,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No curated route linked here yet.'
                          : 'Belum ada rute wisata terhubung langsung ke titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/tourism?lang=en' : '/tourism'}>{locale === 'en' ? 'Explore Routes' : 'Lihat Rute Wisata'}</Link>.
                      </>
                    );
                  case 'figure':
                    return renderDrawerList(
                      placeFigures.map((f) => ({
                        key: f.slug,
                        meta: `${f.lifespan} · ${f.roleLabel}`,
                        title: f.name,
                        body: f.biography,
                        href: `/figures/${f.slug}`,
                        imageUrl: f.imageUrl,
                        imageAlt: f.imageAlt,
                        imageObjectPosition: f.imageObjectPosition,
                        imageObjectFit: f.imageObjectFit,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No historical figure linked here.'
                          : 'Belum ada tokoh bersejarah terhubung langsung ke titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/figures?lang=en' : '/figures'}>{locale === 'en' ? 'Explore Figures' : 'Lihat Daftar Tokoh'}</Link>.
                      </>
                    );
                  case 'house':
                    return renderDrawerList(
                      placeHouses.map((hs) => ({
                        key: hs.slug,
                        meta: hs.architectureStyle,
                        title: hs.name,
                        body: hs.description,
                        href: `/houses/${hs.slug}`,
                        imageUrl: hs.imageUrl,
                        imageAlt: hs.imageAlt,
                      })),
                      <>
                        {locale === 'en'
                          ? 'No traditional architecture entry linked here.'
                          : 'Belum ada rumah adat terhubung langsung ke titik ini.'}{' '}
                        <Link href={locale === 'en' ? '/houses?lang=en' : '/houses'}>
                          {locale === 'en' ? 'Explore Traditional Houses' : 'Lihat Rumah Adat'}
                        </Link>
                        .
                      </>
                    );
                  default:
                    return null;
                }
              })()}
              </div>
            </div>
          </aside>
        )}
      </section>

      {/* Mode Daftar Aksesibel Setara (F-11): hanya dirender saat user memilih mode Daftar */}
      {mode === 'list' && (
        <BatakArchiveDirectory
          bundleId={bundleId}
          bundleEn={bundleEn}
          initialLang={locale}
          onFocusPuak={(slug) => {
            selectPuak(slug);
            setMode('3d');
          }}
          onFocusPlace={(slug) => {
            selectPlace(slug);
            setMode('3d');
          }}
        />
      )}

      <SearchModal bundle={bundle} lang={locale} />
      <CorrectionModal />
    </div>
  );
}
