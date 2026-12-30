import 'server-only';
import { CMS_API, CONTENT, DEFAULT_PLAY, DEFAULT_WORLD, SHARED, type Diploma, type Project, type Service, type SiteContent } from '@/config/content';
import type { TypeId } from '@/config/pricing';

/**
 * Source de contenu. Le CMS existant (Supabase) reste maître des projets et des
 * diplômes ; pour les services, il peut ajouter ou désactiver des entrées. Les
 * textes validés pour cette version priment sur ceux du CMS quand les deux
 * existent (config/content.ts), l'inverse se règle avec CMS_TEXTS=1.
 */
type Raw = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const httpUrl = (v: unknown) => { const s = str(v); return /^https?:\/\//.test(s) ? s : undefined; };
const tagsOf = (t: unknown): string[] =>
  Array.isArray(t) ? t.map((x) => (typeof x === 'string' ? x : str((x as Raw)?.nom ?? (x as Raw)?.name ?? (x as Raw)?.label))).filter(Boolean)
    : typeof t === 'string' ? t.split(/[,;·|]/).map((x) => x.trim()).filter(Boolean) : [];

async function pull(path: string): Promise<Raw[] | null> {
  if (process.env.CMS_DISABLED === '1') return null;
  try {
    const r = await fetch((process.env.CMS_API_URL || CMS_API) + path, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(2500) });
    const j = await r.json();
    return j?.success && Array.isArray(j.data) && j.data.length ? j.data : null;
  } catch { return null; }
}
const order = (a: Raw, b: Raw) => Number(a.index ?? a.order ?? 99) - Number(b.index ?? b.order ?? 99);
const useCmsTexts = () => process.env.CMS_TEXTS === '1';
const EST: TypeId[] = ['vitrine', 'ecommerce', 'webapp', 'mobile', 'refonte'];

/** Une phrase, avec sa majuscule et son point : le CMS contient parfois un paragraphe entier. */
const sentence = (t: string) => { const s = t.trim().split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/)[0] ?? ''; return s ? s[0].toUpperCase() + s.slice(1).replace(/\.?$/, '.') : ''; };
/** Un média retiré du stockage ne doit pas laisser de trou, une vidéo trop lourde ne doit pas ralentir la page. */
const MAX_VIDEO = 12e6;
async function media(url: string | undefined, video = false): Promise<string | undefined> {
  if (!url || !/^https?:/.test(url)) return url;
  try {
    const r = await fetch(url, { method: 'HEAD', next: { revalidate: 3600 }, signal: AbortSignal.timeout(2500) });
    return r.ok && !(video && (/quicktime/.test(r.headers.get('content-type') ?? '') || Number(r.headers.get('content-length')) > MAX_VIDEO)) ? url : undefined;
  } catch { return video ? undefined : url; }
}

/**
 * Les projets qui ont leur monde (config/content.ts) ouvrent la marche ; le CMS met à
 * jour leurs liens et leurs images. Tous les autres projets du CMS suivent, dans son
 * ordre, dans un monde partagé.
 */
async function mergeProjects(rows: Raw[] | null): Promise<Project[]> {
  const all = (rows ?? []).filter((r) => r.index != null && str(r.titre)).sort(order), by = new Map(all.map((r) => [slugify(str(r.titre)), r]));
  const own = await Promise.all(CONTENT.projects.map(async (p): Promise<Project> => {
    const r = by.get(p.slug); if (!r) return { ...p, image: await media(p.image), video: await media(p.video, true) };
    const [image, video] = await Promise.all([media(httpUrl(r.image_url) ?? p.image), media(httpUrl(r.video_url) ?? p.video, true)]);
    return { ...p, text: useCmsTexts() ? sentence(str(r.description)) || p.text : p.text, url: httpUrl(r.acces_url) ?? p.url, source: httpUrl(r.source_url) ?? p.source, image, video };
  }));
  const mine = new Set(CONTENT.projects.map((p) => p.slug));
  const items = await Promise.all(all.filter((r) => !mine.has(slugify(str(r.titre)))).map(async (r): Promise<Project> => ({
    slug: slugify(str(r.titre)), title: str(r.titre), text: sentence(str(r.description)), tags: tagsOf(r.tags),
    url: httpUrl(r.acces_url), source: httpUrl(r.source_url)?.replace(/\.git$/, ''), image: await media(httpUrl(r.image_url)), world: DEFAULT_WORLD, play: DEFAULT_PLAY,
  })));
  return items.length > 1 ? [...own, { ...SHARED, items }] : [...own, ...items];
}

function mergeServices(rows: Raw[] | null): Service[] {
  if (!rows) return CONTENT.services;
  const live = new Map(rows.map((r) => [slugify(str(r.titre ?? r.title)), r]));
  const kept = CONTENT.services.filter((s) => live.get(s.slug)?.actif !== false).map((s) => {
    const r = live.get(s.slug);
    return r && useCmsTexts() ? { ...s, text: str(r.description) || s.text, tags: tagsOf(r.tags).length ? tagsOf(r.tags) : s.tags } : s;
  });
  if (!useCmsTexts()) return kept;
  const known = new Set(CONTENT.services.map((s) => s.slug));
  const extra = [...live].filter(([slug, r]) => slug && !known.has(slug) && r.actif !== false).map(([slug, r]): Service => ({
    slug, title: str(r.titre ?? r.title), text: str(r.description), tags: tagsOf(r.tags), object: 'window', estimate: EST.find((e) => e === r.est),
  }));
  return [...kept, ...extra];
}

function mergeDiplomas(rows: Raw[] | null): Diploma[] {
  if (!rows) return CONTENT.diplomas;
  const list = rows.map((r): Diploma => {
    const y = Number(str(r.obtenu_en).slice(0, 4)), year = String(y && y < 100 ? 2000 + y : y || NaN), base = CONTENT.diplomas.find((d) => d.year === year);
    return { year, title: base?.title ?? str(r.titre).replace(' - ', ', '), school: base?.school ?? str(r.ecole), url: httpUrl(r.diplome_pdf_url) ?? base?.url };
  }).filter((d) => d.title && d.year !== 'NaN').sort((a, b) => a.year.localeCompare(b.year));
  return list.length ? list : CONTENT.diplomas;
}

export async function getContent(): Promise<SiteContent> {
  const [services, projects, diplomas] = await Promise.all([pull('services'), pull('projets'), pull('parcours')]);
  return { available: CONTENT.available, skills: CONTENT.skills, services: mergeServices(services), projects: await mergeProjects(projects), diplomas: mergeDiplomas(diplomas) };
}
