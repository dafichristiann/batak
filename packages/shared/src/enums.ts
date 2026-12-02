export const CONTENT_STATUSES = ['draft', 'review', 'published', 'archived'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const VERIFICATION_STATUSES = ['unverified', 'pending', 'verified', 'disputed'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const SENSITIVITY_LEVELS = ['public', 'culturally_sensitive', 'sacred_restricted'] as const;
export type SensitivityLevel = (typeof SENSITIVITY_LEVELS)[number];

export const CONTENT_ENTITY_TYPES = [
  'puak',
  'place',
  'clan',
  'custom',
  'song',
  'history_event',
  'ulos',
  'dish',
  'tourism',
  'figure',
  'house',
  'glossary',
] as const;
export type ContentEntityType = (typeof CONTENT_ENTITY_TYPES)[number];

export const MVP_HOTSPOT_TYPES = ['clan', 'custom', 'song', 'history_event'] as const;
export type MvpHotspotType = (typeof MVP_HOTSPOT_TYPES)[number];

export const ALL_HOTSPOT_TYPES = [
  'clan',
  'custom',
  'song',
  'history_event',
  'ulos',
  'dish',
  'tourism',
  'figure',
  'house',
] as const;
export type HotspotType = (typeof ALL_HOTSPOT_TYPES)[number];

export const SUPPORTED_LOCALES = ['id', 'en'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DISH_DIETARY_STATUSES = ['halal', 'non_halal', 'halal_variant'] as const;
export type DishDietaryStatus = (typeof DISH_DIETARY_STATUSES)[number];

export const PLACE_KINDS = [
  'natural',
  'historic',
  'village',
  'heritage_building',
  'city',
  'hub',
] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export const CUSTOM_CATEGORIES = [
  'pernikahan',
  'kelahiran',
  'kematian',
  'pesta',
  'kekerabatan',
] as const;
export type CustomCategory = (typeof CUSTOM_CATEGORIES)[number];

export const SONG_COPYRIGHT_STATUSES = [
  'public_domain',
  'traditional_ebt',
  'licensed',
  'metadata_link_only',
] as const;
export type SongCopyrightStatus = (typeof SONG_COPYRIGHT_STATUSES)[number];

export const SCRIPT_VARIANTS = [
  'toba',
  'karo',
  'simalungun',
  'pakpak',
  'mandailing',
] as const;
export type ScriptVariant = (typeof SCRIPT_VARIANTS)[number];

export const CORRECTION_CATEGORIES = [
  'fakta_adat',
  'marga_silsilah',
  'lokasi',
  'hak_cipta',
  'konten_sakral',
  'lainnya',
] as const;
export type CorrectionCategory = (typeof CORRECTION_CATEGORIES)[number];

export const USER_ROLES = ['editor', 'reviewer', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const REVISION_STATUSES = [
  'draft',
  'review',
  'verified',
  'rejected',
  'published',
  'superseded',
] as const;
export type RevisionStatus = (typeof REVISION_STATUSES)[number];

export const ALLOWED_MEDIA_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
  'audio/mpeg',
  'audio/ogg',
  'audio/mp4',
  'audio/wav',
] as const;

export const BATAK_BCP47_TAGS = {
  toba: { latin: 'bbc', script: 'bbc-Batk' },
  karo: { latin: 'btx', script: 'btx-Batk' },
  simalungun: { latin: 'bts', script: 'bts-Batk' },
  pakpak: { latin: 'btd', script: 'btd-Batk' },
  mandailing: { latin: 'btm', script: 'btm-Batk' },
  angkola: { latin: 'akb', script: 'akb-Batk' },
} as const;
