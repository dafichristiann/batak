'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Compass,
  Edit3,
  Globe,
  Mail,
  MapPin,
  RotateCcw,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { PlaceDTO } from '@/lib/data';
import { withLang } from '@/lib/locale';
import { useMapStore } from '@/lib/store';
import { SiteHeader } from './SiteHeader';
import { SiteFooter } from './SiteFooter';

interface CreatorProfileData {
  name: string;
  role: string;
  location: string;
  bio: string;
  skills: string;
  email: string;
  github: string;
  website: string;
  photoDataUrl: string | null;
}

const STORAGE_KEY = 'tanah_batak_creator_profile_v1';
const DEFAULT_PHOTO_URL = '/images/dafi-christian.jpg';

const DEFAULT_PROFILE: CreatorProfileData = {
  name: 'Dafi Christian',
  role: 'Pencipta & Pengembang Platform Tanah Batak · Full-Stack & WebGL Architect',
  location: 'Sumatera Utara, Indonesia',
  bio: 'Pengembang perangkat lunak dan perancang visual interaktif yang membangun Peta 3D Kaldera Danau Toba, penjelajah amfibi Motor–Perahu–Pesawat, 23 situs budaya 6 Puak, serta arsip kekerabatan dan Surat Batak.',
  skills: 'Next.js, TypeScript, Three.js / WebGL, NestJS, GIS Kaldera Toba, Desain Interaktif',
  email: 'dafi.christian@tanah-batak.id',
  github: 'github.com/dafichristian',
  website: 'tanah-batak.id/profil',
  photoDataUrl: null,
};

/**
 * Halaman Profil Pribadi Dafi Christian lengkap dengan foto, biodata interaktif,
 * unggah foto lokal, daftar kontribusi karya, dan statistik paspor jelajah 3D.
 */
export function CreatorProfileClient({
  places,
  initialLang = 'id',
}: {
  places: PlaceDTO[];
  initialLang?: 'id' | 'en';
}) {
  const locale = useMapStore((s) => s.locale);
  const setLocale = useMapStore((s) => s.setLocale);
  const visitedPlaceSlugs = useMapStore((s) => s.visitedPlaceSlugs);
  const lang = locale === 'en' || initialLang === 'en' ? 'en' : 'id';

  const [profile, setProfile] = useState<CreatorProfileData>(DEFAULT_PROFILE);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<CreatorProfileData>(DEFAULT_PROFILE);
  const [photoStatus, setPhotoStatus] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMounted(true);
    if (initialLang === 'en') setLocale('en');
  }, [initialLang, setLocale]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CreatorProfileData>;
        const merged = { ...DEFAULT_PROFILE, ...parsed };
        setProfile(merged);
        setDraft(merged);
      }
    } catch {
      // Gunakan data bawaan bila penyimpanan lokal belum tersedia
    }
  }, []);

  const persistProfile = (next: CreatorProfileData) => {
    setProfile(next);
    setDraft(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Abaikan bila kuota penyimpanan penuh
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new window.Image();
      img.onload = () => {
        const size = 512;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) * 0.5;
        const sy = (img.height - minSide) * 0.5;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressedUrl = canvas.toDataURL('image/jpeg', 0.88);
        persistProfile({ ...profile, photoDataUrl: compressedUrl });
        setPhotoStatus(lang === 'en' ? 'Profile photo updated!' : 'Foto profil berhasil diperbarui!');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const activePhoto = profile.photoDataUrl ?? DEFAULT_PHOTO_URL;
  const skillTags = profile.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const effectiveVisitedSlugs = mounted ? visitedPlaceSlugs : [];
  const visitedCount = effectiveVisitedSlugs.length;
  const totalPlaces = Math.max(1, places.length);
  const progressPct = Math.min(100, Math.round((visitedCount / totalPlaces) * 100));

  const projectHighlights =
    lang === 'en'
      ? [
          {
            title: '3D Lake Toba Caldera Diorama',
            desc: '112×196 terrain mesh sculpted around Pusuk Buhit (~1,972 mdpl), Samosir Island, and Pangururan Aek Tano Ponggol canal.',
          },
          {
            title: 'Amphibious Vehicle Explorer',
            desc: 'Seamless transitions between trail motorcycle (with Space jump), Batak Solu boat (animated oars & V-wake), and FPP/TPP pioneer aircraft.',
          },
          {
            title: '23 Unique Batak Landmarks',
            desc: 'Custom 3D architectural models covering 6 Puak regions: Toba, Karo, Simalungun, Pakpak, Angkola, and Mandailing.',
          },
          {
            title: 'Tarombo & Surat Batak Tools',
            desc: '41+ clan genealogy explorer, Dalihan Na Tolu kinship checker, and 5-variant Batak script transliterator.',
          },
        ]
      : [
          {
            title: 'Diorama 3D Kaldera Danau Toba',
            desc: 'Kontur geologi 112×196 segmen mencakup puncak Pusuk Buhit (~1.972 mdpl), Pulau Samosir, dan kanal Pangururan.',
          },
          {
            title: 'Penjelajah Amfibi Motor · Perahu · Pesawat',
            desc: 'Motor trail (loncat Spasi & asap knalpot), Perahu Solu (dayung elips & riak ombak V), hingga pesawat perintis FPP/TPP.',
          },
          {
            title: '23 Arsitektur Budaya Unik 6 Puak',
            desc: 'Miniatur 3D otentik lintas Toba, Karo, Simalungun, Pakpak, Angkola, dan Mandailing tertanam presisi di lereng.',
          },
          {
            title: 'Mesin Tarombo & Surat Batak',
            desc: 'Silsilah 41+ marga, pemeriksa tutur kekerabatan Dalihan Na Tolu, serta transliterator 5 varian Aksara Batak.',
          },
        ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg-canvas)', color: 'var(--color-text-primary)' }}>
      <SiteHeader active="profil" lang={lang} />

      <main id="main-content" style={{ maxWidth: '1180px', margin: '0 auto', padding: '32px 16px 40px' }}>
        {/* Kartu Identitas Utama */}
        <section
          aria-label={lang === 'en' ? 'Creator Identity Card' : 'Kartu Profil Dafi Christian'}
          className="card-surface"
          style={{
            borderRadius: '18px',
            padding: '24px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))',
            gap: '24px',
            alignItems: 'center',
            marginBottom: '20px',
          }}
        >
          {/* Kolom Foto Profil */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '230px',
                height: '230px',
                borderRadius: '20px',
                overflow: 'hidden',
                border: '3px solid var(--color-accent-primary)',
                boxShadow: '0 14px 34px rgba(31, 26, 23, 0.16)',
                background: 'var(--color-surface-subtle)',
                position: 'relative',
              }}
            >
              {profile.photoDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={profile.photoDataUrl}
                  alt={lang === 'en' ? `Portrait of ${profile.name}` : `Foto Profil ${profile.name}`}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <Image
                  src={activePhoto}
                  alt={lang === 'en' ? `Portrait of ${profile.name}` : `Foto Profil ${profile.name}`}
                  fill
                  sizes="230px"
                  style={{ objectFit: 'cover' }}
                  priority
                />
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="visually-hidden"
              aria-label="Unggah foto profil baru"
            />

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-secondary"
                style={{ minHeight: '34px', fontSize: '0.77rem', padding: '0 12px', borderRadius: '999px' }}
              >
                <Camera size={14} aria-hidden="true" />
                <span>{lang === 'en' ? 'Upload My Photo' : 'Ganti Foto Saya'}</span>
              </button>
              {profile.photoDataUrl && (
                <button
                  type="button"
                  onClick={() => {
                    persistProfile({ ...profile, photoDataUrl: null });
                    setPhotoStatus(lang === 'en' ? 'Restored default portrait.' : 'Kembali ke foto studio bawaan.');
                  }}
                  className="btn-topbar btn-topbar--bordered"
                  style={{ minHeight: '34px', fontSize: '0.75rem', padding: '0 10px' }}
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            {photoStatus && (
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: 'var(--color-accent-primary)' }}>
                {photoStatus}
              </span>
            )}
          </div>

          {/* Kolom Biodata & Aksi */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
              <div>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    color: 'var(--color-accent-secondary)',
                  }}
                >
                  <User size={13} aria-hidden="true" />
                  {lang === 'en' ? 'Creator & Explorer Profile' : 'Profil Pencipta & Penjelajah'}
                </span>
                <h1 style={{ margin: '4px 0 6px', fontSize: 'clamp(1.65rem, 3vw, 2.2rem)', lineHeight: 1.15 }}>
                  {profile.name}
                </h1>
              </div>

              <button
                type="button"
                onClick={() => {
                  setDraft(profile);
                  setEditing((v) => !v);
                }}
                className="btn-topbar btn-topbar--bordered"
                style={{ minHeight: '34px', padding: '0 12px' }}
              >
                {editing ? <X size={14} aria-hidden="true" /> : <Edit3 size={14} aria-hidden="true" />}
                <span>{editing ? (lang === 'en' ? 'Cancel' : 'Batal') : lang === 'en' ? 'Edit Profile' : 'Edit Profil'}</span>
              </button>
            </div>

            <p style={{ margin: '0 0 8px', fontSize: '0.94rem', fontWeight: 700, color: 'var(--color-accent-primary)' }}>
              {profile.role}
            </p>
            <p style={{ margin: '0 0 12px', display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: 'var(--color-text-secondary)' }}>
              <MapPin size={14} aria-hidden="true" />
              <span>{profile.location}</span>
            </p>
            <p style={{ margin: '0 0 14px', fontSize: '0.88rem', lineHeight: 1.58, color: 'var(--color-text-secondary)' }}>
              {profile.bio}
            </p>

            {/* Tag Keahlian */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '16px' }}>
              {skillTags.map((tag) => (
                <span
                  key={tag}
                  style={{
                    fontSize: '0.73rem',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    background: 'var(--color-surface-subtle)',
                    border: '1px solid var(--color-border-subtle)',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Tautan Kontak & Jelajah */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <Link href={withLang('/peta', lang)} className="btn-primary" style={{ minHeight: '38px', fontSize: '0.82rem', borderRadius: '999px', padding: '0 16px' }}>
                <Compass size={15} aria-hidden="true" />
                <span>{lang === 'en' ? 'Explore 3D Toba Map' : 'Jelajahi Peta 3D'}</span>
              </Link>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.78rem',
                  color: 'var(--color-text-secondary)',
                  padding: '6px 10px',
                  borderRadius: '999px',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                <Mail size={13} aria-hidden="true" />
                {profile.email}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  fontSize: '0.78rem',
                  color: 'var(--color-text-secondary)',
                  padding: '6px 10px',
                  borderRadius: '999px',
                  border: '1px solid var(--color-border-subtle)',
                }}
              >
                <Globe size={13} aria-hidden="true" />
                {profile.github}
              </span>
            </div>
          </div>
        </section>

        {/* Formulir Edit Biodata */}
        {editing && (
          <section
            aria-label="Edit Profil Dafi Christian"
            className="card-surface"
            style={{ borderRadius: '16px', padding: '20px', marginBottom: '20px' }}
          >
            <h2 style={{ margin: '0 0 14px', fontSize: '1.05rem' }}>
              {lang === 'en' ? 'Customize Profile Details' : 'Ubah Biodata & Tautan'}
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '12px' }}>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.78rem', fontWeight: 600 }}>
                <span>{lang === 'en' ? 'Full Name' : 'Nama Lengkap'}</span>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.78rem', fontWeight: 600 }}>
                <span>{lang === 'en' ? 'Role / Title' : 'Peran / Profesi'}</span>
                <input
                  type="text"
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.78rem', fontWeight: 600 }}>
                <span>{lang === 'en' ? 'Location' : 'Domisili / Asal'}</span>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.78rem', fontWeight: 600 }}>
                <span>{lang === 'en' ? 'Email / Contact' : 'Email / Kontak'}</span>
                <input
                  type="text"
                  value={draft.email}
                  onChange={(e) => setDraft({ ...draft, email: e.target.value })}
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.78rem', fontWeight: 600, gridColumn: '1 / -1' }}>
                <span>{lang === 'en' ? 'Skills (comma separated)' : 'Keahlian (pisahkan dengan koma)'}</span>
                <input
                  type="text"
                  value={draft.skills}
                  onChange={(e) => setDraft({ ...draft, skills: e.target.value })}
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'inherit' }}
                />
              </label>
              <label style={{ display: 'grid', gap: '4px', fontSize: '0.78rem', fontWeight: 600, gridColumn: '1 / -1' }}>
                <span>{lang === 'en' ? 'About Me' : 'Tentang Saya'}</span>
                <textarea
                  rows={3}
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                  style={{ padding: '8px 10px', borderRadius: '8px', border: '1px solid var(--color-border-strong)', background: 'var(--color-surface-subtle)', color: 'inherit', fontFamily: 'inherit' }}
                />
              </label>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '14px' }}>
              <button
                type="button"
                onClick={() => {
                  persistProfile(draft);
                  setEditing(false);
                }}
                className="btn-primary"
                style={{ minHeight: '36px', fontSize: '0.8rem', borderRadius: '999px', padding: '0 16px' }}
              >
                <Check size={14} aria-hidden="true" />
                <span>{lang === 'en' ? 'Save Profile' : 'Simpan Profil'}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="btn-secondary"
                style={{ minHeight: '36px', fontSize: '0.8rem', borderRadius: '999px', padding: '0 14px' }}
              >
                <span>{lang === 'en' ? 'Cancel' : 'Batal'}</span>
              </button>
            </div>
          </section>
        )}

        {/* Grid Paspor Jelajah 3D & Jejak Karya */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(280px, 100%), 1fr))', gap: '16px' }}>
          {/* Jejak Paspor Eksplorasi Peta 3D */}
          <section className="card-surface" style={{ borderRadius: '16px', padding: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h2 style={{ margin: 0, fontSize: '1.02rem' }}>
                {lang === 'en' ? '3D Exploration Passport' : 'Paspor Jelajah 3D Toba'}
              </h2>
              <span style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--color-accent-primary)' }}>
                {visitedCount}/{totalPlaces}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              style={{
                height: '8px',
                borderRadius: '999px',
                background: 'var(--color-surface-subtle)',
                overflow: 'hidden',
                marginBottom: '12px',
              }}
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  height: '100%',
                  background: 'var(--color-accent-primary)',
                  transition: 'width 240ms ease',
                }}
              />
            </div>
            <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'var(--color-text-secondary)' }}>
              {lang === 'en'
                ? 'Sites discovered during Motorcycle, Boat, and Pioneer Plane exploration across the 6 Batak regions:'
                : 'Daftar lokasi budaya yang telah disinggahi saat mengendarai Motor, Perahu Solu, maupun Pesawat di 6 Puak Batak:'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {places.slice(0, 12).map((pl) => {
                const visited = effectiveVisitedSlugs.includes(pl.slug);
                return (
                  <Link
                    key={pl.slug}
                    href={withLang(`/peta?place=${pl.slug}`, lang)}
                    style={{
                      fontSize: '0.73rem',
                      fontWeight: 600,
                      padding: '4px 9px',
                      borderRadius: '999px',
                      textDecoration: 'none',
                      background: visited ? 'var(--color-accent-primary)' : 'var(--color-surface-subtle)',
                      color: visited ? 'var(--color-text-on-accent)' : 'var(--color-text-secondary)',
                      border: '1px solid var(--color-border-subtle)',
                    }}
                  >
                    {visited ? '✓ ' : ''}
                    {pl.name}
                  </Link>
                );
              })}
            </div>
          </section>

          {/* Kontribusi & Karya Utama */}
          <section className="card-surface" style={{ borderRadius: '16px', padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '12px' }}>
              <Sparkles size={16} aria-hidden="true" style={{ color: 'var(--color-accent-secondary)' }} />
              <h2 style={{ margin: 0, fontSize: '1.02rem' }}>
                {lang === 'en' ? 'Key Contributions on Tanah Batak' : 'Karya & Fitur yang Dikembangkan'}
              </h2>
            </div>
            <div style={{ display: 'grid', gap: '10px' }}>
              {projectHighlights.map((item) => (
                <div
                  key={item.title}
                  style={{
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: 'var(--color-surface-subtle)',
                    border: '1px solid var(--color-border-subtle)',
                  }}
                >
                  <strong style={{ display: 'block', fontSize: '0.84rem', marginBottom: '2px' }}>{item.title}</strong>
                  <span style={{ fontSize: '0.77rem', lineHeight: 1.45, color: 'var(--color-text-secondary)' }}>
                    {item.desc}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <SiteFooter lang={lang} />
    </div>
  );
}
