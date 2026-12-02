'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  Check,
  ChevronDown,
  ChevronUp,
  Compass,
  Filter,
  Flag,
  HelpCircle,
  Menu,
  Moon,
  Search,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ALL_HOTSPOT_TYPES, type ContentEntityType } from '@tanah-batak/shared';
import type { SeedBundle } from '@/lib/data';
import { useMapStore } from '@/lib/store';
import { CategoryIcon, getCategoryLabel, getShortCategoryLabel } from './CategoryIcon';
import { SearchModal } from './SearchModal';
import { CorrectionModal } from './CorrectionModal';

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

  type PopoverKind = 'none' | 'puak' | 'filter' | 'utility' | 'tour';
  const [darkMode, setDarkMode] = useState(false);
  const [openPopover, setOpenPopover] = useState<PopoverKind>('none');
  const topbarRef = useRef<HTMLDivElement | null>(null);
  const filterDockRef = useRef<HTMLDivElement | null>(null);
  const ambienceCtxRef = useRef<AudioContext | null>(null);
  const bundle = locale === 'en' ? bundleEn : bundleId;

  const togglePopover = (target: Exclude<PopoverKind, 'none'>) =>
    setOpenPopover((cur) => (cur === target ? 'none' : target));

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
    const targetUrl = qs ? `/?${qs}` : '/';
    window.history.replaceState(window.history.state, '', targetUrl);
  }, [locale, selectedPuakSlug, selectedPlaceSlug, activeTab, activeLayers]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    document.documentElement.setAttribute('lang', locale);
  }, [darkMode, locale]);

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
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      {/* Screen Reader Live Announcements */}
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Interactive Map Stage (100dvh in 3D/2D, auto in List mode) */}
      <section
        aria-label="Panggung Peta Interaktif Tanah Batak"
        className={mode === 'list' ? 'map-stage map-stage--list' : 'map-stage'}
      >
        {/* Single-Row Top Header Bar */}
        <div
          ref={topbarRef}
          className={mode === 'list' ? 'map-topbar-wrap map-topbar-wrap--list' : 'map-topbar-wrap'}
        >
          <header className="map-topbar">
            <div className="map-topbar-left">
              <span className="map-brand">Tanah Batak</span>
              <span className="map-topbar-divider" aria-hidden="true" />
              <div className="map-puak-wrap" style={{ position: 'relative' }}>
                <button
                  type="button"
                  aria-haspopup="listbox"
                  aria-expanded={openPopover === 'puak'}
                  onClick={() => togglePopover('puak')}
                  className={`btn-topbar btn-topbar--bordered map-puak-trigger ${openPopover === 'puak' ? 'btn-topbar--active' : ''}`}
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
                          {locale === 'en' ? ' (6)' : ' (6 Puak)'}
                        </span>
                      </>
                    )}
                  </span>
                  <ChevronDown size={14} aria-hidden="true" style={{ flexShrink: 0 }} />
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

            <div className="map-topbar-right">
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

              {/* Search Trigger */}
              <button
                type="button"
                aria-label="Cari (Ctrl+K)"
                onClick={() => {
                  setOpenPopover('none');
                  setSearchOpen(true);
                }}
                className="btn-topbar btn-topbar--bordered"
              >
                <Search size={15} aria-hidden="true" />
                <span className="desktop-only-label">{locale === 'en' ? 'Search' : 'Cari'}</span>
                <kbd className="map-kbd desktop-only-kbd">Ctrl+K</kbd>
              </button>

              {/* Guided Tours Trigger (Desktop & Tablet) */}
              <button
                type="button"
                aria-expanded={openPopover === 'tour'}
                onClick={() => togglePopover('tour')}
                className={`btn-topbar btn-topbar--bordered map-topbar-tour-desktop ${openPopover === 'tour' || activeTourSlug ? 'btn-topbar--active' : ''}`}
              >
                <Compass size={15} aria-hidden="true" />
                <span>{locale === 'en' ? 'Tours' : 'Tur'}</span>
              </button>

              {/* Scroll to Directory Anchor (Desktop) */}
              {mode !== 'list' && (
                <a
                  href="#main-content"
                  className="btn-topbar map-topbar-archive-desktop"
                  title={locale === 'en' ? 'Jump to full directory archive' : 'Lompat ke daftar & arsip budaya'}
                >
                  <ArrowDown size={14} aria-hidden="true" />
                  <span>{locale === 'en' ? 'Archive' : 'Arsip'}</span>
                </a>
              )}

              {/* Utility Menu Popover Trigger */}
              <button
                type="button"
                aria-label={locale === 'en' ? 'Settings and menu' : 'Menu dan pengaturan'}
                aria-expanded={openPopover === 'utility'}
                onClick={() => togglePopover('utility')}
                className={`btn-topbar btn-topbar--bordered ${openPopover === 'utility' ? 'btn-topbar--active' : ''}`}
              >
                <Menu size={16} aria-hidden="true" />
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
                  className="map-menu-row"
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

                {mode !== 'list' && (
                  <a
                    href="#main-content"
                    onClick={() => setOpenPopover('none')}
                    className="map-menu-row"
                  >
                    <span>{locale === 'en' ? 'Directory & Archive' : 'Direktori & Arsip'}</span>
                    <ArrowDown size={16} aria-hidden="true" />
                  </a>
                )}

                <div style={{ borderTop: '1px solid var(--color-border-subtle)', marginTop: '6px', paddingTop: '6px' }}>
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', padding: '0 2px' }}>
                  <strong style={{ fontSize: '0.9rem' }}>
                    {locale === 'en' ? 'Guided Map Tours' : 'Tur Terpandu di Peta'}
                  </strong>
                  <button
                    type="button"
                    aria-label={locale === 'en' ? 'Close tour picker' : 'Tutup pilihan tur'}
                    onClick={() => setOpenPopover('none')}
                    className="btn-topbar"
                    style={{ minHeight: '34px', minWidth: '34px', padding: '0 6px' }}
                  >
                    <X size={15} aria-hidden="true" />
                  </button>
                </div>
                <div style={{ display: 'grid', gap: '6px' }}>
                  {bundle.guidedTours.map((t) => (
                    <button
                      key={t.slug}
                      type="button"
                      className={`map-menu-row ${activeTourSlug === t.slug ? 'map-menu-row--active' : ''}`}
                      style={{ border: '1px solid var(--color-border-subtle)', padding: '8px 10px' }}
                      onClick={() => {
                        startTour(t.slug);
                        setOpenPopover('none');
                        if (t.stops[0]) {
                          selectPlace(t.stops[0].placeSlug);
                        }
                      }}
                    >
                      <span>
                        <strong style={{ display: 'block', fontSize: '0.86rem' }}>{t.title}</strong>
                        <span style={{ fontSize: '0.75rem', fontWeight: 500, color: 'var(--color-text-secondary)' }}>
                          {t.stops.length} {locale === 'en' ? 'stops' : 'titik'} · ~{t.durationMinutes} min
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </header>
          <div
            className="ulos-accent-bar"
            aria-hidden="true"
            style={{
              height: '2px',
              margin: mode === 'list' ? 0 : '0 10px',
              width: mode === 'list' ? '100%' : 'calc(100% - 20px)',
              opacity: 0.72,
            }}
          />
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
              style={{ width: 'min(420px, 100%)', padding: '20px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '1.05rem' }}>
                  {locale === 'en' ? 'How to Explore' : 'Cara Menjelajah'}
                </strong>
                <button
                  type="button"
                  aria-label="Tutup panduan"
                  onClick={() => setHelpOpen(false)}
                  className="btn-topbar"
                  style={{ minHeight: '38px', minWidth: '38px', padding: 0 }}
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <ul style={{ margin: '12px 0 0', paddingLeft: '18px', fontSize: '0.88rem', display: 'grid', gap: '6px' }}>
                <li>Pilih puak lewat pemilih wilayah di header kiri atas untuk melihat ringkasan adatnya.</li>
                <li>Klik bangunan 3D atau pin lokasi, atau tekan Tab lalu tombol Panah untuk navigasi keyboard.</li>
                <li>Gunakan tombol kontrol kamera kanan-bawah (+, -, reset, putar, dan geser) tanpa drag.</li>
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
          return (
            <div
              role="region"
              aria-label={tour.title}
              className={mode === 'list' ? 'card-surface' : 'card-surface map-tour-banner'}
              style={{
                margin: mode === 'list' ? '12px 16px' : 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--color-accent-secondary)' }}>
                  {tour.title} ({tourStopIndex + 1}/{tour.stops.length})
                </span>
                <button
                  type="button"
                  onClick={stopTour}
                  className="btn-topbar"
                  style={{ minHeight: '30px', padding: '0 8px', fontSize: '0.75rem' }}
                >
                  {locale === 'en' ? 'Exit' : 'Tutup'}
                </button>
              </div>
              <strong style={{ display: 'block', margin: '4px 0', fontSize: '0.96rem' }}>{stop.placeName}</strong>
              <p style={{ margin: '0 0 10px', fontSize: '0.83rem', color: 'var(--color-text-secondary)' }}>{stop.caption}</p>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  disabled={tourStopIndex <= 0}
                  className="btn-secondary"
                  style={{ minHeight: '36px', padding: '4px 12px', fontSize: '0.8rem' }}
                  onClick={() => {
                    const prev = tourStopIndex - 1;
                    setTourStopIndex(prev);
                    selectPlace(tour.stops[prev].placeSlug);
                  }}
                >
                  ← {locale === 'en' ? 'Prev' : 'Sebelumnya'}
                </button>
                <button
                  type="button"
                  disabled={tourStopIndex >= tour.stops.length - 1}
                  className="btn-primary"
                  style={{ minHeight: '36px', padding: '4px 14px', fontSize: '0.8rem' }}
                  onClick={() => {
                    const nxt = tourStopIndex + 1;
                    setTourStopIndex(nxt);
                    selectPlace(tour.stops[nxt].placeSlug);
                  }}
                >
                  {locale === 'en' ? 'Next Stop' : 'Titik Berikutnya'} →
                </button>
              </div>
            </div>
          );
        })()}

        {/* Panel Wilayah Puak (Saat Puak dipilih tetapi belum pilih Place) */}
        {activePuak && !activePlace && mode !== 'list' && (
          <aside
            role="complementary"
            aria-label={`Ringkasan Puak ${activePuak.name}`}
            className="card-surface map-side-panel"
            style={{
              zIndex: 24,
              padding: '14px 16px',
            }}
          >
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
              Istilah klen: <strong>{activePuak.clanTerm}</strong> · Aksara: <strong>{activePuak.scriptLabel}</strong>
            </p>

            {activePuak.slug !== 'toba' && (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  background: 'var(--color-surface-subtle)',
                  color: 'var(--color-status-info)',
                  fontSize: '0.74rem',
                  lineHeight: 1.42,
                  fontWeight: 600,
                  marginBottom: '10px',
                }}
              >
                {locale === 'en'
                  ? `The 3D diorama currently focuses on Toba's geological basin & landmarks. Full ${activePuak.name} profiles and sites remain accessible via the region profile & list directory below.`
                  : `Diorama 3D saat ini difokuskan pada geologi & arsitektur khas Wilayah Toba. Konten lengkap Puak ${activePuak.name} tetap tersedia melalui Profil Puak & Mode Daftar di bawah.`}
              </div>
            )}

            <Link
              href={`/puak/${activePuak.slug}`}
              className="btn-primary"
              style={{ width: '100%', minHeight: '36px', fontSize: '0.78rem', borderRadius: '8px' }}
            >
              Buka Profil Puak {activePuak.name}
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
                    ? '28vh'
                    : sheetSnap === 'expanded'
                      ? '86vh'
                      : undefined,
              zIndex: 28,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              margin: mode === 'list' ? '0 auto 16px' : 0,
              maxWidth: mode === 'list' ? '1120px' : undefined,
            }}
          >
            <div style={{ padding: '12px 14px', borderBottom: '1px solid var(--color-border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                <h2 style={{ margin: 0, fontSize: '1.16rem', lineHeight: 1.25 }}>{activePlace.name}</h2>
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

              <p
                style={{
                  margin: '5px 0 9px',
                  fontSize: '0.77rem',
                  lineHeight: 1.46,
                  color: 'var(--color-text-secondary)',
                }}
              >
                {activePlace.description}
              </p>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                <Link
                  href={`/places/${activePlace.slug}`}
                  className="btn-primary"
                  style={{ minHeight: '34px', fontSize: '0.78rem', padding: '5px 12px', borderRadius: '8px' }}
                >
                  Profil Lokasi Lengkap
                </Link>
                <button
                  type="button"
                  onClick={() => setCorrectionTarget({ placeId: activePlace.id, label: activePlace.name })}
                  className="btn-secondary"
                  style={{ minHeight: '34px', fontSize: '0.78rem', padding: '5px 12px', borderRadius: '8px' }}
                >
                  <Flag size={13} aria-hidden="true" />
                  Laporkan Koreksi
                </button>
              </div>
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
                  }>,
                  emptyNode: React.ReactNode
                ) =>
                  items.length === 0 ? (
                    <p className="map-drawer-empty">{emptyNode}</p>
                  ) : (
                    items.map((item) => (
                      <div key={item.key} className="map-drawer-card">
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
                        <Link href={item.href} className="map-drawer-link">
                          {detailLabel}
                        </Link>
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
                      })),
                      <>
                        Belum ada entri marga asal langsung pada titik ini. Jelajahi{' '}
                        <Link href="/clans">Direktori Marga</Link>.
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
                      })),
                      <>
                        Belum ada entri adat terhubung ke titik ini. Lihat <Link href="/customs">Daftar Adat</Link>.
                      </>
                    );
                  case 'song':
                    return renderDrawerList(
                      placeSongs.map((s) => ({
                        key: s.slug,
                        title: s.title,
                        body: s.desc,
                        href: `/songs/${s.slug}`,
                      })),
                      <>
                        Belum ada lagu terhubung langsung ke titik ini. Lihat <Link href="/songs">Katalog Lagu</Link>.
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
                      })),
                      <>
                        Belum ada peristiwa sejarah pada titik ini. Lihat{' '}
                        <Link href="/history">Linimasa Sejarah</Link>.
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
                      })),
                      <>
                        {locale === 'en'
                          ? 'No textile entry linked directly here.'
                          : 'Belum ada entri tenun terhubung langsung ke titik ini.'}{' '}
                        <Link href="/ulos">{locale === 'en' ? 'Explore Ulos Catalog' : 'Lihat Katalog Ulos'}</Link>.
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
                      })),
                      <>
                        {locale === 'en'
                          ? 'No culinary dish linked directly here.'
                          : 'Belum ada kuliner khas terhubung langsung ke titik ini.'}{' '}
                        <Link href="/dishes">{locale === 'en' ? 'Explore Cuisine' : 'Lihat Direktori Kuliner'}</Link>.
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
                      })),
                      <>
                        {locale === 'en'
                          ? 'No curated route linked here yet.'
                          : 'Belum ada rute wisata terhubung langsung ke titik ini.'}{' '}
                        <Link href="/tourism">{locale === 'en' ? 'Explore Routes' : 'Lihat Rute Wisata'}</Link>.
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
                      })),
                      <>
                        {locale === 'en'
                          ? 'No historical figure linked here.'
                          : 'Belum ada tokoh bersejarah terhubung langsung ke titik ini.'}{' '}
                        <Link href="/figures">{locale === 'en' ? 'Explore Figures' : 'Lihat Daftar Tokoh'}</Link>.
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
                      })),
                      <>
                        {locale === 'en'
                          ? 'No traditional architecture entry linked here.'
                          : 'Belum ada rumah adat terhubung langsung ke titik ini.'}{' '}
                        <Link href="/houses">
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
          </aside>
        )}
      </section>

      {/* Mode Daftar Aksesibel Setara (F-11) & Indeks Halaman SSR */}
      <main id="main-content" className="archive-main">
        <h1 className="archive-hero-title">
          {locale === 'en'
            ? 'Explore Geography & Heritage of Six Batak Regions'
            : 'Jelajah Geografi & Budaya Enam Puak Tanah Batak'}
        </h1>
        <p className="archive-hero-lead">
          {locale === 'en'
            ? 'Every 3D map entry is fully accessible as structured, source-verified bilingual archive pages covering clans, customs, ulos, cuisine, routes, figures, architecture, and glossary.'
            : 'Seluruh isi peta 3D tersedia utuh dalam mode daftar dan halaman arsip bersumber terverifikasi di bawah ini: mencakup enam puak, marga, adat, lagu, sejarah, ulos, kuliner, wisata, tokoh, rumah adat, dan glosarium.'}
        </p>

        {/* 6 Puak Cards */}
        <section aria-labelledby="heading-puak" className="archive-section">
          <div className="archive-section-head">
            <h2 id="heading-puak" className="archive-section-title">
              Enam Puak Batak
            </h2>
            <Link href="/puak" className="archive-section-more">
              Lihat semua profil puak →
            </Link>
          </div>
          <div className="archive-grid">
            {bundle.puak.map((p) => (
              <article key={p.slug} className="archive-card">
                <div className="archive-card-eyebrow">
                  {p.kinshipSystem} · {p.scriptLabel}
                </div>
                <h3 className="archive-card-title">
                  <Link href={`/puak/${p.slug}`}>Puak {p.name}</Link>
                </h3>
                <p className="archive-card-desc">{p.summary}</p>
                <div className="archive-card-actions">
                  <button
                    type="button"
                    className="archive-btn"
                    onClick={() => {
                      selectPuak(p.slug);
                      if (mode !== 'list') window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    Fokus di Peta
                  </button>
                  <Link href={`/puak/${p.slug}`} className="archive-btn">
                    Profil Lengkap
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Daftar Hotspot Terverifikasi */}
        <section aria-labelledby="heading-places" className="archive-section">
          <div className="archive-section-head">
            <h2 id="heading-places" className="archive-section-title">
              {locale === 'en'
                ? `Geographic Hotspots (${bundle.places.length} Verified Sites)`
                : `Hotspot Geografis (${bundle.places.length} Titik Lintas 6 Puak)`}
            </h2>
          </div>
          <div className="archive-grid">
            {bundle.places.map((pl) => {
              const puakNames = pl.puakSlugs
                .map((slug) => bundle.puak.find((p) => p.slug === slug)?.name ?? slug)
                .join(', ');
              return (
                <article key={pl.slug} className="archive-card">
                  <div className="archive-card-eyebrow">
                    {pl.isCrossPuak ? 'Lintas Puak' : `Puak ${puakNames}`}
                    {pl.elevationM ? ` · ${pl.elevationM} m mdpl` : ''}
                  </div>
                  <h3 className="archive-card-title">
                    <Link href={`/places/${pl.slug}`}>{pl.name}</Link>
                  </h3>
                  <p className="archive-card-desc">{pl.description}</p>
                  <div className="archive-card-actions">
                    <button
                      type="button"
                      className="archive-btn archive-btn--primary"
                      onClick={() => {
                        selectPlace(pl.slug);
                        if (mode !== 'list') window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    >
                      Buka Panel Lokasi
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Tautan Cepat Direktori Konten */}
        <section aria-labelledby="heading-archive-links">
          <div className="archive-section-head">
            <h2 id="heading-archive-links" className="archive-section-title">
              {locale === 'en' ? 'Archive Directory & Tools' : 'Indeks Arsip & Fitur Budaya'}
            </h2>
          </div>
          <div className="archive-pill-list">
            <Link href="/clans" className="archive-pill-link">
              {locale === 'en' ? `Clans (${bundle.clans.length})` : `Direktori ${bundle.clans.length} Marga`}
            </Link>
            <Link href="/customs" className="archive-pill-link">
              {locale === 'en' ? `Customs (${bundle.customs.length})` : `Adat & Kekerabatan (${bundle.customs.length})`}
            </Link>
            <Link href="/songs" className="archive-pill-link">
              {locale === 'en' ? `Songs (${bundle.songs.length})` : `Lagu & Musik (${bundle.songs.length})`}
            </Link>
            <Link href="/history" className="archive-pill-link">
              {locale === 'en'
                ? `History (${bundle.historyEvents.length})`
                : `Sejarah & Linimasa (${bundle.historyEvents.length})`}
            </Link>
            <Link href="/ulos" className="archive-pill-link">
              {locale === 'en' ? `Ulos & Textiles (${bundle.ulos.length})` : `Ulos & Tenun (${bundle.ulos.length})`}
            </Link>
            <Link href="/dishes" className="archive-pill-link">
              {locale === 'en' ? `Cuisine (${bundle.dishes.length})` : `Kuliner Khas (${bundle.dishes.length})`}
            </Link>
            <Link href="/tourism" className="archive-pill-link">
              {locale === 'en'
                ? `Tourism Routes (${bundle.tourismRoutes.length})`
                : `Wisata & Rute (${bundle.tourismRoutes.length})`}
            </Link>
            <Link href="/figures" className="archive-pill-link">
              {locale === 'en'
                ? `Historical Figures (${bundle.figures.length})`
                : `Tokoh Penting (${bundle.figures.length})`}
            </Link>
            <Link href="/houses" className="archive-pill-link">
              {locale === 'en'
                ? `Traditional Houses (${bundle.houses.length})`
                : `Rumah Adat (${bundle.houses.length})`}
            </Link>
            <Link href="/glossary" className="archive-pill-link">
              {locale === 'en'
                ? `Glossary (${bundle.glossaryTerms.length})`
                : `Glosarium Adat (${bundle.glossaryTerms.length})`}
            </Link>
            <Link href="/script" className="archive-pill-link">
              {locale === 'en' ? 'Surat Batak Converter' : 'Konverter Surat Batak'}
            </Link>
            <Link href="/kinship" className="archive-pill-link">
              {locale === 'en' ? 'Clan Kinship Checker' : 'Cek Kekerabatan Marga'}
            </Link>
            <Link href="/quiz" className="archive-pill-link">
              {locale === 'en' ? `Cultural Quiz (${bundle.quizQuestions.length})` : `Kuis Budaya (${bundle.quizQuestions.length})`}
            </Link>
            <Link href="/gallery" className="archive-pill-link">
              {locale === 'en'
                ? `Media Gallery (${bundle.mediaGallery.length})`
                : `Galeri Berlisensi (${bundle.mediaGallery.length})`}
            </Link>
          </div>
        </section>
      </main>

      <SearchModal bundle={bundle} />
      <CorrectionModal />
    </div>
  );
}
