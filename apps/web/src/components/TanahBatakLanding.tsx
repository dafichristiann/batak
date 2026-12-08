'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import '../app/landing.css';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  Layers,
  Map as MapIcon,
  Moon,
  Music,
  ScrollText,
  Search,
  Sun,
  Users,
} from 'lucide-react';
import type { SeedBundle } from '../lib/data';
import { useMapStore } from '../lib/store';
import { GreetingPill } from './GreetingPill';
import { HeroParticleWordmark } from './HeroParticleWordmark';
import { GorgaParticlePlayground } from './GorgaParticlePlayground';
import { CulturalImage } from './CulturalImage';
import { GalleryAudioPreview } from './GalleryAudioPreview';
import { SearchModal } from './SearchModal';

const BATK_SPECIMENS: Array<{
  variant: string;
  lang: string;
  script: string;
  latin: string;
  noteId: string;
  noteEn: string;
}> = [
  {
    variant: 'Toba',
    lang: 'bbc-Batk',
    script: 'ᯖᯉᯂ᯲ ᯅᯖᯂ᯲',
    latin: 'Tanah Batak',
    noteId: 'Memakai Pangolat (U+1BF2) sebagai penutup suku kata.',
    noteEn: 'Uses Pangolat (U+1BF2) as syllable-final vowel killer.',
  },
  {
    variant: 'Karo',
    lang: 'btx-Batk',
    script: 'ᯂᯒᯭ ᯔᯩᯒ᯳ᯎ',
    latin: 'Karo Merga',
    noteId: 'Memakai Panongonan (U+1BF3) khas tradisi Surat Karo.',
    noteEn: 'Uses Panongonan (U+1BF3) characteristic of Karo script.',
  },
  {
    variant: 'Simalungun',
    lang: 'bts-Batk',
    script: 'ᯃᯅᯬᯉᯓᯬᯉ᯳',
    latin: 'Habonaron',
    noteId: 'Bentuk huruf Surat Timur & Panongonan (U+1BF3) khas Simalungun.',
    noteEn: 'Features Simalungun glyph forms and Panongonan (U+1BF3).',
  },
  {
    variant: 'Pakpak',
    lang: 'btd-Batk',
    script: 'ᯘᯮᯞᯰ ᯘᯪᯞᯪᯔ',
    latin: 'Sulang Silima',
    noteId: 'Struktur kekerabatan lima unsur masyarakat Pakpak-Dairi.',
    noteEn: 'Fivefold kinship harmony of Pakpak-Dairi.',
  },
  {
    variant: 'Mandailing',
    lang: 'btm-Batk',
    script: 'ᯄ᯦ᯩᯄ᯦ᯩᯒᯅᯖᯊ᯲',
    latin: 'Kekerabatan',
    noteId: 'Memakai tanda Tompi (U+1BE6) untuk membedakan bunyi konsonan k.',
    noteEn: 'Uses Tompi diacritic (U+1BE6) to mark the k consonant sound.',
  },
];

function formatLicenseLabel(raw: string, lang: 'id' | 'en'): string {
  switch (raw.toLowerCase()) {
    case 'cc_by_sa':
      return 'CC BY-SA 4.0';
    case 'cc_by':
      return 'CC BY 4.0';
    case 'public_domain':
      return lang === 'en' ? 'Public Domain' : 'Domain Publik';
    case 'written_permission':
      return lang === 'en' ? 'Written Permission' : 'Izin Tertulis';
    case 'own':
      return lang === 'en' ? 'EBT Archive' : 'Arsip EBT';
    default:
      return raw.toUpperCase();
  }
}

export function TanahBatakLanding({
  bundleId,
  bundleEn,
  initialLang = 'id',
}: {
  bundleId: SeedBundle;
  bundleEn: SeedBundle;
  initialLang?: 'id' | 'en';
}) {
  const [lang, setLang] = useState<'id' | 'en'>(initialLang);
  const [darkMode, setDarkMode] = useState(false);
  const [galleryMode, setGalleryMode] = useState<'puak' | 'media' | 'heritage'>('puak');
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeBatkIdx, setActiveBatkIdx] = useState(0);
  const [activePillar, setActivePillar] = useState<number>(0);
  const [mapStageMode, setMapStageMode] = useState<'3d' | '2d' | 'list'>('3d');
  const [triadNode, setTriadNode] = useState<number>(0);
  const [pathMode, setPathMode] = useState<'map' | 'archive'>('map');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [navHidden, setNavHidden] = useState(false);

  const setSearchOpen = useMapStore((s) => s.setSearchOpen);

  // Draggable selection subtitle state
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDraggingSub, setIsDraggingSub] = useState(false);
  const [dragNote, setDragNote] = useState<string | null>(null);
  const dragOriginRef = useRef<{ sx: number; sy: number; moved: boolean } | null>(null);

  const landingRef = useRef<HTMLDivElement | null>(null);
  const topbarRef = useRef<HTMLElement | null>(null);
  const carouselGridRef = useRef<HTMLDivElement | null>(null);
  const [openNavMenu, setOpenNavMenu] = useState<'none' | 'catalog' | 'tools'>('none');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenNavMenu('none');
    };
    const onPointerDown = (e: PointerEvent) => {
      if (topbarRef.current && !topbarRef.current.contains(e.target as Node)) {
        setOpenNavMenu('none');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  const bundle = lang === 'en' ? bundleEn : bundleId;
  const counts = bundle.entityCounts;
  const puakCount = counts?.puak ?? bundle.puak.length;
  const placesCount = counts?.places ?? bundle.places.length;
  const clansCount = counts?.clans ?? bundle.clans.length;
  const songsCount = counts?.songs ?? bundle.songs.length;
  const mediaCount = counts?.mediaGallery ?? bundle.mediaGallery.length;
  const quizCount = counts?.quizQuestions ?? Math.max(6, bundle.quizQuestions.length);

  const themeHydratedRef = useRef(false);

  // Hydrate saved theme preference on mount
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('tanah_batak_theme');
      if (savedTheme === 'dark') setDarkMode(true);
    } catch {
      // ignore storage errors
    } finally {
      themeHydratedRef.current = true;
    }
  }, []);

  // Sync theme only after hydration so navigating from dark-mode subpages never flashes light
  useEffect(() => {
    if (!themeHydratedRef.current) return;
    const nextTheme = darkMode ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', nextTheme);
    try {
      window.localStorage.setItem('tanah_batak_theme', nextTheme);
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Sync language to document + storage + URL query
  useEffect(() => {
    document.documentElement.setAttribute('lang', lang);
    try {
      window.localStorage.setItem('tanah_batak_lang', lang);
    } catch {
      // ignore storage errors
    }
    const url = new URL(window.location.href);
    if (lang === 'en') url.searchParams.set('lang', 'en');
    else url.searchParams.delete('lang');
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }, [lang]);

  useEffect(() => {
    let lastY = window.scrollY;
    let frameId = 0;
    const onScroll = () => {
      if (frameId) return;
      frameId = window.requestAnimationFrame(() => {
        frameId = 0;
        const y = window.scrollY;
        if (y > 140 && y > lastY + 8) {
          setNavHidden(true);
        } else if (y < lastY - 6 || y < 100) {
          setNavHidden(false);
        }
        lastY = y;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  // Build 6 showcase slides from real 6 Puak + verified regional photos
  const gallerySlides = useMemo(() => {
    return bundle.puak.map((p, idx) => {
      const media = bundle.mediaGallery.find((m) => m.puakSlug === p.slug) ?? bundle.mediaGallery[idx % bundle.mediaGallery.length];
      const placeCount =
        counts?.puakSiteCounts?.[p.slug] ?? bundle.places.filter((pl) => pl.puakSlugs.includes(p.slug)).length;
      const accent = darkMode ? p.colorDarkHex : p.colorLightHex;
      return {
        slug: p.slug,
        name: p.name,
        accent,
        clanTerm: p.clanTerm,
        kinshipSystem: p.kinshipSystem,
        scriptLabel: p.scriptLabel,
        summary: p.summary,
        placeCount,
        license: p.imageLicense ? p.imageLicense : formatLicenseLabel(media?.licenseType ?? 'cc_by_sa', lang),
        palette: media?.accentPalette ?? [p.colorLightHex, '#C89B3C', '#235E6E'],
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt ?? `Puak ${p.name}`,
        specimen: BATK_SPECIMENS.find((b) => b.variant.toLowerCase() === p.slug) ?? BATK_SPECIMENS[0],
      };
    });
  }, [bundle, counts, darkMode, lang]);

  // Curated Houses + Ulos cards using updated regional photos
  const heritageShowcase = useMemo(() => {
    const houseItems = bundle.houses.slice(0, 3).map((h) => ({
      key: `house-${h.slug}`,
      kind: lang === 'en' ? 'Traditional House' : 'Rumah Adat',
      puakSlug: h.puakSlug,
      title: h.name,
      subtitle: h.architectureStyle,
      desc: h.description,
      imageUrl: h.imageUrl,
      imageAlt: h.imageAlt ?? h.name,
      license: h.imageLicense ?? 'CC BY-SA 4.0',
      href: `/houses/${h.slug}`,
    }));
    const ulosItems = bundle.ulos.slice(0, 3).map((u) => ({
      key: `ulos-${u.slug}`,
      kind: u.localTerm,
      puakSlug: u.puakSlug,
      title: u.title,
      subtitle: u.motif,
      desc: u.meaning,
      imageUrl: u.imageUrl,
      imageAlt: u.imageAlt ?? u.title,
      license: u.imageLicense ?? 'CC BY-SA 4.0',
      href: `/ulos/${u.slug}`,
    }));
    return [...houseItems, ...ulosItems];
  }, [bundle.houses, bundle.ulos, lang]);

  const selectSlide = (nextIdx: number) => {
    setActiveSlide(nextIdx);
    const grid = carouselGridRef.current;
    const card = grid?.children[nextIdx] as HTMLElement | undefined;
    if (grid && card && grid.scrollWidth > grid.clientWidth + 4) {
      grid.scrollTo({
        left: Math.max(0, card.offsetLeft - (grid.clientWidth - card.clientWidth) / 2),
        behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      });
    }
  };
  const prevSlide = () => selectSlide((activeSlide - 1 + gallerySlides.length) % gallerySlides.length);
  const nextSlide = () => selectSlide((activeSlide + 1) % gallerySlides.length);

  const featuredPlaces = useMemo(() => {
    const wanted = ['pusuk-buhit', 'desa-lingga', 'pematang-purba'];
    return wanted
      .map((slug) => bundle.places.find((pl) => pl.slug === slug))
      .filter((pl): pl is NonNullable<typeof pl> => Boolean(pl));
  }, [bundle.places]);

  const qs = lang === 'en' ? '?lang=en' : '';

  const categories = [
    { href: `/clans${qs}`, label: lang === 'en' ? 'Clans' : 'Marga', count: clansCount },
    { href: `/customs${qs}`, label: lang === 'en' ? 'Customs' : 'Adat', count: counts?.customs ?? bundle.customs.length },
    { href: `/songs${qs}`, label: lang === 'en' ? 'Songs' : 'Lagu', count: songsCount },
    { href: `/history${qs}`, label: lang === 'en' ? 'History' : 'Sejarah', count: counts?.historyEvents ?? bundle.historyEvents.length },
    { href: `/ulos${qs}`, label: 'Ulos', count: counts?.ulos ?? bundle.ulos.length },
    { href: `/dishes${qs}`, label: lang === 'en' ? 'Cuisine' : 'Kuliner', count: counts?.dishes ?? bundle.dishes.length },
    { href: `/tourism${qs}`, label: lang === 'en' ? 'Tourism' : 'Wisata', count: counts?.tourismRoutes ?? bundle.tourismRoutes.length },
    { href: `/figures${qs}`, label: lang === 'en' ? 'Figures' : 'Tokoh', count: counts?.figures ?? bundle.figures.length },
    { href: `/houses${qs}`, label: lang === 'en' ? 'Houses' : 'Rumah Adat', count: counts?.houses ?? bundle.houses.length },
  ];

  const pillars = [
    {
      num: '01',
      kicker: lang === 'en' ? 'GATEWAY 01 · GEOSPATIAL' : 'GERBANG 01 · GEOSPASIAL',
      shortLabel: lang === 'en' ? '3D Caldera Map' : 'Peta 3D Kaldera',
      shortMeta: lang === 'en' ? `${puakCount} Regions · ${placesCount} Sites` : `${puakCount} Puak · ${placesCount} Situs`,
      title: lang === 'en' ? '3D Caldera & 6 Puak Map' : 'Peta 3D Kaldera & 6 Puak',
      subtitle:
        lang === 'en'
          ? 'Explore North Sumatra relief, 23 heritage sites, and guided tours.'
          : 'Jelajahi relief Sumatera Utara, 23 situs budaya, dan tur terpandu.',
      description:
        lang === 'en'
          ? 'Switch seamlessly between 3D diorama mode, 2D top-down view, and an accessible directory list with full keyboard navigation.'
          : 'Berpindah mulus antara peta diorama 3D, tampilan 2D datar, dan mode daftar aksesibel dengan kontrol penuh keyboard tanpa wajib drag.',
      features:
        lang === 'en'
          ? [
              { label: '3D & 2D Diorama', detail: 'Terrain caldera relief + lightweight flat view' },
              { label: '23 Sites & 6 Puak', detail: 'Geotagged landmarks from Karo to Mandailing' },
              { label: '3 Guided Tours', detail: 'Curated trails for history, geology & clans' },
              { label: 'Accessible List Mode', detail: 'Keyboard-first controls without mouse drag' },
            ]
          : [
              { label: 'Diorama 3D & 2D Datar', detail: 'Relief kaldera interaktif + mode ringan bebas lag' },
              { label: '23 Situs & Batas 6 Puak', detail: 'Koordinat asli lintas Karo hingga Mandailing' },
              { label: '3 Tur Terpandu', detail: 'Rute tematik sejarah, geologi kaldera & marga' },
              { label: 'Mode Daftar Aksesibel', detail: 'Navigasi penuh keyboard tanpa wajib drag' },
            ],
      href: `/peta${qs}`,
      cta: lang === 'en' ? 'Open 3D Map' : 'Buka Peta 3D',
      secondaryHref: `/puak${qs}`,
      secondaryCta: lang === 'en' ? '6 Puak Directory' : 'Direktori 6 Puak',
    },
    {
      num: '02',
      kicker: lang === 'en' ? 'GATEWAY 02 · SCRIPT & KINSHIP' : 'GERBANG 02 · AKSARA & TUTUR',
      shortLabel: lang === 'en' ? 'Script & Kinship' : 'Surat Batak & Tutur',
      shortMeta: lang === 'en' ? '5 scripts · 41+ clans' : '5 varian · 41+ marga',
      title: lang === 'en' ? 'Surat Batak & Kinship' : 'Surat Batak & Kekerabatan',
      subtitle:
        lang === 'en'
          ? 'Five regional script variants and Dalihan Na Tolu clan lineages.'
          : 'Lima varian aksara daerah dan kalkulator tutur Dalihan Na Tolu.',
      description:
        lang === 'en'
          ? 'Transliterate Latin text into logical-order Unicode Batak script (U+1BC0–U+1BFF) and trace kinship terms across 41+ clans.'
          : 'Konversi teks Latin ke Surat Batak Unicode (U+1BC0–U+1BFF) beserta Pangolat/Panongonan/Tompi, serta cek hubungan tutur antar marga.',
      features:
        lang === 'en'
          ? [
              { label: '5 Regional Scripts', detail: 'Toba, Karo, Simalungun, Pakpak & Mandailing' },
              { label: 'Unicode + BCP-47', detail: 'Authentic Pangolat, Panongonan & Tompi rules' },
              { label: '41+ Marga Lineage', detail: 'Origin sites, clan roots & ancestral branches' },
              { label: 'Kinship Calculator', detail: 'Check Hula-hula, Dongan Tubu & Boru ties' },
            ]
          : [
              { label: '5 Varian Aksara', detail: 'Toba, Karo, Simalungun, Pakpak, dan Mandailing' },
              { label: 'Unicode + Tag BCP-47', detail: 'Aturan Pangolat, Panongonan & Tompi presisi' },
              { label: 'Silsilah 41+ Marga', detail: 'Telusuri tarombo, induk marga & wilayah asal' },
              { label: 'Cek Tutur Adat', detail: 'Hitung relasi Hula-hula, Dongan Tubu & Boru' },
            ],
      href: `/script${qs}`,
      cta: lang === 'en' ? 'Try Script Converter' : 'Coba Konverter Aksara',
      secondaryHref: `/kinship${qs}`,
      secondaryCta: lang === 'en' ? 'Kinship Checker' : 'Cek Tutur Marga',
    },
    {
      num: '03',
      kicker: lang === 'en' ? 'GATEWAY 03 · ARCHIVE & GALLERY' : 'GERBANG 03 · ARSIP & GALERI',
      shortLabel: lang === 'en' ? 'Archive & Gallery' : 'Ensiklopedia & Galeri',
      shortMeta: 'Ulos · Ruma · Gondang',
      title: lang === 'en' ? 'Cultural Archive & Gallery' : 'Ensiklopedia & Galeri Budaya',
      subtitle:
        lang === 'en'
          ? 'Verified entries for Ulos, traditional houses, cuisine, and folk songs.'
          : 'Arsip terkurasi untuk Ulos, rumah adat, kuliner, dan lagu daerah.',
      description:
        lang === 'en'
          ? 'Every media card and cultural profile carries explicit licensing, regional context, and sensitivity notices for sacred traditions.'
          : 'Setiap profil budaya dan kartu galeri mencantumkan atribusi sumber, status lisensi terbuka, serta penandaan adat sakral yang jelas.',
      features:
        lang === 'en'
          ? [
              { label: 'Ulos & Weaving Craft', detail: 'Ragi Hotang, Ragidup, Sadum to Beka Buluh' },
              { label: '6 Puak Architecture', detail: 'Ruma Bolon, Siwaluh Jabu & Bagas Godang' },
              { label: 'Songs, Dishes & Figures', detail: 'Full lyrics, gondang audio & heritage recipes' },
              { label: 'Open Licenses & Ethics', detail: 'Source attribution & sacred heritage notices' },
            ]
          : [
              { label: 'Filosofi Ulos & Tenun', detail: 'Ragi Hotang, Ragidup, Sadum hingga Beka Buluh' },
              { label: 'Rumah Adat 6 Puak', detail: 'Ruma Bolon, Siwaluh Jabu & Bagas Godang' },
              { label: 'Kuliner, Tokoh & Lagu', detail: 'Lirik lengkap, audio gondang & resep daerah' },
              { label: 'Lisensi & Etika Adat', detail: 'Atribusi sumber terbuka & penanda konten sakral' },
            ],
      href: `/gallery${qs}`,
      cta: lang === 'en' ? 'Explore Gallery' : 'Jelajahi Galeri',
      secondaryHref: `/arsip${qs}`,
      secondaryCta: lang === 'en' ? 'Full Archive Index' : 'Buka Indeks Arsip',
    },
  ];

  const dalihanNodes = [
    {
      role: 'Hula-hula',
      maxim: 'Somba marhula-hula',
      note:
        lang === 'en'
          ? 'Wife-giving lineage respected as a source of blessing, counsel, and ceremonial honor.'
          : 'Pihak pemberi istri yang dihormati sebagai sumber pasupasu (berkat) dan penasihat adat.',
    },
    {
      role: 'Dongan Tubu',
      maxim: 'Manat mardongan tubu',
      note:
        lang === 'en'
          ? 'Patrilineal clan kin bound by prudence, mutual counsel, and shared ceremonial duty.'
          : 'Sesama semarga yang menjaga keharmonisan, musyawarah, dan tanggung jawab adat bersama.',
    },
    {
      role: 'Boru',
      maxim: 'Elek marboru',
      note:
        lang === 'en'
          ? 'Wife-receiving lineage embraced with affection and entrusted as the ceremonial organizers.'
          : 'Pihak penerima putri yang dikasihi sekaligus menjadi tulang punggung pelaksanaan pesta adat.',
    },
  ];

  const mapModePreviews: Record<'3d' | '2d' | 'list', { badge: string; desc: string }> = {
    '3d': {
      badge: lang === 'en' ? 'Caldera Relief + Boat Explorer' : 'Relief Kaldera + Penjelajah Perahu',
      desc:
        lang === 'en'
          ? 'Orbit Lake Toba elevation, trigger cinematic camera flies, or sail across Samosir landmarks.'
          : 'Putar topografi Danau Toba, aktifkan kamera sinematik, atau jelajahi tepian Samosir.',
    },
    '2d': {
      badge: lang === 'en' ? 'Clean Top-Down Map View' : 'Peta Datar Ringan Bebas WebGL',
      desc:
        lang === 'en'
          ? 'Fast vector boundary view covering all 6 Puak territories without GPU load.'
          : 'Tampilan wilayah 6 Puak yang ringan, responsif, dan cepat di perangkat apa pun.',
    },
    list: {
      badge: lang === 'en' ? '23 Indexed Site Cards' : 'Direktori 23 Situs Terstruktur',
      desc:
        lang === 'en'
          ? 'Screen-reader friendly list with coordinates, categories, and direct site profile links.'
          : 'Daftar aksesibel ramah pembaca layar lengkap dengan koordinat & tautan profil situs.',
    },
  };

  const faqs = [
    {
      id: '01',
      frame: lang === 'en' ? 'about-platform.frame' : 'tentang-platform.frame',
      q: lang === 'en' ? 'What is the Tanah Batak platform?' : 'Apa itu platform arsip Tanah Batak?',
      a:
        lang === 'en'
          ? 'Tanah Batak is an educational archive and interactive 3D map documenting the six Batak groups (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing), 23 geographic sites, and 41+ clans with verified cultural references.'
          : 'Tanah Batak adalah platform edukasi dan peta 3D interaktif yang merangkum warisan enam puak Batak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing), 23 situs geografis, serta 41+ marga dengan rujukan budaya terstruktur.',
    },
    {
      id: '02',
      frame: lang === 'en' ? 'six-puak.frame' : 'enam-puak.frame',
      q: lang === 'en' ? 'How are the 6 Batak Puak organized?' : 'Bagaimana pembagian 6 Puak di sini?',
      a:
        lang === 'en'
          ? 'Each puak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing) has its own kinship terminology, architectural heritage, Ulos/textile tradition, script variant, and color-coded geographic territory.'
          : 'Setiap puak memiliki halaman profil khusus yang memuat istilah marga/merga, sistem kekerabatan (seperti Dalihan Na Tolu, Rakut Sitelu, atau Sulang Silima), varian Surat Batak, rumah adat, hingga titik geografisnya di peta.',
    },
    {
      id: '03',
      frame: lang === 'en' ? 'surat-batak.frame' : 'surat-batak.frame',
      q: lang === 'en' ? 'Does the Surat Batak tool support all 5 variants?' : 'Apakah Surat Batak mendukung 5 varian daerah?',
      a:
        lang === 'en'
          ? 'Yes. The converter supports Toba, Karo, Simalungun, Pakpak, and Mandailing using Unicode U+1BC0–U+1BFF with Noto Sans Batak and proper Pangolat, Panongonan, and Tompi rules.'
          : 'Ya. Halaman Surat Batak mendukung varian Toba, Karo, Simalungun, Pakpak, dan Mandailing memakai blok Unicode U+1BC0–U+1BFF, font Noto Sans Batak, serta pemisahan Pangolat (U+1BF2), Panongonan (U+1BF3), dan Tompi (U+1BE6).',
    },
    {
      id: '04',
      frame: lang === 'en' ? 'map-accessibility.frame' : 'aksesibilitas-peta.frame',
      q: lang === 'en' ? 'Can I explore without dragging the 3D map?' : 'Bisakah menjelajah peta tanpa drag mouse atau WebGL?',
      a:
        lang === 'en'
          ? 'Yes. Every map action has keyboard-accessible zoom, compass, pan controls, a 2D flat mode, and a complete structured List Mode plus individual SSR pages for every site and category.'
          : 'Bisa. Peta dilengkapi kontrol non-drag (zoom, kompas, geser, toggle 2D/3D), Mode Daftar terstruktur, serta halaman SSR terpisah untuk setiap lokasi dan kategori sehingga nyaman di keyboard maupun pembaca layar.',
    },
    {
      id: '05',
      frame: lang === 'en' ? 'gallery-licenses.frame' : 'lisensi-galeri.frame',
      q: lang === 'en' ? 'How are gallery media and cultural sources attributed?' : 'Bagaimana atribusi sumber dan lisensi pada Galeri?',
      a:
        lang === 'en'
          ? 'Every card in the Licensed Cultural Media Gallery states its license classification (Public Domain, CC BY/BY-SA, Written Permission, or internal EBT audio study) and links to the related heritage site.'
          : 'Setiap entri di Galeri Budaya Berlisensi mencantumkan klasifikasi lisensi secara eksplisit (Public Domain, CC BY/BY-SA, Izin Tertulis, atau studi EBT internal) beserta atribusi dan tautan ke situs terkait.',
    },
  ];

  // Pointer drag handlers for subtitle selection box
  const onSubPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a, button')) return;
    setIsDraggingSub(true);
    dragOriginRef.current = { sx: e.clientX, sy: e.clientY, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const onSubPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    if (!origin) return;
    const dx = Math.max(-140, Math.min(140, e.clientX - origin.sx));
    const dy = Math.max(-80, Math.min(80, e.clientY - origin.sy));
    if (Math.abs(dx) + Math.abs(dy) > 4) origin.moved = true;
    setDragOffset({ x: dx, y: dy });
  };

  const onSubPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const origin = dragOriginRef.current;
    dragOriginRef.current = null;
    setIsDraggingSub(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (origin?.moved) {
      setDragNote(
        lang === 'en'
          ? 'Coordinate frame locked back to Lake Toba archive.'
          : 'Bingkai dikembalikan ke titik arsip Kaldera Toba.',
      );
      window.setTimeout(() => setDragNote(null), 2200);
    }
    setDragOffset({ x: 0, y: 0 });
  };

  const handleBackToTop = () => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  // One-shot IntersectionObserver scroll reveals (skipped if reduced-motion or unsupported)
  useEffect(() => {
    const root = landingRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const selector = [
      '.tb-sec-head',
      '.tb-carousel-stage',
      '.tb-bento',
      '.tb-thread-card',
      '.tb-pillars-track',
      '.tb-spotlight-box',
      '.tb-window',
      '.tb-places-row',
      '.tb-sources-strip',
      '.tb-lever-card',
      '.tb-faq-list',
      '.tb-dropfun-card',
    ].join(', ');

    const targets = Array.from(root.querySelectorAll<HTMLElement>(selector));
    if (targets.length === 0) return;

    const foldCutoff = window.innerHeight * 0.96;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-visible', 'true');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -48px 0px' },
    );

    for (const el of targets) {
      el.setAttribute('data-reveal', 'true');
      const rect = el.getBoundingClientRect();
      if (rect.top <= foldCutoff) {
        el.setAttribute('data-visible', 'true');
      } else {
        observer.observe(el);
      }
    }

    root.setAttribute('data-reveal-ready', 'true');

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={landingRef} className="tb-landing">
      {/* Subtle archival background */}
      <div className="tb-atmosphere" aria-hidden="true" />
      <div className="tb-ulos-grid" aria-hidden="true" />

      {/* Global Search Modal (Ctrl+K or Topbar Search button) */}
      <SearchModal bundle={bundle} navigateOnFlyTo lang={lang} />

      {/* Floating Pill Topbar (Unified with SiteHeader, NO top ruler bar) */}
      <header ref={topbarRef} className={`tb-topbar ${navHidden ? 'tb-topbar--hidden' : ''}`}>
        <GreetingPill lang={lang} />

        <nav aria-label={lang === 'en' ? 'Landing Navigation' : 'Navigasi Halaman Utama'} className="tb-pill tb-nav-pill">
          <a href="#top" className="tb-nav-link" onClick={() => setOpenNavMenu('none')}>
            {lang === 'en' ? 'Home' : 'Beranda'}
          </a>
          <Link href={`/arsip${qs}`} className="tb-nav-link" onClick={() => setOpenNavMenu('none')}>
            {lang === 'en' ? 'Directory' : 'Arsip'}
          </Link>

          <div className="tb-nav-dropdown-wrap">
            <button
              type="button"
              aria-expanded={openNavMenu === 'catalog'}
              aria-haspopup="menu"
              onClick={() => setOpenNavMenu((cur) => (cur === 'catalog' ? 'none' : 'catalog'))}
              className={`tb-nav-link tb-nav-trigger ${openNavMenu === 'catalog' ? 'is-open' : ''}`}
            >
              <span>{lang === 'en' ? 'Catalogs' : 'Katalog'}</span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            {openNavMenu === 'catalog' && (
              <div role="menu" className="tb-nav-popover tb-nav-popover--grid">
                {[
                  { href: `/puak${qs}`, label: lang === 'en' ? '6 Regions' : '6 Puak' },
                  { href: `/gallery${qs}`, label: lang === 'en' ? 'Gallery' : 'Galeri' },
                  { href: `/clans${qs}`, label: lang === 'en' ? 'Clans (Marga)' : 'Marga' },
                  { href: `/customs${qs}`, label: lang === 'en' ? 'Customs' : 'Adat' },
                  { href: `/houses${qs}`, label: lang === 'en' ? 'Houses' : 'Rumah Adat' },
                  { href: `/ulos${qs}`, label: lang === 'en' ? 'Ulos Textiles' : 'Ulos & Tenun' },
                  { href: `/dishes${qs}`, label: lang === 'en' ? 'Cuisine' : 'Kuliner' },
                  { href: `/songs${qs}`, label: lang === 'en' ? 'Songs' : 'Lagu' },
                  { href: `/history${qs}`, label: lang === 'en' ? 'History' : 'Sejarah' },
                  { href: `/figures${qs}`, label: lang === 'en' ? 'Figures' : 'Tokoh' },
                  { href: `/tourism${qs}`, label: lang === 'en' ? 'Tourism' : 'Wisata' },
                  { href: `/glossary${qs}`, label: lang === 'en' ? 'Glossary' : 'Glosarium' },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpenNavMenu('none')}
                    className="tb-nav-menu-item"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="tb-nav-dropdown-wrap">
            <button
              type="button"
              aria-expanded={openNavMenu === 'tools'}
              aria-haspopup="menu"
              onClick={() => setOpenNavMenu((cur) => (cur === 'tools' ? 'none' : 'tools'))}
              className={`tb-nav-link tb-nav-trigger ${openNavMenu === 'tools' ? 'is-open' : ''}`}
            >
              <span>{lang === 'en' ? 'Tools' : 'Alat'}</span>
              <ChevronDown size={13} aria-hidden="true" />
            </button>
            {openNavMenu === 'tools' && (
              <div role="menu" className="tb-nav-popover">
                {[
                  { href: `/script${qs}`, label: 'Surat Batak' },
                  { href: `/kinship${qs}`, label: lang === 'en' ? 'Kinship' : 'Kekerabatan' },
                  { href: `/quiz${qs}`, label: lang === 'en' ? 'Quiz' : 'Kuis' },
                ].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    role="menuitem"
                    onClick={() => setOpenNavMenu('none')}
                    className="tb-nav-menu-item"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link href={`/profil${qs}`} className="tb-nav-link" onClick={() => setOpenNavMenu('none')}>
            {lang === 'en' ? 'Profile' : 'Profil'}
          </Link>
        </nav>

        <div className="tb-pill tb-utility-pill">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="tb-util-btn"
            aria-label={lang === 'en' ? 'Open global search (Ctrl+K)' : 'Buka pencarian global (Ctrl+K)'}
            title="Ctrl+K"
          >
            <Search size={14} aria-hidden="true" />
            <span className="tb-util-search-label">{lang === 'en' ? 'Search' : 'Cari'}</span>
          </button>
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'id' ? 'en' : 'id'))}
            className="tb-util-btn tb-util-icon-btn"
            aria-label={lang === 'en' ? 'Switch to Indonesian' : 'Ganti ke Bahasa Inggris'}
            title={lang.toUpperCase()}
          >
            <Globe size={15} aria-hidden="true" />
          </button>
          <span className="tb-pill-sep" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="tb-util-btn tb-util-icon-btn"
            aria-label={
              darkMode
                ? lang === 'en'
                  ? 'Switch to Light Mode'
                  : 'Ganti ke Mode Terang'
                : lang === 'en'
                  ? 'Switch to Dark Mode'
                  : 'Ganti ke Mode Gelap'
            }
          >
            {darkMode ? <Sun size={15} aria-hidden="true" /> : <Moon size={15} aria-hidden="true" />}
          </button>
          <Link href={`/peta${qs}`} className="tb-nav-cta">
            {lang === 'en' ? '3D Map' : 'Peta 3D'}
          </Link>
        </div>
      </header>

      <main id="main-content">
        {/* 1. HERO CANVAS */}
        <section id="top" className="tb-hero" aria-label="Tanah Batak Hero">
          <div className="tb-hero-col">
            {/* Centerpiece Interactive Particle Wordmark: TANAH BATAK */}
            <HeroParticleWordmark darkMode={darkMode} />

            <p className="tb-hero-eyebrow">
              {lang === 'en'
                ? 'Geography, Kinship, Script & Living Heritage ✦'
                : 'Geografi, Kekerabatan, Aksara & Warisan Hidup ✦'}
            </p>

            {/* Draggable Selection Subtitle */}
            <div
              className={`tb-hero-sub ${isDraggingSub ? 'is-dragging' : ''}`}
              style={{
                transform: `translate(${dragOffset.x}px, ${dragOffset.y}px)`,
                transition: isDraggingSub ? 'none' : 'transform 480ms var(--ease-out)',
              }}
              onPointerDown={onSubPointerDown}
              onPointerMove={onSubPointerMove}
              onPointerUp={onSubPointerUp}
            >
              <span className="tb-sub-tag">
                {isDraggingSub
                  ? `dx: ${Math.round(dragOffset.x)}, dy: ${Math.round(dragOffset.y)}`
                  : lang === 'en'
                    ? 'archival frame'
                    : 'bingkai arsip'}
              </span>
              <p className="tb-sub-text">
                {lang === 'en'
                  ? 'Explore Lake Toba in interactive 3D, trace 41+ ancestral clans, read Surat Batak in 5 regional variants, and browse curated Ulos & architectural archives.'
                  : 'Jelajahi Kaldera Danau Toba secara interaktif, telusuri silsilah 41+ marga, pelajari Surat Batak 5 varian, dan buka arsip Ulos hingga rumah adat.'}
              </p>
              <span className="tb-sub-handles" aria-hidden="true">
                <b />
                <b />
                <b />
                <b />
              </span>
            </div>
            {dragNote && (
              <div role="status" className="tb-drag-toast">
                {dragNote}
              </div>
            )}

            <div className="tb-hero-ctas">
              <Link href={`/peta${qs}`} className="btn-primary tb-cta-main">
                <MapIcon size={17} aria-hidden="true" />
                <span>{lang === 'en' ? 'Enter 3D Map' : 'Masuk ke Peta 3D'}</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <a href="#galeri" className="btn-secondary tb-cta-ghost">
                {lang === 'en' ? 'Browse Puak & Gallery' : 'Lihat Galeri 6 Puak'}
              </a>
            </div>
          </div>
        </section>

        {/* 2. GALERI & SHOWCASE CAROUSEL */}
        <section id="galeri" className="tb-showcase" aria-labelledby="tb-galeri-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head tb-sec-head--center">
              <span className="tb-eyebrow">
                {lang === 'en' ? '6 Puak & Cultural Gallery' : 'Galeri 6 Puak & Warisan Budaya'}
              </span>
              <h2 id="tb-galeri-heading" className="tb-section-title">
                {lang === 'en'
                  ? 'Six regions and curated visual heritage'
                  : 'Enam puak dan arsip visual terkurasi'}
              </h2>

              {/* Gallery Mode Switcher */}
              <div className="tb-gallery-tabs" role="tablist" aria-label={lang === 'en' ? 'Gallery category' : 'Kategori galeri'}>
                <button
                  type="button"
                  role="tab"
                  id="gal-tab-puak"
                  aria-selected={galleryMode === 'puak'}
                  aria-controls="gal-panel"
                  onClick={() => setGalleryMode('puak')}
                  className={`tb-gal-tab ${galleryMode === 'puak' ? 'is-active' : ''}`}
                >
                  {lang === 'en' ? '6 Batak Puak' : '6 Puak Batak'}
                </button>
                <button
                  type="button"
                  role="tab"
                  id="gal-tab-media"
                  aria-selected={galleryMode === 'media'}
                  aria-controls="gal-panel"
                  onClick={() => setGalleryMode('media')}
                  className={`tb-gal-tab ${galleryMode === 'media' ? 'is-active' : ''}`}
                >
                  {lang === 'en' ? `Media & Audio (${mediaCount})` : `Galeri Foto & Audio (${mediaCount})`}
                </button>
                <button
                  type="button"
                  role="tab"
                  id="gal-tab-heritage"
                  aria-selected={galleryMode === 'heritage'}
                  aria-controls="gal-panel"
                  onClick={() => setGalleryMode('heritage')}
                  className={`tb-gal-tab ${galleryMode === 'heritage' ? 'is-active' : ''}`}
                >
                  {lang === 'en' ? 'Houses & Ulos' : 'Rumah Adat & Ulos'}
                </button>
              </div>
            </div>

            <div
              id="gal-panel"
              role="tabpanel"
              aria-labelledby={`gal-tab-${galleryMode}`}
              key={galleryMode}
              className="tb-gallery-panel"
            >
            {galleryMode === 'puak' && (
              <div className="tb-carousel-stage">
                <div ref={carouselGridRef} className="tb-carousel-grid">
                  {gallerySlides.map((slide, idx) => {
                    const isActive = idx === activeSlide;
                    const siteLabel =
                      lang === 'en'
                        ? `${slide.placeCount} ${slide.placeCount === 1 ? 'site' : 'sites'}`
                        : `${slide.placeCount} situs`;
                    return (
                      <article
                        key={slide.slug}
                        className={`tb-slide-card ${isActive ? 'is-active' : ''}`}
                        style={{ '--slide-accent': slide.accent } as React.CSSProperties}
                      >
                        {isActive && (
                          <>
                            <span className="tb-slide-slug">{slide.slug}</span>
                            <i className="tb-h tl" aria-hidden="true" />
                            <i className="tb-h tr" aria-hidden="true" />
                            <i className="tb-h bl" aria-hidden="true" />
                            <i className="tb-h br" aria-hidden="true" />
                          </>
                        )}

                        <div
                          className="tb-slide-art"
                          style={
                            slide.imageUrl
                              ? {
                                  backgroundImage: `linear-gradient(180deg, rgba(16, 14, 12, 0.56) 0%, rgba(16, 14, 12, 0.38) 45%, rgba(16, 14, 12, 0.88) 100%), url(${slide.imageUrl})`,
                                  backgroundSize: 'cover',
                                  backgroundPosition: 'center',
                                }
                              : {
                                  background: `linear-gradient(135deg, ${slide.palette[0]} 0%, ${slide.palette[1] ?? slide.accent} 58%, ${slide.palette[2] ?? '#235E6E'} 100%)`,
                                }
                          }
                        >
                          <div className="tb-slide-art-top">
                            <span className="tb-slide-puak-pill">Puak {slide.name}</span>
                            <Link
                              href={`/puak/${slide.slug}${qs}`}
                              className="tb-slide-jump"
                              aria-label={lang === 'en' ? `Open Puak ${slide.name} profile` : `Buka profil Puak ${slide.name}`}
                            >
                              <ArrowUpRight size={16} aria-hidden="true" />
                            </Link>
                          </div>

                          <div className="tb-slide-art-center">
                            <span lang={slide.specimen.lang} className="tb-slide-batk">
                              {slide.specimen.script}
                            </span>
                            <span className="tb-slide-highlight">{slide.kinshipSystem}</span>
                          </div>

                          <div className="tb-slide-art-foot">
                            <span>{siteLabel}</span>
                            <span>{slide.license}</span>
                          </div>
                        </div>

                        <div className="tb-slide-body">
                          <div className="tb-slide-head">
                            <h3>Puak {slide.name}</h3>
                            <span className="tb-slide-meta">{slide.clanTerm}</span>
                          </div>
                          <p className="tb-slide-summary">{slide.summary}</p>
                          <div className="tb-slide-tags">
                            <Link href={`/puak/${slide.slug}${qs}`} className="tb-tag-chip">
                              {lang === 'en' ? 'Region Profile' : 'Profil Puak'}
                            </Link>
                            <Link href={`/peta?puak=${slide.slug}${lang === 'en' ? '&lang=en' : ''}`} className="tb-tag-chip tb-tag-chip--accent">
                              {lang === 'en' ? 'Pin on Map' : 'Lihat di Peta'}
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>

                <div className="tb-carousel-controls">
                  <button
                    type="button"
                    onClick={prevSlide}
                    className="tb-ctrl-btn"
                    aria-label={lang === 'en' ? 'Previous puak card' : 'Kartu puak sebelumnya'}
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                  <div className="tb-carousel-dots" role="tablist" aria-label={lang === 'en' ? 'Select Puak card' : 'Pilih kartu Puak'}>
                    {gallerySlides.map((s, idx) => (
                      <button
                        key={s.slug}
                        type="button"
                        role="tab"
                        aria-selected={idx === activeSlide}
                        aria-label={`Puak ${s.name}`}
                        onClick={() => selectSlide(idx)}
                        className={`tb-dot-dash ${idx === activeSlide ? 'is-active' : ''}`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={nextSlide}
                    className="tb-ctrl-btn"
                    aria-label={lang === 'en' ? 'Next puak card' : 'Kartu puak berikutnya'}
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}

            {galleryMode === 'media' && (
              <div className="tb-media-grid">
                {bundle.mediaGallery.map((m) => (
                  <article key={m.id} className="tb-place-card tb-place-card--media">
                    {m.imageUrl && (
                      <CulturalImage src={m.imageUrl} alt={m.altText} variant="card" />
                    )}
                    <div className="tb-place-inner">
                      <div className="tb-place-top">
                        <span className="tb-verified-pill">
                          {m.mediaType === 'audio'
                            ? lang === 'en'
                              ? 'Audio Study'
                              : 'Studi Audio'
                            : lang === 'en'
                              ? 'Visual Heritage'
                              : 'Arsip Visual'}{' '}
                          · {m.puakSlug}
                        </span>
                        <span className="tb-coord-pill">{formatLicenseLabel(m.licenseType, lang)}</span>
                      </div>
                      <h3>{m.title}</h3>
                      <p>{m.caption}</p>
                      <p className="tb-media-attr">{m.attribution}</p>
                      <div className="tb-place-actions">
                        {m.mediaType === 'audio' ? (
                          <GalleryAudioPreview label={lang === 'en' ? 'Play Rhythm Study' : 'Putar Studi Ritme'} />
                        ) : (
                          <Link
                            href={m.placeSlug ? `/places/${m.placeSlug}${qs}` : `/puak/${m.puakSlug}${qs}`}
                            className="tb-inline-link"
                          >
                            {lang === 'en' ? 'View Linked Site' : 'Buka Lokasi Terkait'}
                          </Link>
                        )}
                        <Link href={`/gallery${qs}`} className="tb-inline-link tb-inline-link--accent">
                          {lang === 'en' ? 'Full Gallery' : 'Semua Galeri'}
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}

            {galleryMode === 'heritage' && (
              <div className="tb-media-grid">
                {heritageShowcase.map((item) => (
                  <article key={item.key} className="tb-place-card tb-place-card--media">
                    {item.imageUrl && (
                      <CulturalImage src={item.imageUrl} alt={item.imageAlt} variant="card" />
                    )}
                    <div className="tb-place-inner">
                      <div className="tb-place-top">
                        <span className="tb-verified-pill">
                          {item.kind} · {item.puakSlug}
                        </span>
                        <span className="tb-coord-pill">{item.license}</span>
                      </div>
                      <h3>{item.title}</h3>
                      <p className="tb-heritage-sub">{item.subtitle}</p>
                      <p>{item.desc}</p>
                      <div className="tb-place-actions">
                        <Link href={`${item.href}${qs}`} className="tb-inline-link tb-inline-link--accent">
                          {lang === 'en' ? 'Read Full Entry' : 'Baca Detail Lengkap'}
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            </div>
          </div>
        </section>

        {/* 3. BENTO ARCHIVE GRID */}
        <section id="arsip" className="tb-bento-sec" aria-labelledby="tb-arsip-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head">
              <span className="tb-eyebrow">
                {lang === 'en' ? 'Curated Cultural Archive' : 'Tentang Arsip Tanah Batak'}
              </span>
              <h2 id="tb-arsip-heading" className="tb-section-title">
                {lang === 'en' ? 'Living heritage in structured form' : 'Warisan budaya dalam satu arsip hidup'}
              </h2>
            </div>

            <div className="tb-bento">
              {/* Row 1 Left: Statement */}
              <div className="tb-cell tb-cell--stmt">
                <span className="tb-cell-label">{lang === 'en' ? 'CURATED ARCHIVE' : 'ARSIP TERKURASI'}</span>
                <i className="tb-h tl" aria-hidden="true" />
                <i className="tb-h tr" aria-hidden="true" />
                <i className="tb-h bl" aria-hidden="true" />
                <i className="tb-h br" aria-hidden="true" />
                <h3 className="tb-stmt-head">
                  {lang === 'en'
                    ? 'Every clan, melody, and stone monument tied back to its homeland.'
                    : 'Setiap marga, gondang, dan situs adat tertaut langsung ke tanah asalnya.'}
                </h3>
                <p className="tb-stmt-sub">
                  {lang === 'en'
                    ? 'Instead of scattered articles, Tanah Batak pairs geographic elevation around Lake Toba with verified kinship, script, textile, and architectural records.'
                    : 'Alih-alih catatan yang terpisah, Tanah Batak memadukan topografi Kaldera Toba dengan arsip kekerabatan, aksara, tenun Ulos, dan rumah adat.'}
                </p>
                <div className="tb-stmt-foot">
                  <span>{lang === 'en' ? 'TANAH BATAK · NORTH SUMATRA' : 'TANAH BATAK · SUMATERA UTARA'}</span>
                  <span className="tb-live-pill">
                    <i aria-hidden="true" />
                    {lang === 'en' ? 'Curated Archive Ready' : 'Arsip Terkurasi Aktif'}
                  </span>
                </div>
              </div>

              {/* Row 1 Right Top: Dark Metrics */}
              <div className="tb-cell tb-cell--metrics">
                <span className="tb-cell-label">{lang === 'en' ? 'ARCHIVE STATS' : 'STATISTIK'}</span>
                <div className="tb-metrics-grid">
                  <div className="tb-metric-row">
                    <span className="tb-metric-num">{puakCount}</span>
                    <span className="tb-metric-cap">{lang === 'en' ? 'Batak Puak' : 'Puak Batak'}</span>
                  </div>
                  <div className="tb-metric-row">
                    <span className="tb-metric-num">{placesCount}</span>
                    <span className="tb-metric-cap">{lang === 'en' ? 'Geospatial Sites' : 'Situs Budaya'}</span>
                  </div>
                  <div className="tb-metric-row">
                    <span className="tb-metric-num">{clansCount}+</span>
                    <span className="tb-metric-cap">{lang === 'en' ? 'Clans & Merga' : 'Marga & Merga'}</span>
                  </div>
                  <div className="tb-metric-row">
                    <span className="tb-metric-num">9</span>
                    <span className="tb-metric-cap">{lang === 'en' ? 'Categories' : 'Kategori'}</span>
                  </div>
                </div>
              </div>

              {/* Row 1 Right Bottom: 9 Categories */}
              <div className="tb-cell tb-cell--caps">
                <span className="tb-cell-label">{lang === 'en' ? '9 CULTURAL LAYERS' : '9 LAPISAN BUDAYA'}</span>
                <div className="tb-cap-pills">
                  {categories.map((cat) => (
                    <Link key={cat.href} href={cat.href} className="tb-cap-chip">
                      <span>{cat.label}</span>
                      <small>{cat.count}</small>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Row 2 Card 1: Live Surat Batak */}
              <div className="tb-cell tb-cell--script">
                <span className="tb-cell-label">SURAT BATAK</span>
                <div className="tb-script-tabs" role="tablist" aria-label={lang === 'en' ? 'Select Surat Batak variant' : 'Pilih varian Surat Batak'}>
                  {BATK_SPECIMENS.map((item, idx) => (
                    <button
                      key={item.variant}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeBatkIdx}
                      onClick={() => setActiveBatkIdx(idx)}
                      className={`tb-mini-tab ${idx === activeBatkIdx ? 'is-active' : ''}`}
                    >
                      {item.variant}
                    </button>
                  ))}
                </div>
                <div key={activeBatkIdx} className="tb-script-preview">
                  <span lang={BATK_SPECIMENS[activeBatkIdx].lang} className="tb-script-glyph">
                    {BATK_SPECIMENS[activeBatkIdx].script}
                  </span>
                  <strong className="tb-script-latin">{BATK_SPECIMENS[activeBatkIdx].latin}</strong>
                  <p className="tb-script-note">
                    {lang === 'en' ? BATK_SPECIMENS[activeBatkIdx].noteEn : BATK_SPECIMENS[activeBatkIdx].noteId}
                  </p>
                </div>
                <Link href={`/script${qs}`} className="tb-inline-link">
                  {lang === 'en' ? 'Open full converter' : 'Buka konverter lengkap'}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>

              {/* Row 2 Card 2: Audio & Gallery */}
              <div className="tb-cell tb-cell--music">
                <span className="tb-cell-label">{lang === 'en' ? 'GONDANG & GALLERY' : 'GONDANG & GALERI'}</span>
                <div className="tb-eq-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <h3 className="tb-cell-title">
                  {lang === 'en'
                    ? `${songsCount} Folk Songs & ${mediaCount} Licensed Media`
                    : `${songsCount} Lagu Daerah & ${mediaCount} Media Berlisensi`}
                </h3>
                <p className="tb-cell-desc">
                  {lang === 'en'
                    ? 'Complete with creator attribution, copyright classification, and bilingual lyrics.'
                    : 'Lengkap dengan atribusi pencipta, status hak cipta, dan transkrip lirik dwibahasa.'}
                </p>
                <div className="tb-music-preview-row">
                  <GalleryAudioPreview label={lang === 'en' ? 'Play Rhythm Study' : 'Putar Studi Ritme'} />
                </div>
                <div className="tb-cell-links">
                  <Link href={`/songs${qs}`} className="tb-inline-link">
                    <Music size={14} aria-hidden="true" />
                    <span>{lang === 'en' ? 'Songs' : 'Katalog Lagu'}</span>
                  </Link>
                  <Link href={`/gallery${qs}`} className="tb-inline-link">
                    <span>{lang === 'en' ? 'Gallery' : 'Galeri Media'}</span>
                  </Link>
                </div>
              </div>

              {/* Row 2 Card 3: Dalihan Na Tolu */}
              <div className="tb-cell tb-cell--quote">
                <span className="tb-cell-label">{lang === 'en' ? 'KINSHIP PHILOSOPHY' : 'FALSAFAH ADAT'}</span>
                <blockquote className="tb-quote-text">
                  “Somba marhula-hula, manat mardongan tubu, elek marboru.”
                </blockquote>
                <p className="tb-cell-desc">
                  {lang === 'en'
                    ? 'Explore how Dalihan Na Tolu, Rakut Sitelu, and Sulang Silima guide social harmony across Batak clans.'
                    : 'Pelajari bagaimana Dalihan Na Tolu, Rakut Sitelu, dan Sulang Silima mengatur tutur dan tata krama antar marga.'}
                </p>
                <Link href={`/kinship${qs}`} className="tb-inline-link">
                  <Users size={14} aria-hidden="true" />
                  <span>{lang === 'en' ? 'Check Kinship Tool' : 'Cek Kekerabatan Marga'}</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 4. ALUR EKSPLORASI 4 LANGKAH (PROCESS THREAD) */}
        <section id="proses" className="tb-process" aria-labelledby="tb-proses-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head tb-sec-head--center">
              <span className="tb-eyebrow">{lang === 'en' ? 'How to Explore' : 'Alur Eksplorasi'}</span>
              <h2 id="tb-proses-heading" className="tb-section-title">
                {lang === 'en'
                  ? 'Four clear steps from landing to deep research'
                  : 'Satu alur terstruktur, dari beranda hingga riset budaya'}
              </h2>
            </div>

            <div className="tb-thread-card">
              <div className="tb-thread-header">
                <div className="tb-thread-title">
                  <span className="tb-thread-hash">#</span>
                  <strong>{lang === 'en' ? 'explore-tanah-batak' : 'eksplorasi-tanah-batak'}</strong>
                </div>
                <span className="tb-thread-meta">
                  {lang === 'en' ? '4 guided stages · 23 sites' : '4 tahap jelajah · 23 situs'}
                </span>
              </div>

              <div className="tb-thread-list">
                <div className="tb-thread-item">
                  <span className="tb-step-badge">01 · {lang === 'en' ? 'Choose Region' : 'Pilih Puak'}</span>
                  <div className="tb-thread-bubble">
                    <p>
                      {lang === 'en'
                        ? 'Start with any of the 6 Batak regions: Toba, Karo, Simalungun, Pakpak, Angkola, or Mandailing.'
                        : 'Mulai dari salah satu dari 6 puak Batak: Toba, Karo, Simalungun, Pakpak, Angkola, atau Mandailing.'}
                    </p>
                    <Link href={`/puak${qs}`} className="tb-thread-file">
                      {lang === 'en' ? '6 Puak Regions Directory' : 'Direktori 6 Wilayah Puak'}
                    </Link>
                  </div>
                </div>

                <div className="tb-thread-item">
                  <span className="tb-step-badge">02 · {lang === 'en' ? 'Open 3D Map' : 'Jelajahi Peta 3D'}</span>
                  <div className="tb-thread-bubble">
                    <p>
                      {lang === 'en'
                        ? 'Inspect Pusuk Buhit (1,972m), Samosir Island, and regional landmarks in 3D, 2D, or List Mode.'
                        : 'Telusuri Pusuk Buhit (1.972 mdpl), Pulau Samosir, Desa Lingga, hingga Bagas Godang dalam mode 3D, 2D, atau Daftar.'}
                    </p>
                    <Link href={`/peta${qs}`} className="tb-thread-file">
                      {lang === 'en' ? 'Lake Toba 3D Map · 23 sites' : 'Peta 3D Kaldera Toba · 23 titik'}
                    </Link>
                  </div>
                </div>

                <div className="tb-thread-item">
                  <span className="tb-step-badge">03 · {lang === 'en' ? 'Script & Lineage' : 'Aksara & Marga'}</span>
                  <div className="tb-thread-bubble">
                    <p>
                      {lang === 'en'
                        ? 'Convert phrases to Surat Batak across 5 variants and verify clan lineage relationships.'
                        : 'Ubah kata ke Surat Batak 5 varian dan telusuri garis asal marga serta tutur kekerabatan.'}
                    </p>
                    <div className="tb-thread-links">
                      <Link href={`/script${qs}`} className="tb-thread-file">
                        {lang === 'en' ? 'Surat Batak Converter' : 'Konverter Surat Batak'}
                      </Link>
                      <Link href={`/kinship${qs}`} className="tb-thread-file">
                        {lang === 'en' ? 'Clan Kinship Tree' : 'Cek Tutur & Marga'}
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="tb-thread-item">
                  <span className="tb-step-badge">04 · {lang === 'en' ? 'Quiz & Gallery' : 'Kuis & Galeri'}</span>
                  <div className="tb-thread-bubble">
                    <p>
                      {lang === 'en'
                        ? 'Test your understanding with sourced cultural quizzes and browse the licensed visual/audio archive.'
                        : 'Uji pemahaman lewat kuis bersumber dan telusuri galeri foto serta rekaman gondang berlisensi.'}
                    </p>
                    <div className="tb-thread-links">
                      <Link href={`/quiz${qs}`} className="tb-thread-file">
                        {lang === 'en' ? 'Cultural Quiz' : 'Kuis Budaya'}
                      </Link>
                      <Link href={`/gallery${qs}`} className="tb-thread-file">
                        {lang === 'en' ? 'Licensed Gallery' : 'Galeri Berlisensi'}
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. TIGA PILAR UTAMA — GERBANG INTERAKTIF */}
        <section id="jelajah" className="tb-pillars" aria-labelledby="tb-pillars-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head">
              <span className="tb-eyebrow">{lang === 'en' ? 'Core Modules' : 'Pilar Utama Platform'}</span>
              <h2 id="tb-pillars-heading" className="tb-section-title">
                {lang === 'en' ? 'Three gateways into Tanah Batak' : 'Tiga gerbang menuju arsip Tanah Batak'}
              </h2>
            </div>

            <div className="tb-pillars-track">
              {/* Interactive Gateway Dock */}
              <div
                className="tb-gate-rail"
                role="tablist"
                aria-label={lang === 'en' ? 'Platform Gateways' : 'Pilih Gerbang Platform'}
              >
                {pillars.map((pillar, idx) => {
                  const isActive = activePillar === idx;
                  const GateIcon = idx === 0 ? Compass : idx === 1 ? ScrollText : Layers;
                  return (
                    <button
                      key={pillar.num}
                      type="button"
                      role="tab"
                      id={`gate-tab-${pillar.num}`}
                      aria-selected={isActive}
                      aria-controls={`gate-panel-${pillar.num}`}
                      onClick={() => setActivePillar(idx)}
                      className={`tb-gate-tab ${isActive ? 'is-active' : ''}`}
                    >
                      <span className="tb-gate-icon" aria-hidden="true">
                        <GateIcon size={18} />
                      </span>
                      <span className="tb-gate-tab-copy">
                        <span className="tb-gate-tab-meta">
                          {pillar.num} · {pillar.shortMeta}
                        </span>
                        <strong>{pillar.shortLabel}</strong>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Interactive Stage */}
              {(() => {
                const pillar = pillars[activePillar];
                return (
                  <div
                    key={pillar.num}
                    id={`gate-panel-${pillar.num}`}
                    role="tabpanel"
                    aria-labelledby={`gate-tab-${pillar.num}`}
                    className="tb-gate-panel"
                  >
                    <div className="tb-gate-copy">
                      <span className="tb-gate-kicker">{pillar.kicker}</span>
                      <h3>{pillar.title}</h3>
                      <p className="tb-gate-sub">{pillar.subtitle}</p>
                      <p className="tb-gate-desc">{pillar.description}</p>

                      <div className="tb-gate-highlights">
                        {pillar.features.map((feat) => (
                          <div key={feat.label} className="tb-gate-feat">
                            <span className="tb-gate-feat-title">
                              <Check size={14} aria-hidden="true" />
                              {feat.label}
                            </span>
                            <span className="tb-gate-feat-detail">{feat.detail}</span>
                          </div>
                        ))}
                      </div>

                      <div className="tb-gate-actions">
                        <Link href={pillar.href} className="btn-primary tb-pillar-cta">
                          <span>{pillar.cta}</span>
                          <ArrowRight size={15} aria-hidden="true" />
                        </Link>
                        <Link href={pillar.secondaryHref} className="tb-gate-secondary">
                          <span>{pillar.secondaryCta}</span>
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    </div>

                    {/* Bespoke Visual Stage per Gateway */}
                    <div className="tb-gate-visual">
                      {activePillar === 0 && (
                        <div className="tb-stage-map">
                          <div className="tb-stage-photo-wrap">
                            <CulturalImage
                              src="/images/toba/danau-toba.jpg"
                              alt={
                                lang === 'en'
                                  ? 'Lake Toba Caldera panorama'
                                  : 'Panorama Kaldera Danau Toba'
                              }
                              variant="card"
                            />
                            <div className="tb-stage-overlay-top">
                              <span className="tb-stage-chip">2.60° N · 98.80° E · 905 m</span>
                              <span className="tb-stage-chip tb-stage-chip--accent">6 Puak · 23 Situs</span>
                            </div>
                          </div>
                          <div className="tb-stage-map-bar">
                            <div className="tb-stage-mode-pills" role="group" aria-label={lang === 'en' ? 'Map view mode preview' : 'Pratinjau mode peta'}>
                              {(['3d', '2d', 'list'] as const).map((m) => (
                                <button
                                  key={m}
                                  type="button"
                                  aria-pressed={mapStageMode === m}
                                  onClick={() => setMapStageMode(m)}
                                  className={`tb-stage-mode-btn ${mapStageMode === m ? 'is-active' : ''}`}
                                >
                                  {m === '3d' ? '3D Diorama' : m === '2d' ? (lang === 'en' ? '2D Flat' : '2D Datar') : (lang === 'en' ? 'List Mode' : 'Mode Daftar')}
                                </button>
                              ))}
                            </div>
                            <p className="tb-stage-mode-note">
                              <strong>{mapModePreviews[mapStageMode].badge}:</strong>{' '}
                              {mapModePreviews[mapStageMode].desc}
                            </p>
                          </div>
                        </div>
                      )}

                      {activePillar === 1 && (
                        <div className="tb-stage-script">
                          <div className="tb-stage-script-top">
                            <span className="tb-stage-unicode-tag">UNICODE U+1BC0–U+1BFF</span>
                            <div lang="bbc-Batk" className="tb-stage-batk-hero">
                              ᯖᯉᯂ᯲ ᯅᯖᯂ᯲
                            </div>
                            <div className="tb-stage-batk-sub">
                              <span lang="bbc-Batk">ᯑᯞᯪᯂᯉ᯲ ᯉ ᯖᯬᯞᯮ</span>
                              <span>· Dalihan Na Tolu</span>
                            </div>
                          </div>

                          <div className="tb-stage-triad">
                            <div className="tb-triad-pills" role="group" aria-label="Dalihan Na Tolu">
                              {dalihanNodes.map((node, nIdx) => (
                                <button
                                  key={node.role}
                                  type="button"
                                  aria-pressed={triadNode === nIdx}
                                  onClick={() => setTriadNode(nIdx)}
                                  className={`tb-triad-btn ${triadNode === nIdx ? 'is-active' : ''}`}
                                >
                                  {node.role}
                                </button>
                              ))}
                            </div>
                            <div className="tb-triad-card">
                              <span className="tb-triad-maxim">{dalihanNodes[triadNode].maxim}</span>
                              <p>{dalihanNodes[triadNode].note}</p>
                            </div>
                          </div>
                        </div>
                      )}

                      {activePillar === 2 && (
                        <div className="tb-stage-mosaic">
                          <Link href={`/ulos/ulos-ragi-hotang${qs}`} className="tb-mosaic-tile tb-mosaic-tile--tall">
                            <CulturalImage
                              src="/images/toba/ulos-ragi-hotang.jpg"
                              alt="Ulos Ragi Hotang"
                              variant="card"
                            />
                            <div className="tb-mosaic-cap">
                              <span>{lang === 'en' ? 'Weaving' : 'Tenun Ulos'}</span>
                              <strong>Ragi Hotang</strong>
                            </div>
                          </Link>
                          <Link href={`/houses/ruma-bolon-toba${qs}`} className="tb-mosaic-tile">
                            <CulturalImage
                              src="/images/toba/ruma-bolon-toba.jpg"
                              alt="Ruma Bolon Toba"
                              variant="card"
                            />
                            <div className="tb-mosaic-cap">
                              <span>{lang === 'en' ? 'Architecture' : 'Rumah Adat'}</span>
                              <strong>Ruma Bolon</strong>
                            </div>
                          </Link>
                          <Link href={`/houses/bagas-godang-mandailing${qs}`} className="tb-mosaic-tile">
                            <CulturalImage
                              src="/images/regions/bagas-godang.jpg"
                              alt="Bagas Godang Mandailing"
                              variant="card"
                            />
                            <div className="tb-mosaic-cap">
                              <span>Mandailing</span>
                              <strong>Bagas Godang</strong>
                            </div>
                          </Link>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </section>

        {/* 6. SOROTAN AKSARA & KUIS */}
        <section id="sorotan" className="tb-spotlight" aria-labelledby="tb-spotlight-heading">
          <div className="tb-wrap">
            <div className="tb-spotlight-box">
              <div className="tb-spotlight-copy">
                <span className="tb-eyebrow">
                  {lang === 'en' ? 'Interactive Learning' : 'Belajar Interaktif'}
                </span>
                <h2 id="tb-spotlight-heading" className="tb-section-title">
                  {lang === 'en'
                    ? 'Test Surat Batak & cultural knowledge directly.'
                    : 'Uji Surat Batak & pengetahuan adat dalam hitungan detik.'}
                </h2>
                <p>
                  {lang === 'en'
                    ? `Write any Batak word, compare all five regional orthographies, or take the ${quizCount}-question curated quiz with source explanations.`
                    : `Ketik kata apa saja untuk melihat bentuk Surat Batak di lima puak, atau ikuti ${quizCount} soal kuis budaya lengkap dengan penjelasan sumber rujukan.`}
                </p>
                <div className="tb-spotlight-ctas">
                  <Link href={`/script${qs}`} className="btn-primary">
                    <ScrollText size={16} aria-hidden="true" />
                    <span>{lang === 'en' ? 'Open Script Converter' : 'Buka Konverter Surat Batak'}</span>
                  </Link>
                  <Link href={`/quiz${qs}`} className="btn-secondary">
                    <span>{lang === 'en' ? 'Take Cultural Quiz' : 'Ikuti Kuis Budaya'}</span>
                  </Link>
                </div>
              </div>

              <div className="tb-spotlight-stack" aria-hidden="true">
                <div className="tb-stack-card tb-stack-card--back">
                  <span>Ulos Ragidup · Toba</span>
                  <strong>{lang === 'en' ? 'Symbol of blessing & life' : 'Simbol restu & kehidupan'}</strong>
                </div>
                <div className="tb-stack-card tb-stack-card--mid">
                  <span>Rumah Bolon & Siwaluh Jabu</span>
                  <strong>{lang === 'en' ? 'Timber joinery without iron nails' : 'Arsitektur tanpa paku besi'}</strong>
                </div>
                <div className="tb-stack-card tb-stack-card--front">
                  <span lang="bbc-Batk" className="tb-stack-batk">
                    ᯂᯬᯒᯘ᯲
                  </span>
                  <strong>Horas · Mejuah-juah · Njuah-juah</strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. PERBANDINGAN MODE EKSPLORASI */}
        <section id="perbandingan" className="tb-compare" aria-labelledby="tb-compare-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head tb-sec-head--center">
              <span className="tb-eyebrow">{lang === 'en' ? 'Dual Experience' : 'Dua Mode Saling Melengkapi'}</span>
              <h2 id="tb-compare-heading" className="tb-section-title">
                {lang === 'en'
                  ? 'Directory research meets 3D spatial exploration'
                  : 'Arsip riset cepat berpadu dengan peta 3D'}
              </h2>
            </div>

            <div className="tb-window">
              <div className="tb-window-bar">
                <span className="tb-window-file">
                  {lang === 'en' ? 'Exploration Modes' : 'Mode Eksplorasi'}
                </span>
                <span className="tb-window-meta">WCAG 2.2 AA · SSR + WebGL</span>
              </div>

              <div className="tb-compare-cols">
                <div className="tb-compare-card">
                  <div className="tb-compare-head">
                    <strong>{lang === 'en' ? 'Directory & SSR Pages' : 'Mode Direktori & Riset'}</strong>
                    <span className="tb-mode-badge">{lang === 'en' ? 'TEXT-FIRST' : 'CEPAT & SEO'}</span>
                  </div>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '14+ dedicated category routes' : '14+ rute kategori khusus (Marga, Adat, Ulos, dll.)'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Instant loading without WebGL' : 'Muat instan tanpa membutuhkan WebGL'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Screen-reader & citation friendly' : 'Ramah pembaca layar dengan tag BCP-47'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Interactive kinship & script tools' : 'Alat cek tutur & konverter Surat Batak'}</li>
                  </ul>
                </div>

                <div className="tb-vs-badge" aria-hidden="true">+</div>

                <div className="tb-compare-card tb-compare-card--featured">
                  <span className="tb-pick-ribbon">{lang === 'en' ? 'Interactive 3D' : 'Peta 3D Interaktif'}</span>
                  <div className="tb-compare-head">
                    <strong>{lang === 'en' ? '3D Caldera Explorer' : 'Diorama Kaldera Toba 3D'}</strong>
                    <span className="tb-mode-badge tb-mode-badge--active">LIVE 3D</span>
                  </div>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Real elevation relief of Lake Toba' : 'Relief elevasi nyata Kaldera Toba & Pusuk Buhit'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '6 Puak boundaries & 23 hotspot pins' : 'Batas 6 Puak & 23 pin situs interaktif'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Guided tours & non-drag camera HUD' : 'Tur terpandu & kontrol kamera non-drag lengkap'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Seamless jump to full SSR profiles' : 'Tautan langsung ke tiap profil lengkap situs'}</li>
                  </ul>
                </div>
              </div>

              <div className="tb-window-foot">
                <span>
                  {lang === 'en'
                    ? 'Start in whichever view fits your device and reading style.'
                    : 'Mulai dari mode mana pun yang paling nyaman untuk perangkat Anda.'}
                </span>
                <Link href={`/peta${qs}`} className="btn-primary">
                  {lang === 'en' ? 'Launch 3D Map' : 'Buka Peta 3D'}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 8. SOROTAN SITUS & PUSTAKA TERVERIFIKASI */}
        <section id="suara" className="tb-places-sec" aria-labelledby="tb-places-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head tb-sec-head--center">
              <span className="tb-eyebrow">{lang === 'en' ? 'Featured Heritage Sites' : 'Sorotan Situs Budaya'}</span>
              <h2 id="tb-places-heading" className="tb-section-title">
                {lang === 'en' ? 'Landmarks rooted in living geography' : 'Titik bersejarah di dataran tinggi Batak'}
              </h2>
            </div>

            <div className="tb-places-row">
              {featuredPlaces.map((pl) => (
                <article
                  key={pl.slug}
                  className={`tb-place-card ${pl.imageUrl ? 'tb-place-card--media' : ''}`}
                >
                  {pl.imageUrl && (
                    <CulturalImage
                      src={pl.imageUrl}
                      alt={pl.imageAlt ?? pl.name}
                      variant="card"
                    />
                  )}
                  <div className={pl.imageUrl ? 'tb-place-inner' : 'tb-place-inner tb-place-inner--plain'}>
                    <div className="tb-place-top">
                      <span className="tb-verified-pill">
                        {pl.elevationM
                          ? `${pl.elevationM} ${lang === 'en' ? 'm asl' : 'mdpl'}`
                          : lang === 'en'
                            ? 'Heritage Site'
                            : 'Situs Adat'}
                      </span>
                      <span className="tb-coord-pill">
                        {pl.lat.toFixed(2)}°N, {pl.lng.toFixed(2)}°E
                      </span>
                    </div>
                    <h3>{pl.name}</h3>
                    <p>{pl.description}</p>
                    <div className="tb-place-actions">
                      <Link href={`/places/${pl.slug}${qs}`} className="tb-inline-link">
                        {lang === 'en' ? 'Site Profile' : 'Profil Lokasi'}
                      </Link>
                      <Link href={`/peta?place=${pl.slug}${lang === 'en' ? '&lang=en' : ''}`} className="tb-inline-link tb-inline-link--accent">
                        {lang === 'en' ? 'Open on Map' : 'Lihat di Peta'}
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Verified Academic & Archival Bibliography Strip */}
            <div className="tb-sources-strip" aria-labelledby="tb-sources-title">
              <div className="tb-sources-head">
                <span className="tb-sources-badge">
                  <BookOpen size={15} aria-hidden="true" />
                  <span>{lang === 'en' ? `Verified Bibliography (${bundle.sources.length})` : `Rujukan Pustaka Terverifikasi (${bundle.sources.length})`}</span>
                </span>
                <h3 id="tb-sources-title">
                  {lang === 'en'
                    ? 'Grounded in ethnography, linguistics, and regional archives'
                    : 'Bersumber dari literatur etnografi, aksara, dan sejarah daerah'}
                </h3>
              </div>
              <div className="tb-sources-grid">
                {bundle.sources.slice(0, 6).map((src) => (
                  <div key={src.id} className="tb-source-item">
                    <div className="tb-source-meta">
                      <strong>{src.author ?? 'Archive'}</strong>
                      {src.year && <span>{src.year}</span>}
                    </div>
                    <p>{src.citation}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 9. PEMILIH JALUR EKSPLORASI INTERAKTIF (LEVER TOGGLE) */}
        <section id="jalur" className="tb-paths" aria-labelledby="tb-jalur-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head tb-sec-head--center">
              <span className="tb-eyebrow">{lang === 'en' ? 'Choose Your Path' : 'Pilih Jalur Eksplorasi'}</span>
              <h2 id="tb-jalur-heading" className="tb-section-title">
                {lang === 'en' ? 'Pick how you want to enter Tanah Batak' : 'Sesuaikan cara masuk ke Tanah Batak'}
              </h2>
            </div>

            <div className="tb-lever-card">
              <div className="tb-lever-banner">
                <div>
                  <span className="tb-frame-pill">
                    {lang === 'en' ? 'EXPLORATION MODE' : 'JALUR EKSPLORASI'}
                  </span>
                  <div className="tb-lever-headline">
                    <strong>
                      {pathMode === 'map'
                        ? lang === 'en'
                          ? '3D Spatial Atlas'
                          : 'Jelajah Visual Peta 3D'
                        : lang === 'en'
                          ? 'Full Cultural Directory'
                          : 'Riset & Direktori Lengkap'}
                    </strong>
                    <span>
                      {pathMode === 'map'
                        ? lang === 'en'
                          ? 'Interactive terrain, 6 puak polygons & guided tours'
                          : 'Topografi Kaldera Toba, 6 batas puak & tur terpandu'
                        : lang === 'en'
                          ? 'All 14+ SSR archives, script converter & kinship tree'
                          : 'Semua 14+ direktori SSR, aksara & kalkulator tutur'}
                    </span>
                  </div>
                </div>
                <div key={pathMode} className="tb-lever-stats">
                  <span>{pathMode === 'map' ? String(placesCount) : `${clansCount}+`}</span>
                  <small>
                    {pathMode === 'map'
                      ? lang === 'en'
                        ? 'Map Hotspots'
                        : 'Titik Peta'
                      : lang === 'en'
                        ? 'Clan Records'
                        : 'Entri Marga'}
                  </small>
                </div>
              </div>

              {/* Interactive Lever Toggle */}
              <div
                className="tb-lever-switch"
                role="group"
                aria-label={lang === 'en' ? 'Choose exploration path' : 'Pilih jalur eksplorasi'}
              >
                <button
                  type="button"
                  aria-pressed={pathMode === 'map'}
                  onClick={() => setPathMode('map')}
                  className={`tb-lever-opt ${pathMode === 'map' ? 'is-active' : ''}`}
                >
                  <Compass size={16} aria-hidden="true" />
                  <span>{lang === 'en' ? 'Visual 3D Map' : 'Jelajah Peta 3D'}</span>
                </button>
                <button
                  type="button"
                  aria-pressed={pathMode === 'archive'}
                  onClick={() => setPathMode('archive')}
                  className={`tb-lever-opt ${pathMode === 'archive' ? 'is-active' : ''}`}
                >
                  <Layers size={16} aria-hidden="true" />
                  <span>{lang === 'en' ? 'Directory & Script' : 'Direktori & Aksara'}</span>
                </button>
              </div>
              <p className="tb-lever-hint">
                {lang === 'en' ? 'Click a side to preview unlocked tools' : 'Ketuk salah satu sisi untuk melihat modul terkait'}
              </p>

              <div className="tb-lever-cols">
                <div className="tb-lever-list">
                  <h3>{lang === 'en' ? 'Core Exploration' : 'Akses Inti'}</h3>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? `${puakCount} Batak Puak profiles` : `Profil lengkap ${puakCount} Puak Batak`}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? `${placesCount} verified cultural locations` : `${placesCount} lokasi geografis terverifikasi`}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Light & Dark WCAG AA theme' : 'Tema Terang & Gelap WCAG 2.2 AA'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Bilingual ID / EN support' : 'Dukungan dwibahasa Indonesia / Inggris'}</li>
                  </ul>
                </div>

                <div className={`tb-lever-list ${pathMode === 'archive' ? 'is-highlighted' : ''}`}>
                  <h3>
                    {pathMode === 'map'
                      ? lang === 'en'
                        ? '3D Map Capabilities'
                        : 'Fitur Khusus Peta 3D'
                      : lang === 'en'
                        ? 'Research & Learning Tools'
                        : 'Alat Riset & Pembelajaran'}
                  </h3>
                  <ul>
                    {pathMode === 'map' ? (
                      <>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '3D Diorama + 2D + List Mode' : 'Diorama 3D + Mode 2D + Mode Daftar'}</li>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '3 Curated Guided Tours' : '3 Rute Tur Terpandu di Peta'}</li>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '9 Hotspot Category Filters' : 'Filter 9 Kategori Budaya'}</li>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Global Search (Ctrl+K)' : 'Pencarian Global Cepat (Ctrl+K)'}</li>
                      </>
                    ) : (
                      <>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '5-Variant Surat Batak Converter' : 'Konverter Surat Batak 5 Varian'}</li>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Dalihan Na Tolu Kinship Checker' : 'Cek Tutur Kekerabatan Antar Marga'}</li>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Licensed Gallery & Audio Studies' : 'Galeri Media & Studi Ritme Gondang'}</li>
                        <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Cultural Quiz & Glossary' : 'Kuis Budaya & Glosarium Istilah'}</li>
                      </>
                    )}
                  </ul>
                </div>
              </div>

              <div className="tb-lever-footer">
                <Link
                  href={pathMode === 'map' ? `/peta${qs}` : `/puak${qs}`}
                  className="btn-primary tb-lever-cta"
                >
                  <span>
                    {pathMode === 'map'
                      ? lang === 'en'
                        ? 'Launch 3D Map Now'
                        : 'Buka Peta 3D Sekarang'
                      : lang === 'en'
                        ? 'Browse 6 Puak Directory'
                        : 'Jelajahi Direktori 6 Puak'}
                  </span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* 10. FAQ FOLDER-TAB ACCORDION */}
        <section id="faq" className="tb-faq" aria-labelledby="tb-faq-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head">
              <span className="tb-eyebrow">{lang === 'en' ? 'Good to Know' : 'Pertanyaan Umum'}</span>
              <h2 id="tb-faq-heading" className="tb-section-title">
                {lang === 'en' ? 'Frequently asked about Tanah Batak' : 'Hal yang sering ditanyakan'}
              </h2>
            </div>

            <div className="tb-faq-list">
              {faqs.map((item, idx) => {
                const isOpen = openFaq === idx;
                const panelId = `faq-panel-${item.id}`;
                return (
                  <div key={item.id} className={`tb-faq-item ${isOpen ? 'is-open' : ''}`}>
                    {isOpen && (
                      <>
                        <i className="tb-h tl" aria-hidden="true" />
                        <i className="tb-h tr" aria-hidden="true" />
                        <i className="tb-h bl" aria-hidden="true" />
                        <i className="tb-h br" aria-hidden="true" />
                      </>
                    )}
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="tb-faq-head"
                    >
                      <span className="tb-faq-q">
                        <em>{item.id}</em>
                        {item.q}
                      </span>
                      <span className="tb-faq-toggle" aria-hidden="true">
                        {isOpen ? '−' : '+'}
                      </span>
                    </button>
                    {isOpen && (
                      <div id={panelId} className="tb-faq-body">
                        <p>{item.a}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 11. INTERACTIVE GORGA / ULOS MOTIFS */}
        <GorgaParticlePlayground lang={lang} darkMode={darkMode} />
      </main>

      {/* 12. DARK ROUNDED FOOTER */}
      <footer className="tb-foot">
        <button
          type="button"
          onClick={handleBackToTop}
          className="tb-foot-totop"
          aria-label={lang === 'en' ? 'Back to top' : 'Kembali ke atas'}
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>

        <div className="tb-wrap tb-foot-inner">
          <div className="tb-foot-top">
            <div className="tb-foot-cta">
              <span className="tb-foot-eyebrow">
                {lang === 'en' ? 'READY TO EXPLORE NORTH SUMATRA?' : 'SIAP MENJELAJAHI TANAH BATAK?'}
              </span>
              <Link href={`/peta${qs}`} className="tb-foot-hero-link">
                <span>{lang === 'en' ? 'Open 3D Caldera Map' : 'Buka Peta 3D Kaldera Toba'}</span>
                <ArrowUpRight size={24} aria-hidden="true" />
              </Link>
              <div className="tb-foot-row">
                <Link href={`/puak${qs}`} className="btn-primary">
                  <span>{lang === 'en' ? 'Browse 6 Puak' : 'Lihat 6 Puak'}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <span className="tb-foot-live">
                  <i aria-hidden="true" />
                  {lang === 'en' ? `${puakCount} Puak · ${placesCount} Sites` : `${puakCount} Puak · ${placesCount} Situs Aktif`}
                </span>
              </div>
            </div>

            <div className="tb-foot-nav">
              <div className="tb-fcol">
                <h3>{lang === 'en' ? 'Explore' : 'Eksplorasi'}</h3>
                <Link href={`/peta${qs}`}>{lang === 'en' ? '3D Map' : 'Peta 3D'}</Link>
                <Link href={`/arsip${qs}`}>{lang === 'en' ? 'Full Directory' : 'Daftar Isi Arsip'}</Link>
                <Link href={`/puak${qs}`}>{lang === 'en' ? '6 Regions' : '6 Puak'}</Link>
                <Link href={`/clans${qs}`}>{lang === 'en' ? 'Clans' : 'Marga'}</Link>
                <Link href={`/customs${qs}`}>{lang === 'en' ? 'Customs' : 'Adat'}</Link>
                <Link href={`/history${qs}`}>{lang === 'en' ? 'History' : 'Sejarah'}</Link>
              </div>
              <div className="tb-fcol">
                <h3>{lang === 'en' ? 'Heritage' : 'Warisan'}</h3>
                <Link href={`/ulos${qs}`}>Ulos</Link>
                <Link href={`/houses${qs}`}>{lang === 'en' ? 'Houses' : 'Rumah Adat'}</Link>
                <Link href={`/dishes${qs}`}>{lang === 'en' ? 'Cuisine' : 'Kuliner'}</Link>
                <Link href={`/songs${qs}`}>{lang === 'en' ? 'Songs' : 'Lagu'}</Link>
                <Link href={`/figures${qs}`}>{lang === 'en' ? 'Figures' : 'Tokoh'}</Link>
              </div>
              <div className="tb-fcol">
                <h3>{lang === 'en' ? 'Tools' : 'Perangkat'}</h3>
                <Link href={`/script${qs}`}>Surat Batak</Link>
                <Link href={`/kinship${qs}`}>{lang === 'en' ? 'Kinship' : 'Kekerabatan'}</Link>
                <Link href={`/glossary${qs}`}>{lang === 'en' ? 'Glossary' : 'Glosarium'}</Link>
                <Link href={`/quiz${qs}`}>{lang === 'en' ? 'Quiz' : 'Kuis'}</Link>
                <Link href={`/gallery${qs}`}>{lang === 'en' ? 'Gallery' : 'Galeri'}</Link>
                <Link href={`/profil${qs}`}>{lang === 'en' ? 'Profile · Dafi' : 'Profil Dafi Christian'}</Link>
                <Link href="/admin">CMS</Link>
              </div>
            </div>
          </div>

          <div className="tb-foot-wordmark" aria-hidden="true">
            Tanah Batak
          </div>

          <div className="tb-foot-meta">
            <span>
              tanah-batak.archive · <span lang="bbc-Batk">ᯖᯉᯂ᯲ ᯅᯖᯂ᯲</span> · Made by{' '}
              <Link href={`/profil${qs}`} style={{ color: '#FFFDF8', fontWeight: 700 }}>
                Dafi Christian
              </Link>
            </span>
            <span>{lang === 'en' ? '6 Batak Puak · WCAG 2.2 AA' : '6 Puak Batak · WCAG 2.2 AA'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
