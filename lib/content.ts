import 'server-only';
import { CMS_API, CONTENT, DEFAULT_PLAY, DEFAULT_WORLD, SHARED, type Diploma, type Project, type Service, type SiteContent } from '@/config/content';
import type { TypeId } from '@/config/pricing';

/**
 * Source de contenu. Le CMS existant (Supabase) est maître des projets et des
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

/** Le début d'une description trop longue suffit : le détail est sur le site du projet. */
const summary = (t: string) => { const s = sentence(t); return s.length > 110 && s.includes(' : ') ? sentence(s.split(' : ')[0]) : s; };
const hostOf = (u?: string) => { try { return new URL(u ?? '').hostname.replace(/^www\./, ''); } catch { return ''; } };

/**
 * Le CMS est la seule référence : sa liste, son ordre, ses textes, ses liens. Un projet
 * supprimé là-bas disparaît d'ici. Chaque projet connu retrouve son monde ; les nouveaux
 * reçoivent le monde par défaut, ou se partagent une spirale d'écrans s'ils sont plusieurs.
 */
async function mergeProjects(rows: Raw[] | null): Promise<Project[]> {
  if (!rows) return Promise.all(CONTENT.projects.map(async (p) => ({ ...p, image: await media(p.image) })));
  const list = await Promise.all(rows.filter((r) => r.index != null && str(r.titre)).sort(order).map(async (r): Promise<Project> => {
    const slug = slugify(str(r.titre)), url = httpUrl(r.acces_url), p = CONTENT.projects.find((q) => q.slug === slug) ?? CONTENT.projects.find((q) => url && hostOf(q.url) === hostOf(url)), film = httpUrl(r.video_url);
    const [image, video] = await Promise.all([media(httpUrl(r.image_url)), film && p?.clipOf && film.includes(p.clipOf) ? p.video : media(film, true)]);
    return { slug: p?.slug ?? slug, title: str(r.titre), text: summary(str(r.description)) || p?.text || '', tags: tagsOf(r.tags), url, source: httpUrl(r.source_url)?.replace(/\.git$/, ''), image, video, world: p?.world ?? DEFAULT_WORLD, play: p?.play ?? DEFAULT_PLAY };
  }));
  const fresh = list.filter((p) => p.world === DEFAULT_WORLD);
  return fresh.length > 1 ? [...list.filter((p) => p.world !== DEFAULT_WORLD), { ...SHARED, items: fresh }] : list;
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
