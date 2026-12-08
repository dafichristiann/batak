import fs from 'node:fs';
import path from 'node:path';
import type { ContentEntityType, DishDietaryStatus, SupportedLocale } from '@tanah-batak/shared';

export interface WithImageMeta {
  imageUrl?: string;
  imageAlt?: string;
  imageCredit?: string;
  imageLicense?: string;
  imageObjectPosition?: string;
  imageObjectFit?: 'cover' | 'contain';
}

export interface PuakDTO extends WithImageMeta {
  id: string;
  slug: string;
  name: string;
  summary: string;
  clanTerm: string;
  kinshipSystem: string;
  scriptVariant: 'toba' | 'karo' | 'simalungun' | 'pakpak' | 'mandailing';
  scriptLabel: string;
  colorLightHex: string;
  colorDarkHex: string;
  center: [number, number];
  mvpReady: boolean;
}

export interface PlaceGalleryItem {
  url: string;
  alt: string;
  caption: string;
  credit?: string;
  license?: string;
}

export interface ClanPadanLink {
  slug?: string;
  name: string;
  note: string;
}

export interface PlaceDTO extends WithImageMeta {
  id: string;
  slug: string;
  name: string;
  kind: string;
  isCrossPuak: boolean;
  puakSlugs: string[];
  lat: number;
  lng: number;
  elevationM?: number;
  description?: string;
  contentTypes: ContentEntityType[];
  contentCount: number;
  gallery?: PlaceGalleryItem[];
}

export interface ClanDTO extends WithImageMeta {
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
  padanClans?: ClanPadanLink[];
  story: string;
}

export interface CustomDTO extends WithImageMeta {
  slug: string;
  puakSlug: string;
  category: string;
  sensitivity: 'public' | 'culturally_sensitive' | 'sacred_restricted';
  placeSlugs: string[];
  title: string;
  body: string;
}

export interface SongDTO extends WithImageMeta {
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
}

export interface HistoryEventDTO extends WithImageMeta {
  slug: string;
  puakSlug: string;
  placeSlugs: string[];
  eventDate?: string;
  yearStart?: number;
  yearEnd?: number;
  eraLabel?: string;
  title: string;
  body: string;
}

export interface UlosDTO extends WithImageMeta {
  slug: string;
  puakSlug: string;
  localTerm: string;
  placeSlugs: string[];
  title: string;
  motif: string;
  meaning: string;
  ceremonialUse: string;
}

export interface DishDTO extends WithImageMeta {
  slug: string;
  puakSlug: string;
  dietaryStatus: DishDietaryStatus;
  placeSlugs: string[];
  title: string;
  ingredients: string;
  body: string;
}

export interface TourismRouteDTO extends WithImageMeta {
  slug: string;
  puakSlug: string;
  placeSlugs: string[];
  title: string;
  durationLabel: string;
  bestSeason?: string;
  tips: string;
  body: string;
  stops: string[];
}

export interface FigureDTO extends WithImageMeta {
  slug: string;
  puakSlug: string;
  placeSlugs: string[];
  name: string;
  lifespan?: string;
  roleLabel: string;
  biography: string;
}

export interface HouseDTO extends WithImageMeta {
  slug: string;
  puakSlug: string;
  placeSlugs: string[];
  name: string;
  architectureStyle: string;
  description: string;
  parts: string[];
}

export interface GlossaryTermDTO {
  slug: string;
  puakSlug: string;
  term: string;
  phonetic?: string;
  variants: string[];
  definition: string;
}

export interface GuidedTourStopDTO {
  placeSlug: string;
  placeName: string;
  lat: number;
  lng: number;
  zoom: number;
  pitch: number;
  bearing: number;
  caption: string;
  visualCue?: string;
  elevationMeters?: number;
}

export interface GuidedTourDTO {
  slug: string;
  puakSlug: string;
  durationMinutes: number;
  title: string;
  description: string;
  stops: GuidedTourStopDTO[];
}

export interface QuizQuestionDTO {
  slug: string;
  puakSlug: string;
  topic: string;
  prompt: string;
  explanation: string;
  sourceCitation: string;
  options: Array<{ label: string; isCorrect: boolean }>;
}

export interface MediaGalleryDTO {
  id: string;
  slug: string;
  title: string;
  mediaType: 'image' | 'audio';
  puakSlug: string;
  placeSlug: string;
  licenseType: string;
  licenseUrl: string;
  attribution: string;
  altText: string;
  caption: string;
  accentPalette: string[];
  imageUrl?: string;
}

export interface SourceDTO {
  id: string;
  citation: string;
  url?: string;
  author?: string;
  year?: number;
}

export interface SeedEntityCounts {
  sources: number;
  puak: number;
  places: number;
  clans: number;
  customs: number;
  songs: number;
  historyEvents: number;
  ulos: number;
  dishes: number;
  tourismRoutes: number;
  figures: number;
  houses: number;
  glossaryTerms: number;
  guidedTours: number;
  quizQuestions: number;
  mediaGallery: number;
  puakSiteCounts?: Record<string, number>;
}

export interface SeedBundle {
  locale: SupportedLocale;
  sources: SourceDTO[];
  puak: PuakDTO[];
  places: PlaceDTO[];
  clans: ClanDTO[];
  customs: CustomDTO[];
  songs: SongDTO[];
  historyEvents: HistoryEventDTO[];
  ulos: UlosDTO[];
  dishes: DishDTO[];
  tourismRoutes: TourismRouteDTO[];
  figures: FigureDTO[];
  houses: HouseDTO[];
  glossaryTerms: GlossaryTermDTO[];
  guidedTours: GuidedTourDTO[];
  quizQuestions: QuizQuestionDTO[];
  mediaGallery: MediaGalleryDTO[];
  entityCounts?: SeedEntityCounts;
}

function pickLoc(val: { id: string; en?: string } | string | undefined, lang: SupportedLocale): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (lang === 'en' && val.en && val.en.trim().length > 0) return val.en;
  return val.id;
}

function pickImageMeta(rawImage: any, lang: SupportedLocale): WithImageMeta {
  if (!rawImage || typeof rawImage.url !== 'string') return {};
  return {
    imageUrl: rawImage.url,
    imageAlt: pickLoc(rawImage.alt, lang),
    imageCredit: rawImage.credit,
    imageLicense: rawImage.license,
    imageObjectPosition: rawImage.objectPosition,
    imageObjectFit: rawImage.objectFit,
  };
}

const seedBundleCache = new Map<SupportedLocale, SeedBundle>();
let cachedRawFiles: { raw: any; fase2: any; fase3: any } | null = null;
let cachedPuakGeo: any | undefined;

function loadRawSeedFiles() {
  if (cachedRawFiles) return cachedRawFiles;
  const candidates = [
    path.resolve(process.cwd(), 'infra/seed/mvp-seed.json'),
    path.resolve(process.cwd(), '../../infra/seed/mvp-seed.json'),
  ];
  const file = candidates.find((c) => fs.existsSync(c));
  if (!file) {
    throw new Error('mvp-seed.json not found for SSR data loading');
  }
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
  const fase2Path = path.join(path.dirname(file), 'fase2-seed.json');
  const fase3Path = path.join(path.dirname(file), 'fase3-seed.json');
  const fase2 = fs.existsSync(fase2Path) ? JSON.parse(fs.readFileSync(fase2Path, 'utf8')) : {};
  const fase3 = fs.existsSync(fase3Path) ? JSON.parse(fs.readFileSync(fase3Path, 'utf8')) : {};
  cachedRawFiles = { raw, fase2, fase3 };
  return cachedRawFiles;
}

export function getServerSeedBundle(lang: SupportedLocale = 'id'): SeedBundle {
  const existing = seedBundleCache.get(lang);
  if (existing) return existing;

  const { raw, fase2, fase3 } = loadRawSeedFiles();

  const puak: PuakDTO[] = raw.puak.map((p: any) => ({
    id: p.id,
    slug: p.slug,
    name: pickLoc(p.name, lang),
    summary: pickLoc(p.summary, lang),
    clanTerm: pickLoc(p.clanTerm, lang),
    kinshipSystem: pickLoc(p.kinshipSystem, lang),
    scriptVariant: p.scriptVariant,
    scriptLabel: pickLoc(p.scriptLabel, lang),
    colorLightHex: p.colorLightHex,
    colorDarkHex: p.colorDarkHex,
    center: p.center,
    mvpReady: Boolean(p.mvpReady),
    ...pickImageMeta(p.image, lang),
  }));

  const rawUlos: any[] = fase2.ulos ?? [];
  const rawDishes: any[] = fase2.dishes ?? [];
  const rawTourism: any[] = fase2.tourismRoutes ?? [];
  const rawFigures: any[] = fase2.figures ?? [];
  const rawHouses: any[] = fase2.houses ?? [];
  const rawGlossary: any[] = fase2.glossaryTerms ?? [];

  const places: PlaceDTO[] = raw.places.map((pl: any) => {
    const types = new Set<ContentEntityType>();
    for (const c of raw.clans) if (c.originPlace === pl.slug) types.add('clan');
    for (const cu of raw.customs) if (cu.placeSlugs.includes(pl.slug)) types.add('custom');
    for (const s of raw.songs) if (s.placeSlugs.includes(pl.slug)) types.add('song');
    for (const h of raw.historyEvents) if (h.placeSlugs.includes(pl.slug)) types.add('history_event');
    for (const u of rawUlos) if (u.placeSlugs.includes(pl.slug)) types.add('ulos');
    for (const d of rawDishes) if (d.placeSlugs.includes(pl.slug)) types.add('dish');
    for (const tr of rawTourism) if (tr.placeSlugs.includes(pl.slug)) types.add('tourism');
    for (const fg of rawFigures) if (fg.placeSlugs.includes(pl.slug)) types.add('figure');
    for (const hs of rawHouses) if (hs.placeSlugs.includes(pl.slug)) types.add('house');
    return {
      id: pl.id,
      slug: pl.slug,
      name: pickLoc(pl.name, lang),
      kind: pl.kind,
      isCrossPuak: Boolean(pl.isCrossPuak),
      puakSlugs: pl.puakSlugs,
      lat: pl.lat,
      lng: pl.lng,
      elevationM: pl.elevationM,
      description: pickLoc(pl.description, lang),
      contentTypes: [...types],
      contentCount: types.size,
      ...pickImageMeta(pl.image, lang),
      gallery: Array.isArray(pl.gallery)
        ? pl.gallery.map((g: any) => ({
            url: g.url,
            alt: pickLoc(g.alt, lang),
            caption: pickLoc(g.caption, lang) || pickLoc(g.alt, lang),
            credit: g.credit,
            license: g.license,
          }))
        : undefined,
    };
  });

  const placeBySlug = new Map(places.map((pl) => [pl.slug, pl]));

  const clans: ClanDTO[] = raw.clans.map((c: any) => {
    const origin = placeBySlug.get(c.originPlace);
    const explicitMeta = pickImageMeta(c.image, lang);
    const derivedMeta: WithImageMeta =
      !explicitMeta.imageUrl && origin?.imageUrl
        ? {
            imageUrl: origin.imageUrl,
            imageAlt: origin.imageAlt ?? origin.name,
            imageCredit: origin.imageCredit,
            imageLicense: origin.imageLicense,
          }
        : explicitMeta;
    return {
      slug: c.slug,
      name: c.name,
      aliases: c.aliases ?? [],
      puakSlugs: c.puakSlugs ?? [],
      originPlace: c.originPlace,
      parentSlug: c.parentSlug ?? null,
      isLineageRoot: Boolean(c.isLineageRoot),
      lineageGroup: c.lineageGroup,
      subBranches: c.subBranches ?? [],
      relatedClans: c.relatedClans ?? [],
      padanClans: c.padanClans ?? [],
      story: pickLoc(c.story, lang),
      ...derivedMeta,
    };
  });

  const customs: CustomDTO[] = raw.customs.map((cu: any) => ({
    slug: cu.slug,
    puakSlug: cu.puakSlug,
    category: cu.category,
    sensitivity: cu.sensitivity,
    placeSlugs: cu.placeSlugs,
    title: pickLoc(cu.title, lang),
    body: pickLoc(cu.body, lang),
    ...pickImageMeta(cu.image, lang),
  }));

  const songs: SongDTO[] = raw.songs.map((s: any) => ({
    slug: s.slug,
    title: s.title,
    puakSlug: s.puakSlug,
    composer: s.composer,
    composerDeathYear: s.composerDeathYear,
    year: s.year,
    copyrightStatus: s.copyrightStatus,
    officialUrl: s.officialUrl,
    placeSlugs: s.placeSlugs ?? [],
    desc: pickLoc(s.desc, lang),
    ...pickImageMeta(s.image, lang),
  }));

  const historyEvents: HistoryEventDTO[] = raw.historyEvents.map((h: any) => ({
    slug: h.slug,
    puakSlug: h.puakSlug,
    placeSlugs: h.placeSlugs,
    eventDate: h.eventDate,
    yearStart: h.yearStart,
    yearEnd: h.yearEnd,
    eraLabel: h.eraLabel ? pickLoc(h.eraLabel, lang) : undefined,
    title: pickLoc(h.title, lang),
    body: pickLoc(h.body, lang),
    ...pickImageMeta(h.image, lang),
  }));

  const ulos: UlosDTO[] = rawUlos.map((u) => ({
    slug: u.slug,
    puakSlug: u.puakSlug,
    localTerm: u.localTerm,
    placeSlugs: u.placeSlugs,
    title: pickLoc(u.title, lang),
    motif: pickLoc(u.motif, lang),
    meaning: pickLoc(u.meaning, lang),
    ceremonialUse: pickLoc(u.ceremonialUse, lang),
    ...pickImageMeta(u.image, lang),
  }));

  const dishes: DishDTO[] = rawDishes.map((d) => ({
    slug: d.slug,
    puakSlug: d.puakSlug,
    dietaryStatus: d.dietaryStatus,
    placeSlugs: d.placeSlugs,
    title: pickLoc(d.title, lang),
    ingredients: pickLoc(d.ingredients, lang),
    body: pickLoc(d.body, lang),
    ...pickImageMeta(d.image, lang),
  }));

  const tourismRoutes: TourismRouteDTO[] = rawTourism.map((t) => ({
    slug: t.slug,
    puakSlug: t.puakSlug,
    placeSlugs: t.placeSlugs,
    title: pickLoc(t.title, lang),
    durationLabel: pickLoc(t.durationLabel, lang),
    bestSeason: t.bestSeason ? pickLoc(t.bestSeason, lang) : undefined,
    tips: pickLoc(t.tips, lang),
    body: pickLoc(t.body, lang),
    stops: t.stops ?? [],
    ...pickImageMeta(t.image, lang),
  }));

  const figures: FigureDTO[] = rawFigures.map((f) => ({
    slug: f.slug,
    puakSlug: f.puakSlug,
    placeSlugs: f.placeSlugs,
    name: f.name,
    lifespan: f.lifespan,
    roleLabel: pickLoc(f.roleLabel, lang),
    biography: pickLoc(f.biography, lang),
    ...pickImageMeta(f.image, lang),
  }));

  const houses: HouseDTO[] = rawHouses.map((h) => ({
    slug: h.slug,
    puakSlug: h.puakSlug,
    placeSlugs: h.placeSlugs,
    name: pickLoc(h.name, lang),
    architectureStyle: pickLoc(h.architectureStyle, lang),
    description: pickLoc(h.description, lang),
    parts: (h.parts ?? []).map((pt: any) => pickLoc(pt, lang)),
    ...pickImageMeta(h.image, lang),
  }));

  const glossaryTerms: GlossaryTermDTO[] = rawGlossary.map((g) => ({
    slug: g.slug,
    puakSlug: g.puakSlug,
    term: g.term,
    phonetic: g.phonetic,
    variants: g.variants ?? [],
    definition: pickLoc(g.definition, lang),
  }));

  const result = {
    locale: lang,
    sources: raw.sources,
    puak,
    places,
    clans,
    customs,
    songs,
    historyEvents,
    ulos,
    dishes,
    tourismRoutes,
    figures,
    houses,
    glossaryTerms,
    guidedTours: (fase3.guidedTours ?? []).map((t: any) => ({
      slug: t.slug,
      puakSlug: t.puakSlug,
      durationMinutes: t.durationMinutes ?? 10,
      title: pickLoc(t.title, lang),
      description: pickLoc(t.description, lang),
      stops: (t.stops ?? []).map((s: any) => {
        const pl = places.find((p) => p.slug === s.placeSlug);
        return {
          placeSlug: s.placeSlug,
          placeName: pl?.name ?? s.placeSlug,
          lat: pl?.lat ?? 2.6,
          lng: pl?.lng ?? 98.8,
          zoom: s.zoom ?? 11,
          pitch: s.pitch ?? 50,
          bearing: s.bearing ?? 0,
          caption: pickLoc(s.caption, lang),
          visualCue: s.visualCue ? pickLoc(s.visualCue, lang) : undefined,
          elevationMeters: pl?.elevationM,
        };
      }),
    })),
    quizQuestions: (fase3.quizQuestions ?? []).map((q: any) => ({
      slug: q.slug,
      puakSlug: q.puakSlug,
      topic: q.topic,
      prompt: pickLoc(q.prompt, lang),
      explanation: pickLoc(q.explanation, lang),
      sourceCitation:
        (raw.sources as SourceDTO[]).find((s) => s.id === q.sourceId)?.citation ?? 'Referensi Terkurasi Tanah Batak',
      options: (q.options ?? []).map((opt: any) => ({
        label: pickLoc(opt, lang),
        isCorrect: Boolean(opt.isCorrect),
      })),
    })),
    mediaGallery: (fase3.mediaGallery ?? []).map((m: any) => ({
      id: m.id,
      slug: m.slug,
      title: pickLoc(m.title, lang),
      mediaType: m.mediaType,
      puakSlug: m.puakSlug,
      placeSlug: m.placeSlug,
      licenseType: m.licenseType,
      licenseUrl: m.licenseUrl,
      attribution: m.attribution,
      altText: pickLoc(m.altText, lang),
      caption: pickLoc(m.caption, lang),
      accentPalette: m.accentPalette ?? ['#9E2A22', '#C98D32', '#1B1615'],
      imageUrl: m.imageUrl,
    })),
  };

  const puakSiteCounts: Record<string, number> = {};
  for (const p of result.puak) {
    puakSiteCounts[p.slug] = result.places.filter((pl) => pl.puakSlugs.includes(p.slug)).length;
  }

  const bundleWithCounts: SeedBundle = {
    ...result,
    entityCounts: {
      sources: result.sources.length,
      puak: result.puak.length,
      places: result.places.length,
      clans: result.clans.length,
      customs: result.customs.length,
      songs: result.songs.length,
      historyEvents: result.historyEvents.length,
      ulos: result.ulos.length,
      dishes: result.dishes.length,
      tourismRoutes: result.tourismRoutes.length,
      figures: result.figures.length,
      houses: result.houses.length,
      glossaryTerms: result.glossaryTerms.length,
      guidedTours: result.guidedTours.length,
      quizQuestions: result.quizQuestions.length,
      mediaGallery: result.mediaGallery.length,
      puakSiteCounts,
    },
  };
  seedBundleCache.set(lang, bundleWithCounts);
  return bundleWithCounts;
}

/**
 * Projects a SeedBundle down to only what the Landing Page renders on initial load
 * while preserving exact entityCounts for all counters and letting SearchModal fetch full data lazily.
 */
export function projectLandingBundle(bundle: SeedBundle): SeedBundle {
  const featuredSlugs = new Set(['pusuk-buhit', 'desa-lingga', 'pematang-purba']);
  return {
    locale: bundle.locale,
    sources: bundle.sources.slice(0, 6),
    puak: bundle.puak,
    places: bundle.places.filter((pl) => featuredSlugs.has(pl.slug)),
    clans: [],
    customs: [],
    songs: [],
    historyEvents: [],
    ulos: bundle.ulos.slice(0, 3),
    dishes: [],
    tourismRoutes: [],
    figures: [],
    houses: bundle.houses.slice(0, 3),
    glossaryTerms: [],
    guidedTours: [],
    quizQuestions: [],
    mediaGallery: bundle.mediaGallery,
    entityCounts: bundle.entityCounts ?? {
      sources: bundle.sources.length,
      puak: bundle.puak.length,
      places: bundle.places.length,
      clans: bundle.clans.length,
      customs: bundle.customs.length,
      songs: bundle.songs.length,
      historyEvents: bundle.historyEvents.length,
      ulos: bundle.ulos.length,
      dishes: bundle.dishes.length,
      tourismRoutes: bundle.tourismRoutes.length,
      figures: bundle.figures.length,
      houses: bundle.houses.length,
      glossaryTerms: bundle.glossaryTerms.length,
      guidedTours: bundle.guidedTours.length,
      quizQuestions: bundle.quizQuestions.length,
      mediaGallery: bundle.mediaGallery.length,
      puakSiteCounts: bundle.puak.reduce<Record<string, number>>((acc, p) => {
        acc[p.slug] = bundle.places.filter((pl) => pl.puakSlugs.includes(p.slug)).length;
        return acc;
      }, {}),
    },
  };
}

/**
 * Projects a SeedBundle for /arsip so unused heavyweight arrays (sources, guidedTours,
 * and card bodies of index-only categories) aren't serialized over RSC Flight.
 */
export function projectArchiveBundle(bundle: SeedBundle): SeedBundle {
  return {
    locale: bundle.locale,
    sources: [],
    puak: bundle.puak,
    places: bundle.places,
    clans: [],
    customs: bundle.customs,
    songs: [],
    historyEvents: bundle.historyEvents,
    ulos: bundle.ulos,
    dishes: bundle.dishes,
    tourismRoutes: bundle.tourismRoutes,
    figures: bundle.figures,
    houses: bundle.houses,
    glossaryTerms: [],
    guidedTours: [],
    quizQuestions: [],
    mediaGallery: [],
    entityCounts: bundle.entityCounts ?? {
      sources: bundle.sources.length,
      puak: bundle.puak.length,
      places: bundle.places.length,
      clans: bundle.clans.length,
      customs: bundle.customs.length,
      songs: bundle.songs.length,
      historyEvents: bundle.historyEvents.length,
      ulos: bundle.ulos.length,
      dishes: bundle.dishes.length,
      tourismRoutes: bundle.tourismRoutes.length,
      figures: bundle.figures.length,
      houses: bundle.houses.length,
      glossaryTerms: bundle.glossaryTerms.length,
      guidedTours: bundle.guidedTours.length,
      quizQuestions: bundle.quizQuestions.length,
      mediaGallery: bundle.mediaGallery.length,
      puakSiteCounts: bundle.puak.reduce<Record<string, number>>((acc, p) => {
        acc[p.slug] = bundle.places.filter((pl) => pl.puakSlugs.includes(p.slug)).length;
        return acc;
      }, {}),
    },
  };
}

export function getPuakGeoJson() {
  if (cachedPuakGeo !== undefined) return cachedPuakGeo;
  const candidates = [
    path.resolve(process.cwd(), 'services/geodata-cli/raw/puak-boundaries.geojson'),
    path.resolve(process.cwd(), '../../services/geodata-cli/raw/puak-boundaries.geojson'),
  ];
  const file = candidates.find((c) => fs.existsSync(c));
  if (!file) {
    cachedPuakGeo = null;
    return null;
  }
  cachedPuakGeo = JSON.parse(fs.readFileSync(file, 'utf8'));
  return cachedPuakGeo;
}
