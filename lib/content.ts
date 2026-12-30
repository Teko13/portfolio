import 'server-only';
import { CMS_API, CONTENT, DEFAULT_PLAY, DEFAULT_WORLDS, FIGURE_OF, OBJECT_OF, SHARED, type Diploma, type Project, type Service, type SiteContent, type Skill } from '@/config/content';
import type { TypeId } from '@/config/pricing';

/**
 * Source de contenu. Le CMS (celui qui lit Supabase) est la seule référence pour les
 * services, les compétences, les projets et le parcours : liste, ordre, textes, liens.
 * config/content.ts n'y ajoute que la mise en scène, et une copie de secours.
 *
 * Quand le CMS ne répond pas :
 *  - site déjà en ligne : getContent({ strict: true }) échoue, donc Next garde la dernière
 *    page réussie et réessaie à la visite suivante ;
 *  - tout premier rendu, à la construction : la copie de secours sert, `backup` le signale,
 *    et le navigateur redemande les données (components/Site.tsx).
 */
type Raw = Record<string, unknown>;
export class CmsDown extends Error {}
interface Options { /** Échoue plutôt que de servir la copie de secours. */ strict?: boolean; /** Ignore le cache : pour une demande en direct. */ fresh?: boolean }

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
export const slugify = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const httpUrl = (v: unknown) => { const s = str(v); return /^https?:\/\//.test(s) ? s : undefined; };
const split = (s: string) => s.split(/[,;·|]/).map((x) => x.trim().replace(/\.$/, '')).filter(Boolean);
const tagsOf = (t: unknown): string[] =>
  Array.isArray(t) ? t.map((x) => (typeof x === 'string' ? x : str((x as Raw)?.nom ?? (x as Raw)?.name ?? (x as Raw)?.label))).filter(Boolean) : typeof t === 'string' ? split(t) : [];

/** Le CMS s'endort quand personne ne le consulte : le premier appel peut prendre plusieurs secondes. */
const PATIENCE = 8000, REFRESH = 60;
/** Une liste, `null` si la table est vide ou absente. Une panne passagère (réseau, délai, 5xx) est relancée une fois, puis signalée. */
async function pull(path: string, fresh = false): Promise<Raw[] | null> {
  if (process.env.CMS_DISABLED === '1') return null;
  for (let left = fresh ? 0 : 1; ; left--) {
    try {
      const r = await fetch((process.env.CMS_API_URL || CMS_API) + path, { ...(fresh ? { cache: 'no-store' as const } : { next: { revalidate: REFRESH } }), signal: AbortSignal.timeout(PATIENCE) });
      if (r.status >= 500 || r.status === 429) throw new Error(`réponse ${r.status}`);
      if (!r.ok) return null;
      const j = await r.json(); if (j?.success !== true) throw new Error('réponse illisible');
      return Array.isArray(j.data) && j.data.length ? j.data : null;
    } catch (e) {
      if (left <= 0) throw new CmsDown(`CMS indisponible, ${path} : ${e instanceof Error ? e.message : 'erreur inconnue'}`);
    }
  }
}
const rank = (r: Raw) => Number(r.index ?? r.order ?? 99), order = (a: Raw, b: Raw) => rank(a) - rank(b);
const EST: TypeId[] = ['vitrine', 'ecommerce', 'webapp', 'mobile', 'refonte'];

/** Une phrase, avec sa majuscule et son point : le CMS contient parfois un paragraphe entier. */
const sentence = (t: string) => { const s = t.trim().split(/(?<=[.!?])\s+(?=[A-ZÀ-Ý])/)[0] ?? ''; return s ? s[0].toUpperCase() + s.slice(1).replace(/\s*\.?$/, '.') : ''; };
/** Le texte entier s'il tient dans la mise en page, sinon sa première phrase, sinon ses premiers mots. */
const fit = (t: string, max = 190) => {
  const s = t.trim().replace(/\s+/g, ' '); if (!s) return ''; const all = s[0].toUpperCase() + s.slice(1).replace(/\s*([.!?])?$/, (_, p) => p ?? '.'); if (all.length <= max) return all;
  const one = sentence(s); return one.length <= max ? one : one.slice(0, max).replace(/[\s,;:]+\S*$/, '') + '…';
};
/** Un média retiré du stockage ne doit pas laisser de trou, une vidéo trop lourde ne doit pas ralentir la page. */
const MAX_VIDEO = 12e6;
async function media(url: string | undefined, video = false): Promise<string | undefined> {
  if (!url || !/^https?:/.test(url)) return url;
  try {
    const r = await fetch(url, { method: 'HEAD', next: { revalidate: 3600 }, signal: AbortSignal.timeout(4000) });
    return r.ok && !(video && (/quicktime/.test(r.headers.get('content-type') ?? '') || Number(r.headers.get('content-length')) > MAX_VIDEO)) ? url : undefined;
  } catch { return video ? undefined : url; }
}

/** Le début d'une description trop longue suffit : le détail est sur le site du projet. */
const summary = (t: string) => { const s = sentence(t); return fit(s.length > 110 && s.includes(' : ') ? sentence(s.split(' : ')[0]) : s, 150); };
const hostOf = (u?: string) => { try { return new URL(u ?? '').hostname.replace(/^www\./, ''); } catch { return ''; } };
/** Deux lignes du même titre ne doivent pas partager la même ancre. */
const unique = <T extends { slug: string }>(list: T[]) => { const seen = new Map<string, number>(); return list.map((x) => { const n = seen.get(x.slug) ?? 0; seen.set(x.slug, n + 1); return n ? { ...x, slug: `${x.slug}-${n + 1}` } : x; }); };

/**
 * Projets : chacun retrouve son monde par son titre ou par l'adresse de son site.
 * Sans monde dédié, il reçoit un monde générique, à sa place dans la liste. Au-delà de
 * trois, ces projets-là partagent une spirale d'écrans, pour que la page reste courte.
 */
const SOLO = DEFAULT_WORLDS.length;
async function projectsOf(rows: Raw[] | null): Promise<Project[]> {
  if (!rows) return Promise.all(CONTENT.projects.map(async (p) => ({ ...p, image: await media(p.image) })));
  const taken = new Set<string>(), fresh = new Set<Project>();
  const list = await Promise.all(rows.filter((r) => r.index != null && str(r.titre)).sort(order).map((r) => {
    const slug = slugify(str(r.titre)) || 'projet', url = httpUrl(r.acces_url), film = httpUrl(r.video_url);
    const found = CONTENT.projects.find((q) => q.slug === slug) ?? CONTENT.projects.find((q) => url && hostOf(q.url) === hostOf(url)), p = found && !taken.has(found.slug) ? found : undefined; if (p) taken.add(p.slug);
    return { r, slug, url, film, p };
  }).map(async ({ r, slug, url, film, p }): Promise<Project> => {
    const [image, video] = await Promise.all([media(httpUrl(r.image_url)), film && p?.clipOf && film.includes(p.clipOf) ? p.video : media(film, true)]);
    const out: Project = { slug: p?.slug ?? slug, title: str(r.titre), text: summary(str(r.description)) || p?.text || '', tags: tagsOf(r.tags), url, source: httpUrl(r.source_url)?.replace(/\.git$/, ''), image, video, world: p?.world ?? DEFAULT_WORLDS[0], play: p?.play ?? DEFAULT_PLAY };
    if (!p) fresh.add(out); return out;
  }));
  if (!list.length) return projectsOf(null);
  if (fresh.size > SOLO) return [...unique(list.filter((p) => !fresh.has(p))), { ...SHARED, items: unique(list.filter((p) => fresh.has(p))) }];
  let n = 0; return unique(list.map((p) => (fresh.has(p) ? { ...p, world: DEFAULT_WORLDS[n++ % SOLO] } : p)));
}

/** Services : l'objet 3D vient du titre, sinon de l'illustration choisie dans l'administration. */
function servicesOf(rows: Raw[] | null): Service[] {
  const list = (rows ?? []).filter((r) => r.actif !== false && str(r.titre ?? r.title)).sort(order).map((r): Service => {
    const title = str(r.titre ?? r.title), slug = slugify(title) || 'service', known = CONTENT.services.find((s) => s.slug === slug);
    return { slug, title, text: fit(str(r.description)) || known?.text || '', tags: tagsOf(r.tags), object: known?.object ?? OBJECT_OF[str(r.scene_id)] ?? 'window', estimate: EST.find((e) => e === r.est) };
  });
  return list.length ? unique(list) : CONTENT.services;
}

/** Compétences : la dernière ligne « Stack : … » de la description donne les étoiles, comme sur l'ancien site. */
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]/g, '').replace(/js$/, '');
function skillsOf(rows: Raw[] | null, services: Service[]): Skill[] {
  const live = new Set(services.map((s) => s.slug)), uses = new Map<string, Set<string>>();
  const link = (name: string, slug: string) => { if (live.has(slug)) uses.set(norm(name), (uses.get(norm(name)) ?? new Set()).add(slug)); };
  CONTENT.skills.forEach((k) => k.stars.forEach((s) => s.services.forEach((x) => link(s.name, x)))); services.forEach((s) => s.tags.forEach((t) => link(t, s.slug)));
  const star = (name: string) => ({ name, services: [...(uses.get(norm(name)) ?? [])] });
  const list = (rows ?? []).filter((r) => str(r.titre ?? r.title)).sort(order).map((r): Skill => {
    const title = str(r.titre ?? r.title), raw = str(r.description), m = raw.match(/\n?\s*(?:Stack|Technos?|Outils)\s*:\s*([^\n]+)\s*$/i), tags = tagsOf(r.tags), names = [...new Set(tags.length ? tags : m ? split(m[1]) : [])];
    return { slug: slugify(title) || 'competence', title, text: fit(m ? raw.slice(0, m.index) : raw), figure: FIGURE_OF.find(([re]) => re.test(title))?.[1] ?? 'browser', stars: names.map(star) };
  });
  return list.length ? unique(list) : CONTENT.skills.map((k) => ({ ...k, stars: k.stars.map((s) => star(s.name)) }));
}

function diplomasOf(rows: Raw[] | null): Diploma[] {
  const list = (rows ?? []).map((r): Diploma => {
    const y = Number(str(r.obtenu_en).slice(0, 4)); // Le CMS contient une année saisie « 0022 ».
    return { year: String(y && y < 100 ? 2000 + y : y || ''), title: str(r.titre).replace(' - ', ', '), school: str(r.ecole), url: httpUrl(r.diplome_pdf_url) };
  }).filter((d) => d.title && d.year).sort((a, b) => a.year.localeCompare(b.year));
  return list.length ? list : CONTENT.diplomas;
}

export async function getContent({ strict = false, fresh = false }: Options = {}): Promise<SiteContent> {
  const got = await Promise.allSettled(['services', 'competences', 'projets', 'parcours'].map((p) => pull(p, fresh))), down = got.find((r) => r.status === 'rejected');
  if (down) { console.error((down.reason as Error).message); if (strict) throw down.reason; }
  const [sv, sk, pr, pa] = got.map((r) => (r.status === 'fulfilled' ? r.value : null)), services = servicesOf(sv);
  return { available: CONTENT.available, backup: !!down, services, skills: skillsOf(sk, services), projects: await projectsOf(pr), diplomas: diplomasOf(pa) };
}
