import { NextResponse } from 'next/server';
import { getServerSeedBundle, projectArchiveBundle, projectLandingBundle } from '@/lib/data';
import { resolveLocale } from '@/lib/locale';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lang = resolveLocale(searchParams.get('lang'));
  const scope = searchParams.get('scope') ?? 'full';
  const full = getServerSeedBundle(lang);

  const payload =
    scope === 'landing'
      ? projectLandingBundle(full)
      : scope === 'archive'
        ? projectArchiveBundle(full)
        : full;

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'public, max-age=300, stale-while-revalidate=3600',
    },
  });
}
