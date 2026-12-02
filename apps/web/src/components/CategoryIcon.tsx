import {
  Compass,
  Landmark,
  Music,
  Shield,
  Sparkles,
  Users,
  Utensils,
  UserCheck,
  Home,
} from 'lucide-react';
import type { ContentEntityType } from '@tanah-batak/shared';

export function CategoryIcon({
  type,
  size = 16,
}: {
  type: ContentEntityType;
  size?: number;
}) {
  switch (type) {
    case 'clan':
      return <Shield size={size} aria-hidden="true" />;
    case 'custom':
      return <Users size={size} aria-hidden="true" />;
    case 'song':
      return <Music size={size} aria-hidden="true" />;
    case 'history_event':
      return <Landmark size={size} aria-hidden="true" />;
    case 'ulos':
      return <Sparkles size={size} aria-hidden="true" />;
    case 'dish':
      return <Utensils size={size} aria-hidden="true" />;
    case 'tourism':
      return <Compass size={size} aria-hidden="true" />;
    case 'figure':
      return <UserCheck size={size} aria-hidden="true" />;
    case 'house':
      return <Home size={size} aria-hidden="true" />;
    default:
      return <Landmark size={size} aria-hidden="true" />;
  }
}

export const CATEGORY_LABELS: Record<string, string> = {
  clan: 'Marga / Merga',
  custom: 'Adat & Kekerabatan',
  song: 'Lagu & Musik',
  history_event: 'Sejarah & Linimasa',
  ulos: 'Ulos & Tenun',
  dish: 'Kuliner Khas',
  tourism: 'Wisata & Rute',
  figure: 'Tokoh Penting',
  house: 'Rumah Adat',
  glossary: 'Glosarium',
  place: 'Lokasi',
  puak: 'Puak',
};

export const CATEGORY_LABELS_EN: Record<string, string> = {
  clan: 'Clans (Marga)',
  custom: 'Customs & Kinship',
  song: 'Songs & Music',
  history_event: 'History & Timeline',
  ulos: 'Ulos Textiles',
  dish: 'Traditional Cuisine',
  tourism: 'Tourism & Routes',
  figure: 'Historical Figures',
  house: 'Traditional Houses',
  glossary: 'Glossary',
  place: 'Place',
  puak: 'Region',
};

export const SHORT_CATEGORY_LABELS: Record<string, string> = {
  clan: 'Marga',
  custom: 'Adat',
  song: 'Lagu',
  history_event: 'Sejarah',
  ulos: 'Ulos',
  dish: 'Kuliner',
  tourism: 'Wisata',
  figure: 'Tokoh',
  house: 'Rumah Adat',
};

export const SHORT_CATEGORY_LABELS_EN: Record<string, string> = {
  clan: 'Clans',
  custom: 'Customs',
  song: 'Songs',
  history_event: 'History',
  ulos: 'Ulos',
  dish: 'Cuisine',
  tourism: 'Tourism',
  figure: 'Figures',
  house: 'Houses',
};

export function getCategoryLabel(type: string, lang: 'id' | 'en' = 'id'): string {
  return (lang === 'en' ? CATEGORY_LABELS_EN[type] : CATEGORY_LABELS[type]) ?? type;
}

export function getShortCategoryLabel(type: string, lang: 'id' | 'en' = 'id'): string {
  return (lang === 'en' ? SHORT_CATEGORY_LABELS_EN[type] : SHORT_CATEGORY_LABELS[type]) ?? getCategoryLabel(type, lang);
}
