import fs from 'node:fs';
import path from 'node:path';

export interface SeedImageMeta {
  url: string;
  alt: { id: string; en?: string };
  credit?: string;
  license?: string;
  objectPosition?: string;
  objectFit?: 'cover' | 'contain';
}

export interface SeedData {
  sources: Array<{
    id: string;
    citation: string;
    url?: string;
    author?: string;
    year?: number;
  }>;
  puak: Array<{
    id: string;
    slug: string;
    name: { id: string; en?: string };
    clanTerm: { id: string; en?: string };
    kinshipSystem: { id: string; en?: string };
    scriptVariant: 'toba' | 'karo' | 'simalungun' | 'pakpak' | 'mandailing';
    scriptLabel: { id: string; en?: string };
    colorLightHex: string;
    colorDarkHex: string;
    summary: { id: string; en?: string };
    center: [number, number];
    mvpReady: boolean;
  }>;
  places: Array<{
    id: string;
    slug: string;
    name: { id: string; en?: string };
    kind: string;
    isCrossPuak: boolean;
    puakSlugs: string[];
    lat: number;
    lng: number;
    elevationM?: number;
    description: { id: string; en?: string };
    image?: SeedImageMeta;
    gallery?: Array<SeedImageMeta & { caption?: { id: string; en?: string } }>;
  }>;
  clans: Array<{
    slug: string;
    name: string;
    aliases: string[];
    puakSlugs: string[];
    originPlace: string;
    parentSlug: string | null;
    isLineageRoot?: boolean;
    lineageGroup?: string;
    subBranches?: string[];
    relatedClans?: string[];
    padanClans?: Array<{ slug?: string; name: string; note: string }>;
    story: string | { id: string; en?: string };
    image?: SeedImageMeta;
  }>;
  customs: Array<{
    slug: string;
    puakSlug: string;
    category: string;
    sensitivity: 'public' | 'culturally_sensitive' | 'sacred_restricted';
    placeSlugs: string[];
    title: { id: string; en?: string };
    body: { id: string; en?: string };
  }>;
  songs: Array<{
    slug: string;
    title: string;
    puakSlug: string;
    composer?: string;
    composerDeathYear?: number;
    year?: number;
    copyrightStatus: 'public_domain' | 'traditional_ebt' | 'licensed' | 'metadata_link_only';
    officialUrl?: string;
    placeSlugs: string[];
    desc: string;
  }>;
  historyEvents: Array<{
    slug: string;
    puakSlug: string;
    placeSlugs: string[];
    eventDate?: string;
    yearStart?: number;
    yearEnd?: number;
    eraLabel?: { id: string; en?: string };
    title: { id: string; en?: string };
    body: { id: string; en?: string };
  }>;
  ulos: Array<{
    slug: string;
    puakSlug: string;
    localTerm: string;
    placeSlugs: string[];
    title: { id: string; en?: string };
    motif: { id: string; en?: string };
    meaning: { id: string; en?: string };
    ceremonialUse: { id: string; en?: string };
  }>;
  dishes: Array<{
    slug: string;
    puakSlug: string;
    dietaryStatus: 'halal' | 'non_halal' | 'halal_variant';
    placeSlugs: string[];
    title: { id: string; en?: string };
    ingredients: { id: string; en?: string };
    body: { id: string; en?: string };
  }>;
  tourismRoutes: Array<{
    slug: string;
    puakSlug: string;
    placeSlugs: string[];
    title: { id: string; en?: string };
    durationLabel: { id: string; en?: string };
    bestSeason?: { id: string; en?: string };
    tips: { id: string; en?: string };
    body: { id: string; en?: string };
    stops: string[];
  }>;
  figures: Array<{
    slug: string;
    puakSlug: string;
    placeSlugs: string[];
    name: string;
    lifespan?: string;
    roleLabel: { id: string; en?: string };
    biography: { id: string; en?: string };
  }>;
  houses: Array<{
    slug: string;
    puakSlug: string;
    placeSlugs: string[];
    name: { id: string; en?: string };
    architectureStyle: string;
    description: { id: string; en?: string };
    parts: string[];
  }>;
  glossaryTerms: Array<{
    slug: string;
    puakSlug: string;
    term: string;
    phonetic?: string;
    variants: string[];
    definition: { id: string; en?: string };
  }>;
  guidedTours: Array<{
    slug: string;
    puakSlug: string;
    durationMinutes: number;
    title: { id: string; en?: string };
    description: { id: string; en?: string };
    stops: Array<{
      placeSlug: string;
      zoom: number;
      pitch: number;
      bearing: number;
      caption: { id: string; en?: string };
    }>;
  }>;
  quizQuestions: Array<{
    slug: string;
    puakSlug: string;
    topic: string;
    sourceId: string;
    prompt: { id: string; en?: string };
    explanation: { id: string; en?: string };
    options: Array<{ id: string; en?: string; isCorrect: boolean }>;
  }>;
  mediaGallery: Array<{
    id: string;
    slug: string;
    title: { id: string; en?: string };
    mediaType: 'image' | 'audio';
    puakSlug: string;
    placeSlug: string;
    licenseType: string;
    licenseUrl: string;
    attribution: string;
    altText: { id: string; en?: string };
    caption: { id: string; en?: string };
    accentPalette: string[];
    imageUrl?: string;
  }>;
}

export function loadMvpSeed(): SeedData {
  const candidates = [
    path.resolve(process.cwd(), 'infra/seed/mvp-seed.json'),
    path.resolve(process.cwd(), '../../infra/seed/mvp-seed.json'),
    path.resolve(__dirname, '../../../../infra/seed/mvp-seed.json'),
  ];
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      const mvp = JSON.parse(fs.readFileSync(p, 'utf8'));
      const fase2Path = path.join(path.dirname(p), 'fase2-seed.json');
      const fase3Path = path.join(path.dirname(p), 'fase3-seed.json');
      const fase2 = fs.existsSync(fase2Path) ? JSON.parse(fs.readFileSync(fase2Path, 'utf8')) : {};
      const fase3 = fs.existsSync(fase3Path) ? JSON.parse(fs.readFileSync(fase3Path, 'utf8')) : {};
      return {
        ...mvp,
        ulos: fase2.ulos ?? [],
        dishes: fase2.dishes ?? [],
        tourismRoutes: fase2.tourismRoutes ?? [],
        figures: fase2.figures ?? [],
        houses: fase2.houses ?? [],
        glossaryTerms: fase2.glossaryTerms ?? [],
        guidedTours: fase3.guidedTours ?? [],
        quizQuestions: fase3.quizQuestions ?? [],
        mediaGallery: fase3.mediaGallery ?? [],
      } as SeedData;
    }
  }
  throw new Error(`mvp-seed.json not found in candidates: ${candidates.join(', ')}`);
}
