import type { MetadataRoute } from 'next';
import { getServerSeedBundle } from '@/lib/data';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://tanahbatak.id';
  const bundle = getServerSeedBundle();

  const staticRoutes = [
    '',
    '/peta',
    '/arsip',
    '/puak',
    '/clans',
    '/customs',
    '/songs',
    '/history',
    '/ulos',
    '/dishes',
    '/tourism',
    '/figures',
    '/houses',
    '/glossary',
    '/script',
    '/kinship',
    '/quiz',
    '/gallery',
    '/profil',
  ].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: 'weekly' as const,
    priority: p === '' ? 1.0 : 0.8,
  }));

  const dynamicRoutes = [
    ...bundle.puak.map((p) => `/puak/${p.slug}`),
    ...bundle.places.map((pl) => `/places/${pl.slug}`),
    ...bundle.clans.map((c) => `/clans/${c.slug}`),
    ...bundle.customs.map((cu) => `/customs/${cu.slug}`),
    ...bundle.songs.map((s) => `/songs/${s.slug}`),
    ...bundle.historyEvents.map((h) => `/history/${h.slug}`),
    ...bundle.ulos.map((u) => `/ulos/${u.slug}`),
    ...bundle.dishes.map((d) => `/dishes/${d.slug}`),
    ...bundle.tourismRoutes.map((t) => `/tourism/${t.slug}`),
    ...bundle.figures.map((f) => `/figures/${f.slug}`),
    ...bundle.houses.map((hs) => `/houses/${hs.slug}`),
  ].map((p) => ({
    url: `${base}${p}`,
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...dynamicRoutes];
}
