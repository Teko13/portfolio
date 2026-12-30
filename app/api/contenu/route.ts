import { NextResponse } from 'next/server';
import { getContent } from '@/lib/content';

/**
 * Contenu demandé en direct par le navigateur, seulement quand la page a été construite
 * avec la copie de secours. Une réponse sert pendant une minute, pour ménager le CMS.
 */
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
let last: { at: number; body: ReturnType<typeof getContent> } | null = null;

export async function GET() {
  const headers = { 'Cache-Control': 'no-store' };
  if (!last || Date.now() - last.at > 60_000) last = { at: Date.now(), body: getContent({ strict: true, fresh: true }) };
  const asked = last;
  try { return NextResponse.json(await asked.body, { headers }); }
  catch { if (last === asked) last = null; return NextResponse.json({ error: 'Contenu indisponible.' }, { status: 503, headers }); }
}
