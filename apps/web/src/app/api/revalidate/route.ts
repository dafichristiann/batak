import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

export async function POST(req: NextRequest) {
  const expected = process.env.REVALIDATE_SECRET ?? 'dev_revalidate_secret_change_me';
  const auth = req.headers.get('authorization');
  if (auth !== `Bearer ${expected}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { tags?: string[]; paths?: string[] };
  for (const tag of body.tags ?? []) {
    revalidateTag(tag);
  }
  for (const p of body.paths ?? []) {
    revalidatePath(p);
  }

  return NextResponse.json({ revalidated: true, now: Date.now() });
}
