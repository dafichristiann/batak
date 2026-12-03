'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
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
  Sparkles,
  Sun,
  Users,
} from 'lucide-react';
import type { SeedBundle } from '@/lib/data';
import { HeroParticleWordmark } from './HeroParticleWordmark';
import { GorgaParticlePlayground } from './GorgaParticlePlayground';
import { CulturalImage } from './CulturalImage';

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
    script: 'ᯠᯒᯨ ᯔᯩᯒ᯲ᯎ',
    latin: 'Karo Merga',
    noteId: 'Memakai Panongonan (U+1BF3) khas tradisi Karo.',
    noteEn: 'Uses Panongonan (U+1BF3) characteristic of Karo script.',
  },
  {
    variant: 'Simalungun',
    lang: 'bts-Batk',
    script: 'ᯙᯮᯅᯮᯰ ᯀᯗᯄ᯲',
    latin: 'Habonaron Do Bona',
    noteId: 'Bentuk huruf miring & aksara ha/sa khas Simalungun.',
    noteEn: 'Features Simalungun glyph variants and diagonal strokes.',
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
    script: 'ᯑᯞᯪᯂᯉ᯲ ᯉ ᯖᯬᯞᯮ',
    latin: 'Dalihan Na Tolu',
    noteId: 'Memakai tanda Tompi (U+1BE6) untuk membedakan bunyi konsonan.',
    noteEn: 'Uses Tompi diacritic (U+1BE6) for consonant distinction.',
  },
];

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
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeBatkIdx, setActiveBatkIdx] = useState(0);
  const [expandedPillar, setExpandedPillar] = useState<number | null>(0);
  const [pathMode, setPathMode] = useState<'map' | 'archive'>('map');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [navHidden, setNavHidden] = useState(false);

  // Draggable selection subtitle state (inspired by ohhmydesign's phSub)
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [isDraggingSub, setIsDraggingSub] = useState(false);
  const [dragNote, setDragNote] = useState<string | null>(null);
  const dragOriginRef = useRef<{ sx: number; sy: number; moved: boolean } | null>(null);

  const footerCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const bundle = lang === 'en' ? bundleEn : bundleId;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    document.documentElement.setAttribute('lang', lang);
  }, [darkMode, lang]);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 140 && y > lastY + 8) {
        setNavHidden(true);
      } else if (y < lastY - 6 || y < 100) {
        setNavHidden(false);
      }
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Footer dot-grid canvas
  useEffect(() => {
    const cv = footerCanvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = cv.clientWidth || 1200;
      const h = cv.clientHeight || 520;
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const gap = 26;
      for (let y = gap; y < h; y += gap) {
        for (let x = gap; x < w; x += gap) {
          ctx.fillStyle = 'rgba(251, 247, 240, 0.12)';
          ctx.beginPath();
          ctx.arc(x, y, 1.15, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, []);

  // Build 6 showcase slides from real 6 Puak + Media Gallery + Ulos + Houses
  const gallerySlides = useMemo(() => {
    return bundle.puak.map((p, idx) => {
      const media = bundle.mediaGallery.find((m) => m.puakSlug === p.slug) ?? bundle.mediaGallery[idx % bundle.mediaGallery.length];
      const house = bundle.houses.find((h) => h.puakSlug === p.slug);
      const ulos = bundle.ulos.find((u) => u.puakSlug === p.slug);
      const placeCount = bundle.places.filter((pl) => pl.puakSlugs.includes(p.slug)).length;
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
        mediaTitle: media?.title ?? p.name,
        license: media?.licenseType.toUpperCase() ?? 'CC BY-SA',
        palette: media?.accentPalette ?? [p.colorLightHex, '#C89B3C', '#235E6E'],
        highlightLabel: house?.name ?? ulos?.title ?? p.scriptLabel,
        imageUrl: p.imageUrl,
        imageAlt: p.imageAlt,
        specimen: BATK_SPECIMENS.find((b) => b.variant.toLowerCase() === p.slug) ?? BATK_SPECIMENS[0],
      };
    });
  }, [bundle, darkMode]);

  const currentSlide = gallerySlides[activeSlide] ?? gallerySlides[0];
  const prevSlide = () => setActiveSlide((i) => (i - 1 + gallerySlides.length) % gallerySlides.length);
  const nextSlide = () => setActiveSlide((i) => (i + 1) % gallerySlides.length);

  const featuredPlaces = useMemo(() => {
    const wanted = ['pusuk-buhit', 'desa-lingga', 'pematang-purba'];
    return wanted
      .map((slug) => bundle.places.find((pl) => pl.slug === slug))
      .filter((pl): pl is NonNullable<typeof pl> => Boolean(pl));
  }, [bundle.places]);

  const qs = lang === 'en' ? '?lang=en' : '';

  const categories = [
    { href: `/clans${qs}`, label: lang === 'en' ? 'Clans' : 'Marga', count: bundle.clans.length },
    { href: `/customs${qs}`, label: lang === 'en' ? 'Customs' : 'Adat', count: bundle.customs.length },
    { href: `/songs${qs}`, label: lang === 'en' ? 'Songs' : 'Lagu', count: bundle.songs.length },
    { href: `/history${qs}`, label: lang === 'en' ? 'History' : 'Sejarah', count: bundle.historyEvents.length },
    { href: `/ulos${qs}`, label: 'Ulos', count: bundle.ulos.length },
    { href: `/dishes${qs}`, label: lang === 'en' ? 'Cuisine' : 'Kuliner', count: bundle.dishes.length },
    { href: `/tourism${qs}`, label: lang === 'en' ? 'Tourism' : 'Wisata', count: bundle.tourismRoutes.length },
    { href: `/figures${qs}`, label: lang === 'en' ? 'Figures' : 'Tokoh', count: bundle.figures.length },
    { href: `/houses${qs}`, label: lang === 'en' ? 'Houses' : 'Rumah Adat', count: bundle.houses.length },
  ];

  const pillars = [
    {
      num: '01',
      tag: 'peta-3d-kaldera',
      title: lang === 'en' ? '3D Caldera & 6 Puak Map' : 'Peta 3D Kaldera & 6 Puak',
      subtitle:
        lang === 'en'
          ? 'Explore North Sumatra relief, 23 heritage sites, and guided tours.'
          : 'Jelajahi relief Sumatera Utara, 23 situs budaya, dan tur terpandu.',
      description:
        lang === 'en'
          ? 'Switch seamlessly between 3D diorama mode, 2D top-down view, and an accessible directory list with full keyboard navigation.'
          : 'Berpindah mulus antara peta diorama 3D, tampilan 2D datar, dan mode daftar aksesibel dengan kontrol penuh keyboard tanpa wajib drag.',
      deliverables:
        lang === 'en'
          ? ['23 Geotagged Sites', '6 Puak Boundaries', '3 Guided Tours', '2D & List Fallback', '9 Category Pins', 'Amphibious Explorer']
          : ['23 Situs Geospasial', 'Batas 6 Puak', '3 Tur Terpandu', 'Mode 2D & Daftar', '9 Kategori Marker', 'Penjelajah Darat/Perahu'],
      href: `/peta${qs}`,
      cta: lang === 'en' ? 'Open 3D Map' : 'Buka Peta 3D',
    },
    {
      num: '02',
      tag: 'surat-batak-tutur',
      title: lang === 'en' ? 'Surat Batak & Kinship' : 'Surat Batak & Kekerabatan',
      subtitle:
        lang === 'en'
          ? 'Five regional script variants and Dalihan Na Tolu clan lineages.'
          : 'Lima varian aksara daerah dan kalkulator tutur Dalihan Na Tolu.',
      description:
        lang === 'en'
          ? 'Transliterate Latin text into logical-order Unicode Batak script (U+1BC0–U+1BFF) and trace kinship terms across 41+ clans.'
          : 'Konversi teks Latin ke Surat Batak Unicode (U+1BC0–U+1BFF) beserta Pangolat/Panongonan/Tompi, serta cek hubungan tutur antar marga.',
      deliverables:
        lang === 'en'
          ? ['5 Script Variants', 'BCP-47 Language Tags', '41+ Marga Tree', 'Kinship Checker', '14 Glossary Terms', 'Cultural Quiz']
          : ['5 Varian Aksara', 'Tag BCP-47 Resmi', 'Silsilah 41+ Marga', 'Cek Tutur Adat', '14 Entri Glosarium', 'Kuis Budaya'],
      href: `/script${qs}`,
      cta: lang === 'en' ? 'Try Script Converter' : 'Coba Konverter Aksara',
    },
    {
      num: '03',
      tag: 'arsip-galeri-terbuka',
      title: lang === 'en' ? 'Cultural Archive & Gallery' : 'Ensiklopedia & Galeri Budaya',
      subtitle:
        lang === 'en'
          ? 'Verified entries for Ulos, traditional houses, cuisine, and folk songs.'
          : 'Arsip terkurasi untuk Ulos, rumah adat, kuliner, dan lagu daerah.',
      description:
        lang === 'en'
          ? 'Every media card and cultural profile carries explicit licensing, regional context, and sensitivity notices for sacred traditions.'
          : 'Setiap profil budaya dan kartu galeri mencantumkan atribusi sumber, status lisensi terbuka, serta penandaan adat sakral yang jelas.',
      deliverables:
        lang === 'en'
          ? ['Licensed Media Gallery', 'Traditional Houses', 'Ulos & Weaving', 'Folk Song Lyrics', 'Sacred Content Guard', 'Bilingual ID/EN']
          : ['Galeri Berlisensi', 'Rumah Adat 6 Puak', 'Filosofi Ulos', 'Lirik & Audio Lagu', 'Penanda Konten Sakral', 'Dwibahasa ID/EN'],
      href: `/gallery${qs}`,
      cta: lang === 'en' ? 'Explore Gallery' : 'Jelajahi Galeri',
    },
  ];

  const faqs = [
    {
      id: '01',
      frame: 'tentang-platform.frame',
      q: lang === 'en' ? 'What is the Tanah Batak platform?' : 'Apa itu platform arsip Tanah Batak?',
      a:
        lang === 'en'
          ? 'Tanah Batak is an educational archive and interactive 3D map documenting the six Batak groups (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing), 23 geographic sites, and 41+ clans with verified cultural references.'
          : 'Tanah Batak adalah platform edukasi dan peta 3D interaktif yang merangkum warisan enam puak Batak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing), 23 situs geografis, serta 41+ marga dengan rujukan budaya terstruktur.',
    },
    {
      id: '02',
      frame: 'enam-puak.frame',
      q: lang === 'en' ? 'How are the 6 Batak Puak organized?' : 'Bagaimana pembagian 6 Puak di sini?',
      a:
        lang === 'en'
          ? 'Each puak (Toba, Karo, Simalungun, Pakpak, Angkola, Mandailing) has its own kinship terminology, architectural heritage, Ulos/textile tradition, script variant, and color-coded geographic territory.'
          : 'Setiap puak memiliki halaman profil khusus yang memuat istilah marga/merga, sistem kekerabatan (seperti Dalihan Na Tolu, Rakut Sitelu, atau Sulang Silima), varian Surat Batak, rumah adat, hingga titik geografisnya di peta.',
    },
    {
      id: '03',
      frame: 'surat-batak.frame',
      q: lang === 'en' ? 'Does the Surat Batak tool support all 5 variants?' : 'Apakah Surat Batak mendukung 5 varian daerah?',
      a:
        lang === 'en'
          ? 'Yes. The converter supports Toba, Karo, Simalungun, Pakpak, and Mandailing using Unicode U+1BC0–U+1BFF with Noto Sans Batak and proper Pangolat, Panongonan, and Tompi rules.'
          : 'Ya. Halaman Surat Batak mendukung varian Toba, Karo, Simalungun, Pakpak, dan Mandailing memakai blok Unicode U+1BC0–U+1BFF, font Noto Sans Batak, serta pemisahan Pangolat (U+1BF2), Panongonan (U+1BF3), dan Tompi (U+1BE6).',
    },
    {
      id: '04',
      frame: 'aksesibilitas-peta.frame',
      q: lang === 'en' ? 'Can I explore without dragging the 3D map?' : 'Bisakah menjelajah peta tanpa drag mouse atau WebGL?',
      a:
        lang === 'en'
          ? 'Yes. Every map action has keyboard-accessible zoom, compass, pan controls, a 2D flat mode, and a complete structured List Mode plus individual SSR pages for every site and category.'
          : 'Bisa. Peta dilengkapi kontrol non-drag (zoom, kompas, geser, toggle 2D/3D), Mode Daftar terstruktur, serta halaman SSR terpisah untuk setiap lokasi dan kategori sehingga nyaman di keyboard maupun pembaca layar.',
    },
    {
      id: '05',
      frame: 'lisensi-galeri.frame',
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
          ? 'Coordinate locked back to Toba archive grid.'
          : 'Bingkai dikembalikan ke titik arsip Kaldera Toba.',
      );
      window.setTimeout(() => setDragNote(null), 2200);
    }
    setDragOffset({ x: 0, y: 0 });
  };

  return (
    <div className="tb-landing">
      {/* Subtle archival background */}
      <div className="tb-atmosphere" aria-hidden="true" />
      <div className="tb-ulos-grid" aria-hidden="true" />

      {/* Floating Pill Topbar (NO top ruler bar!) */}
      <header className={`tb-topbar ${navHidden ? 'tb-topbar--hidden' : ''}`}>
        <Link href={`/peta${qs}`} className="tb-pill tb-status-pill">
          <span className="tb-status-dot" aria-hidden="true" />
          <span>{lang === 'en' ? '6 Regions · 23 Sites' : '6 Puak · 23 Situs'}</span>
          <span className="tb-pill-sep" aria-hidden="true" />
          <strong className="tb-status-cta">
            {lang === 'en' ? 'Explore 3D Map' : 'Jelajah Peta 3D'}
            <ArrowRight size={13} aria-hidden="true" />
          </strong>
        </Link>

        <nav aria-label={lang === 'en' ? 'Landing Navigation' : 'Navigasi Halaman Utama'} className="tb-pill tb-nav-pill">
          <a href="#top" className="tb-nav-link">
            {lang === 'en' ? 'Home' : 'Beranda'}
          </a>
          <a href="#galeri" className="tb-nav-link">
            {lang === 'en' ? 'Gallery' : 'Galeri'}
          </a>
          <a href="#arsip" className="tb-nav-link">
            {lang === 'en' ? 'Archive' : 'Arsip'}
          </a>
          <a href="#jelajah" className="tb-nav-link">
            {lang === 'en' ? 'Pillars' : 'Pilar'}
          </a>
          <a href="#jalur" className="tb-nav-link">
            {lang === 'en' ? 'Paths' : 'Jalur'}
          </a>
          <a href="#faq" className="tb-nav-link">
            FAQ
          </a>
          <Link href={`/peta${qs}`} className="tb-nav-cta">
            {lang === 'en' ? 'Open Map' : 'Peta 3D'}
          </Link>
        </nav>

        <div className="tb-pill tb-utility-pill">
          <button
            type="button"
            onClick={() => setLang((l) => (l === 'id' ? 'en' : 'id'))}
            className="tb-util-btn"
            aria-label={lang === 'en' ? 'Switch to Indonesian' : 'Ganti ke Bahasa Inggris'}
          >
            <Globe size={14} aria-hidden="true" />
            <span>{lang.toUpperCase()}</span>
          </button>
          <span className="tb-pill-sep" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            className="tb-util-btn"
            aria-label={darkMode ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
          >
            {darkMode ? <Sun size={14} aria-hidden="true" /> : <Moon size={14} aria-hidden="true" />}
          </button>
          <span className="tb-pill-sep" aria-hidden="true" />
          <Link href={`/script${qs}`} className="tb-util-link">
            <span lang="bbc-Batk" className="tb-util-batk">
              ᯖᯉᯂ᯲
            </span>
            <span>{lang === 'en' ? 'Script' : 'Aksara'}</span>
          </Link>
        </div>
      </header>

      <main id="main-content">
        {/* 1. HERO CANVAS */}
        <section id="top" className="tb-hero" aria-label="Tanah Batak Hero">
          <div className="tb-hero-corner tb-hero-corner--bl">
            <span>KALDERA TOBA · 2.60° LU, 98.80° BT</span>
            <span className="tb-corner-soft">
              {lang === 'en' ? 'North Sumatra Cultural Atlas' : 'Atlas Budaya & Geografi Sumatera Utara'}
            </span>
          </div>
          <div className="tb-hero-corner tb-hero-corner--br">
            <span>6 PUAK · 9 LAPISAN BUDAYA</span>
            <span className="tb-corner-soft">
              {lang === 'en' ? 'Verified Archive & 3D Terrain' : 'Arsip Terverifikasi & Diorama 3D'}
            </span>
          </div>

          <div className="tb-hero-col">
            {/* Selection Badge */}
            <div className="tb-sel-badge" role="note">
              <i className="tb-h tl" aria-hidden="true" />
              <i className="tb-h tr" aria-hidden="true" />
              <i className="tb-h bl" aria-hidden="true" />
              <i className="tb-h br" aria-hidden="true" />
              <span lang="bbc-Batk" className="tb-badge-batk">
                ᯖᯉᯂ᯲ ᯅᯖᯂ᯲
              </span>
              <span className="tb-badge-sep" aria-hidden="true" />
              <span>
                {lang === 'en'
                  ? '6 Batak Puak · 23 Cultural Sites'
                  : '6 Puak Batak · 23 Situs Budaya & Geografi'}
              </span>
            </div>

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
                transition: isDraggingSub ? 'none' : 'transform 480ms cubic-bezier(0.22, 1, 0.36, 1)',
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
                  ? 'Six regions around one volcanic highlands'
                  : 'Enam puak dalam satu lanskap budaya'}
              </h2>
            </div>

            <div className="tb-carousel-stage">
              <div className="tb-carousel-grid">
                {gallerySlides.map((slide, idx) => {
                  const isActive = idx === activeSlide;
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
                                backgroundImage: `linear-gradient(180deg, rgba(20, 18, 16, 0.42) 0%, rgba(20, 18, 16, 0.28) 45%, rgba(20, 18, 16, 0.78) 100%), url(${slide.imageUrl})`,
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
                            aria-label={`Buka profil Puak ${slide.name}`}
                          >
                            <ArrowUpRight size={16} aria-hidden="true" />
                          </Link>
                        </div>

                        <div className="tb-slide-art-center">
                          <span lang={slide.specimen.lang} className="tb-slide-batk">
                            {slide.specimen.script}
                          </span>
                          <span className="tb-slide-highlight">{slide.highlightLabel}</span>
                        </div>

                        <div className="tb-slide-art-foot">
                          <span>{slide.placeCount} {lang === 'en' ? 'sites' : 'situs'}</span>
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
                <div className="tb-carousel-dots" role="tablist" aria-label="Pilih Puak">
                  {gallerySlides.map((s, idx) => (
                    <button
                      key={s.slug}
                      type="button"
                      role="tab"
                      aria-selected={idx === activeSlide}
                      aria-label={`Puak ${s.name}`}
                      onClick={() => setActiveSlide(idx)}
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
                <span className="tb-cell-label">ARSIP.BATK</span>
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
                  <span>TANAH BATAK · SUMATERA UTARA</span>
                  <span className="tb-live-pill">
                    <i aria-hidden="true" />
                    {lang === 'en' ? 'Verified Seed Ready' : 'Arsip Aktif'}
                  </span>
                </div>
              </div>

              {/* Row 1 Right Top: Dark Metrics */}
              <div className="tb-cell tb-cell--metrics">
                <span className="tb-cell-label">STATISTIK</span>
                <div className="tb-metrics-grid">
                  <div className="tb-metric-row">
                    <span className="tb-metric-num">{bundle.puak.length}</span>
                    <span className="tb-metric-cap">{lang === 'en' ? 'Batak Puak' : 'Puak Batak'}</span>
                  </div>
                  <div className="tb-metric-row">
                    <span className="tb-metric-num">{bundle.places.length}</span>
                    <span className="tb-metric-cap">{lang === 'en' ? 'Geospatial Sites' : 'Situs Budaya'}</span>
                  </div>
                  <div className="tb-metric-row">
                    <span className="tb-metric-num">{bundle.clans.length}+</span>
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
                <div className="tb-script-tabs" role="tablist" aria-label="Pilih varian Surat Batak">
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
                <div className="tb-script-preview">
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
                <span className="tb-cell-label">GONDANG & GALERI</span>
                <div className="tb-eq-bars" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
                <h3 className="tb-cell-title">
                  {lang === 'en'
                    ? `${bundle.songs.length} Folk Songs & ${bundle.mediaGallery.length} Licensed Media`
                    : `${bundle.songs.length} Lagu Daerah & ${bundle.mediaGallery.length} Media Berlisensi`}
                </h3>
                <p className="tb-cell-desc">
                  {lang === 'en'
                    ? 'Complete with creator attribution, copyright classification, and bilingual lyrics.'
                    : 'Lengkap dengan atribusi pencipta, status hak cipta, dan transkrip lirik dwibahasa.'}
                </p>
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
                <span className="tb-cell-label">FALSAFAH ADAT</span>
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
                  <strong>eksplorasi-tanah-batak</strong>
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
                      puak-directory.json · 6 wilayah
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
                      peta-kaldera-toba.3d · 23 titik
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
                      <Link href={`/script${qs}`} className="tb-thread-file">surat-batak.batk</Link>
                      <Link href={`/kinship${qs}`} className="tb-thread-file">tutur-marga.tree</Link>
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
                      <Link href={`/quiz${qs}`} className="tb-thread-file">kuis-budaya.json</Link>
                      <Link href={`/gallery${qs}`} className="tb-thread-file">galeri-berlisensi.media</Link>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. TIGA PILAR UTAMA (HORIZONTAL / EXPANDABLE CARDS) */}
        <section id="jelajah" className="tb-pillars" aria-labelledby="tb-pillars-heading">
          <div className="tb-wrap">
            <div className="tb-sec-head">
              <span className="tb-eyebrow">{lang === 'en' ? 'Core Modules' : 'Pilar Utama Platform'}</span>
              <h2 id="tb-pillars-heading" className="tb-section-title">
                {lang === 'en' ? 'Three ways into Tanah Batak' : 'Tiga gerbang menuju arsip Tanah Batak'}
              </h2>
            </div>

            <div className="tb-pillars-track">
              {pillars.map((pillar, idx) => {
                const isOpen = expandedPillar === idx;
                return (
                  <article key={pillar.num} className="tb-pillar-card">
                    <div className="tb-pillar-frame-tag">
                      <span>{pillar.num} · {pillar.tag}</span>
                    </div>

                    <div className="tb-pillar-top">
                      <div className="tb-pillar-copy">
                        <span className="tb-pillar-num">{pillar.num}</span>
                        <h3>{pillar.title}</h3>
                        <p className="tb-pillar-sub">{pillar.subtitle}</p>
                        <p className="tb-pillar-desc">{pillar.description}</p>
                      </div>

                      <div className="tb-pillar-preview" aria-hidden="true">
                        <div className="tb-browser-chrome">
                          <span />
                          <span />
                          <span />
                        </div>
                        <div className="tb-preview-body">
                          <div className="tb-preview-pill">{pillar.tag}</div>
                          <div className="tb-preview-grid">
                            {pillar.deliverables.slice(0, 4).map((d) => (
                              <span key={d} className="tb-preview-tile">
                                {d}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="tb-pillar-actions">
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => setExpandedPillar(isOpen ? null : idx)}
                        className="tb-expand-btn"
                      >
                        <span>
                          {lang === 'en' ? 'See modules & coverage' : 'Lihat cakupan & fitur'}
                        </span>
                        <ChevronDown
                          size={16}
                          aria-hidden="true"
                          style={{
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 180ms ease',
                          }}
                        />
                      </button>

                      <Link href={pillar.href} className="btn-primary tb-pillar-cta">
                        <span>{pillar.cta}</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </div>

                    {isOpen && (
                      <div className="tb-pillar-drawer">
                        <div className="tb-deliverable-pills">
                          {pillar.deliverables.map((item) => (
                            <span key={item} className="tb-deliv-chip">
                              <Check size={13} aria-hidden="true" />
                              {item}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* 6. SOROTAN AKSARA & KUIS */}
        <section className="tb-spotlight" aria-labelledby="tb-spotlight-heading">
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
                    ? 'Write any Batak word, compare all five regional orthographies, or take the 6-question curated quiz with source explanations.'
                    : 'Ketik kata apa saja untuk melihat bentuk Surat Batak di lima puak, atau ikuti kuis budaya lengkap dengan penjelasan sumber rujukan.'}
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
                  <strong>Simbol restu & kehidupan</strong>
                </div>
                <div className="tb-stack-card tb-stack-card--mid">
                  <span>Rumah Bolon & Siwaluh Jabu</span>
                  <strong>Arsitektur tanpa paku besi</strong>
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
                <span className="tb-window-file">eksplorasi-tanah-batak.batk</span>
                <span className="tb-window-meta">WCAG 2.2 AA · SSR + WebGL</span>
              </div>

              <div className="tb-compare-cols">
                <div className="tb-compare-card">
                  <div className="tb-compare-head">
                    <strong>{lang === 'en' ? 'Directory & SSR Pages' : 'Mode Direktori & Riset'}</strong>
                    <span className="tb-mode-badge">{lang === 'en' ? 'TEXT-FIRST' : 'CEPAT & SEO'}</span>
                  </div>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '15+ dedicated category routes' : '15+ rute kategori khusus (Marga, Adat, Ulos, dll.)'}</li>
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

        {/* 8. SOROTAN SITUS & CATATAN BUDAYA */}
        <section className="tb-places-sec" aria-labelledby="tb-places-heading">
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
                  className="tb-place-card"
                  style={pl.imageUrl ? { padding: 0, overflow: 'hidden', gap: 0 } : undefined}
                >
                  {pl.imageUrl && (
                    <CulturalImage
                      src={pl.imageUrl}
                      alt={pl.imageAlt ?? pl.name}
                      variant="card"
                    />
                  )}
                  <div style={pl.imageUrl ? { padding: '18px 22px 22px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 } : { display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
                    <div className="tb-place-top">
                      <span className="tb-verified-pill">
                        {pl.elevationM ? `${pl.elevationM} mdpl` : 'Situs Adat'}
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
                  <span className="tb-frame-pill">jalur-eksplorasi.batk</span>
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
                          ? 'All 15+ SSR archives, script converter & kinship tree'
                          : 'Semua 15+ direktori SSR, aksara & kalkulator tutur'}
                    </span>
                  </div>
                </div>
                <div className="tb-lever-stats">
                  <span>{pathMode === 'map' ? '23' : `${bundle.clans.length}+`}</span>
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
              <div className="tb-lever-switch" role="group" aria-label="Pilih jalur eksplorasi">
                <button
                  type="button"
                  onClick={() => setPathMode('map')}
                  className={`tb-lever-opt ${pathMode === 'map' ? 'is-active' : ''}`}
                >
                  <Compass size={16} aria-hidden="true" />
                  <span>{lang === 'en' ? 'Visual 3D Map' : 'Jelajah Peta 3D'}</span>
                </button>
                <button
                  type="button"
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
                  <h4>{lang === 'en' ? 'Core Exploration' : 'Akses Inti'}</h4>
                  <ul>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '6 Batak Puak profiles' : 'Profil lengkap 6 Puak Batak'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? '23 verified cultural locations' : '23 lokasi geografis terverifikasi'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Light & Dark WCAG AA theme' : 'Tema Terang & Gelap WCAG 2.2 AA'}</li>
                    <li><Check size={15} aria-hidden="true" /> {lang === 'en' ? 'Bilingual ID / EN support' : 'Dukungan dwibahasa Indonesia / Inggris'}</li>
                  </ul>
                </div>

                <div className={`tb-lever-list ${pathMode === 'archive' ? 'is-highlighted' : ''}`}>
                  <h4>
                    {pathMode === 'map'
                      ? lang === 'en'
                        ? '3D Map Capabilities'
                        : 'Fitur Khusus Peta 3D'
                      : lang === 'en'
                        ? 'Research & Learning Tools'
                        : 'Alat Riset & Pembelajaran'}
                  </h4>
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
                return (
                  <div key={item.id} className={`tb-faq-item ${isOpen ? 'is-open' : ''}`}>
                    <span className="tb-faq-tab">{item.frame}</span>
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
                      <div className="tb-faq-body">
                        <p>{item.a}</p>
                        <span className="tb-faq-dim">880 × auto</span>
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
        <canvas ref={footerCanvasRef} className="tb-foot-canvas" aria-hidden="true" />
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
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
                  {lang === 'en' ? '6 Puak · 23 Sites' : '6 Puak · 23 Situs Aktif'}
                </span>
              </div>
            </div>

            <div className="tb-foot-nav">
              <div className="tb-fcol">
                <h4>{lang === 'en' ? 'Explore' : 'Eksplorasi'}</h4>
                <Link href={`/peta${qs}`}>{lang === 'en' ? '3D Map' : 'Peta 3D'}</Link>
                <Link href={`/puak${qs}`}>{lang === 'en' ? '6 Regions' : '6 Puak'}</Link>
                <Link href={`/clans${qs}`}>{lang === 'en' ? 'Clans' : 'Marga'}</Link>
                <Link href={`/customs${qs}`}>{lang === 'en' ? 'Customs' : 'Adat'}</Link>
                <Link href={`/history${qs}`}>{lang === 'en' ? 'History' : 'Sejarah'}</Link>
              </div>
              <div className="tb-fcol">
                <h4>{lang === 'en' ? 'Heritage' : 'Warisan'}</h4>
                <Link href={`/ulos${qs}`}>Ulos</Link>
                <Link href={`/houses${qs}`}>{lang === 'en' ? 'Houses' : 'Rumah Adat'}</Link>
                <Link href={`/dishes${qs}`}>{lang === 'en' ? 'Cuisine' : 'Kuliner'}</Link>
                <Link href={`/songs${qs}`}>{lang === 'en' ? 'Songs' : 'Lagu'}</Link>
                <Link href={`/figures${qs}`}>{lang === 'en' ? 'Figures' : 'Tokoh'}</Link>
              </div>
              <div className="tb-fcol">
                <h4>{lang === 'en' ? 'Tools' : 'Perangkat'}</h4>
                <Link href={`/script${qs}`}>{lang === 'en' ? 'Surat Batak' : 'Surat Batak'}</Link>
                <Link href={`/kinship${qs}`}>{lang === 'en' ? 'Kinship' : 'Kekerabatan'}</Link>
                <Link href={`/glossary${qs}`}>{lang === 'en' ? 'Glossary' : 'Glosarium'}</Link>
                <Link href={`/quiz${qs}`}>{lang === 'en' ? 'Quiz' : 'Kuis'}</Link>
                <Link href={`/gallery${qs}`}>{lang === 'en' ? 'Gallery' : 'Galeri'}</Link>
                <Link href="/admin">CMS</Link>
              </div>
            </div>
          </div>

          <div className="tb-foot-wordmark" aria-hidden="true">
            Tanah Batak
          </div>

          <div className="tb-foot-meta">
            <span>tanah-batak.archive · <span lang="bbc-Batk">ᯖᯉᯂ᯲ ᯅᯖᯂ᯲</span></span>
            <span>{lang === 'en' ? '6 Batak Puak · WCAG 2.2 AA' : '6 Puak Batak · WCAG 2.2 AA'}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
