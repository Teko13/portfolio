import type { Project, ServiceObject, WorldKind } from '@/config/content';
import { clamp, lerp, ramp, smoother, type V3 } from './strokes';
import { skillRows } from '../shapes/worlds';

/**
 * Le récit, sous forme de fonctions pures : une position de défilement donne un
 * état complet (tracé, matière, caméra, fond). Rien ici ne dépend du temps, donc
 * défiler en arrière rejoue tout à l'identique.
 */
export interface Cam { p: V3; t: V3; fov: number; sx: number; sy: number }
export interface Look {
  bg: string; ink: string; tip: string; env: number; key: number;
  /** Papier derrière le dessin : distance et densité de l'ombre. */
  wallZ: number; wall: number; floor: number; stars: number;
  /** 0 = au sol, 1 = en orbite. */
  alt: number;
}
export interface Station {
  id: string; shape: string; a: number; b: number; cam: Cam; look: Look; yaw: number; pitch?: number;
  /** Passage d'un monde : la sphère du projet n avale l'écran. */
  gate?: string; world?: string;
  /** Objets qui restent visibles sans être tracés par la ligne. */
  with?: string[];
}
export interface Box { top: number; h: number }
export interface Marks { vh: number; hero: Box; deploy: Box; services: Box; work: Box[]; about: Box; skills: Box; budget: Box; contact: Box; orbit: Box }
export interface StoryInput { services: { slug: string; object: ServiceObject }[]; projects: Pick<Project, 'slug' | 'world'>[]; /** Nombre de compétences : la caméra recule quand il y en a plus de six. */ skills?: number; mobile: boolean }
export interface Frame {
  i: number; from: Station; to: Station; k: number; look: Look; cam: Cam;
  /** Matière et geste de chaque objet visible. */
  levels: Record<string, { m: number; g: number }>;
  gate: { color: string; grow: number; dive: number } | null;
}

export const PAPER = '#FBFBFD', NAVY = '#0E1B3D', NIGHT = '#070D20', INDIGO = '#5546C0', LILAC = '#A79BEA', PEARL = '#E8EAF8';
const DAY: Look = { bg: PAPER, ink: NAVY, tip: INDIGO, env: 1, key: 1, wallZ: -1.1, wall: 0, floor: 1, stars: 0, alt: 0 };

export function buildStations(m: Marks, { services, projects, skills = 6, mobile }: StoryInput): Station[] {
  const V = m.vh, S: Station[] = [];
  const obj = (d = 8.2, sx = 0.42, y = 0.75): Cam => (mobile ? { p: [0, y, d * 1.62], t: [0, -0.02, 0], fov: 28, sx: 0, sy: 0.4 } : { p: [0, y, d], t: [0, -0.02, 0], fov: 28, sx, sy: 0.02 });
  const add = (id: string, shape: string, a: number, b: number, cam: Cam, look: Partial<Look> = {}, yaw = 0, extra: Partial<Station> = {}) => {
    const prev = S[S.length - 1]; const a2 = prev ? Math.max(a, prev.b + 0.04 * V) : a;
    S.push({ id, shape, a: a2, b: Math.max(a2 + 0.02 * V, b), cam, look: { ...DAY, ...look }, yaw, ...extra });
  };
  add('hero', 'hero', -V, 0.06 * V, { p: [0, 0, 9], t: [0, 0, 0], fov: 28, sx: 0, sy: 0 }, { wallZ: -0.012, wall: 1, floor: 0 });
  const D = m.deploy;
  add('loop', 'loop', D.top - 0.24 * V, D.top + 0.02 * V, mobile ? { p: [0.4, 0.4, 11], t: [0.6, 0.1, 0], fov: 32, sx: 0, sy: 0.3 } : { p: [0.7, 0.35, 6.4], t: [0.9, 0.1, 0.6], fov: 34, sx: 0.44, sy: 0 }, { floor: 0, wallZ: -1.8, wall: 0.7 });
  add('window', 'window', D.top + 0.36 * V, D.top + 0.7 * V, obj(mobile ? 9.7 : 7.6, 0.4, 0.3), { floor: 0, wallZ: mobile ? -0.45 : -0.9, wall: mobile ? 0.5 : 0.85 }, mobile ? -0.22 : -0.32);
  add('app', 'app', D.top + 1.0 * V, D.top + 1.38 * V, obj(mobile ? 8 : 7.6, 0.4, 0.3), { floor: 0, wallZ: mobile ? -0.45 : -0.9, wall: mobile ? 0.5 : 0.85 }, -0.38);

  const T = m.services, step = (T.h - V) / services.length;
  services.forEach((s, i) => {
    const look: Partial<Look> = s.object === 'lighthouse' ? { bg: '#DDE1F0', env: 0.62, key: 0.55 } : {};
    add(`svc:${s.slug}`, s.object, i === 0 ? T.top - 0.12 * V : T.top + step * (i + 0.24), T.top + step * (i + 0.94), obj(s.object === 'cubes' || s.object === 'bench' ? 8.6 : 8.2, 0.42, s.object === 'bench' || s.object === 'cubes' ? 1.5 : 1.0), look, s.object === 'chair' ? 0.5 : s.object === 'plant' ? -0.1 : -0.42);
  });
  projects.forEach((p, i) => {
    const w = m.work[i]; if (!w) return;
    const prev = i ? projects[i - 1].world : null, before: Partial<Look> = prev ? worldLook(prev) : { floor: 0 }, sx = mobile ? 0 : 0.36, sy = mobile ? 0.36 : 0;
    add(`gate:${p.slug}`, 'gate', w.top - (mobile && !i ? 1.33 : 0.5) * V, w.top - (mobile && !i ? 0.9 : 0.4) * V, { p: [0, 0, mobile ? (i ? 12 : 15.6) : 8.4], t: [0, 0, 0], fov: 28, sx, sy: mobile && !i ? 0.42 : sy }, { ...before, floor: 0 }, 0, { gate: p.world.background });
    const v = VIEW[p.world.kind], cam: Cam = p.world.kind === 'centauri' ? (mobile ? { p: [0, 5.2, 18.6], t: [0, 0, 0], fov: 28, sx, sy: 0.52 } : { p: [0, 3, 9.2], t: [0, 0, 0], fov: 28, sx: 0.42, sy: 0.02 }) : mobile ? { p: [v.x, v.y * 1.5, 18.4 * v.far], t: [v.x, 0, 0], fov: 28, sx, sy: 0.53 } : { p: [v.x, v.y, 8.2 * v.far], t: [v.x, -0.02, 0], fov: 28, sx: 0.42, sy: 0.02 };
    add(`world:${p.slug}`, `world:${p.slug}`, w.top - 0.02 * V, w.top + w.h - V + 0.14 * V, cam, worldLook(p.world), v.yaw, { world: p.slug });
  });
  const A = m.about;
  add('teko', 'teko', A.top - 0.1 * V, A.top + 0.3 * V, obj(8.2, 0.4, 0.3), { floor: 0, wallZ: -0.7, wall: 1 }, -0.12);
  add('passions', 'passions', A.top + 0.62 * V, A.top + 1.25 * V, mobile ? { p: [0, 4.9, 16.2], t: [0, 0.2, 0], fov: 28, sx: 0, sy: 0.5 } : { p: [0, 3.3, 9.5], t: [0, 0.18, 0], fov: 28, sx: 0.41, sy: 0 }, { floor: 0.8 });
  add('path', 'path', A.top + 1.58 * V, A.top + A.h - V + 0.05 * V, mobile ? { p: [0, 0.2, 17.4], t: [0, 0, 0], fov: 28, sx: 0, sy: 0.52 } : obj(8.2, 0.42, 0.2), { floor: 0, wallZ: mobile ? -0.4 : -0.9, wall: mobile ? 0.7 : 0.9 });
  const far = Math.max(1, skillRows(skills, mobile) / skillRows(6, mobile));
  const K = m.skills, dark: Partial<Look> = { bg: NAVY, ink: PEARL, tip: LILAC, env: 0.55, key: 0.9, stars: 0.75, floor: 0, wall: 0 };
  add('skills', 'skills', K.top - 0.1 * V, K.top + K.h - V + 0.2 * V, mobile ? { p: [0, 0, 14.6 * far], t: [0, 0, 0], fov: 28, sx: 0, sy: 0.44 } : { p: [0, 0, 8.6 * far], t: [0, 0, 0], fov: 28, sx: 0.4, sy: -0.02 }, dark);
  const B = m.budget, C = m.contact, O = m.orbit;
  const rocketCam: Cam = mobile ? { p: [0, 0.9, 21], t: [0, 0.35, 0], fov: 28, sx: 0.36, sy: 0.55 } : { p: [0, 0.85, 9.6], t: [0, 0.33, 0], fov: 28, sx: 0.19, sy: 0.02 };
  add('budget', 'rocket', B.top - 0.3 * V, mobile ? C.top - 0.02 * V : C.top - 0.75 * V, rocketCam, { ...dark, floor: 0.9, env: 0.75, key: 1.25, stars: 0.5 }, -0.3);
  add('contact', 'rocket', mobile ? C.top + 0.1 * V : C.top - 0.35 * V, C.top + C.h - V + 0.02 * V, mobile ? { ...rocketCam, sx: 0, sy: 0.55 } : { p: [0, 0.35, 11], t: [0, 0.45, 0], fov: 28, sx: 0.2, sy: 0 }, { ...dark, bg: NIGHT, floor: 0.9, env: 0.7, key: 1.25, stars: 1 }, -0.3);
  const orbit: Partial<Look> = { ...dark, bg: NIGHT, stars: 1, alt: 1, env: 0.75, key: 1.3 };
  add('satellite', 'satellite', O.top - 0.12 * V, O.top + 0.14 * V, mobile ? { p: [0, 0.1, 15], t: [0, 0, 0], fov: 28, sx: 0, sy: 0.12 } : { p: [0, 0.1, 9], t: [0, 0, 0], fov: 28, sx: 0, sy: 0.08 }, orbit, -0.3);
  add('signature', 'signature', O.top + O.h - V - 0.12 * V, O.top + O.h, mobile ? { p: [0, 0, 15], t: [0, 0, 0], fov: 28, sx: 0, sy: 0.1 } : { p: [0, 0, 9], t: [0, 0, 0], fov: 28, sx: 0, sy: 0.06 }, orbit, 0, { with: ['satellite'] });
  return S;
}

/** Angle, hauteur et recul de la caméra devant chaque objet. */
const VIEW: Record<WorldKind, { yaw: number; x: number; y: number; far: number }> = {
  centauri: { yaw: 0, x: 0, y: 0, far: 1 }, generic: { yaw: 0, x: 0, y: 0.7, far: 1 }, aero: { yaw: -0.58, x: 0.3, y: 1.4, far: 1.02 }, mue: { yaw: -0.42, x: 0, y: 0.4, far: 0.98 }, minaude: { yaw: -0.12, x: 0, y: 1.3, far: 1 },
  sillage: { yaw: -0.36, x: 0, y: 0.5, far: 1 }, personne: { yaw: -0.34, x: 0, y: 0.5, far: 1.02 }, aplomb: { yaw: -0.5, x: 0, y: 1.2, far: 1.1 }, certiscan: { yaw: -0.12, x: 0, y: 0.4, far: 1 },
};
export function worldLook(w: Project['world']): Partial<Look> {
  if (w.kind === 'centauri') return { bg: w.background, ink: '#8FB0FF', tip: '#FFFFFF', env: 0.4, key: 0.5, stars: 0.9, floor: 0 };
  return { bg: w.background, ink: w.ink ?? (w.dark ? PEARL : NAVY), tip: w.accent, env: w.dark ? 0.6 : 1, key: w.dark ? 0.9 : 1, stars: w.kind === 'generic' && w.dark ? 0.6 : 0, floor: w.dark ? 0 : 1 };
}

const hex = (h: string): V3 => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as V3;
export const mixHex = (a: string, b: string, k: number) => (k <= 0 || a === b ? a : k >= 1 ? b : `#${hex(a).map((v, i) => Math.round(lerp(v, hex(b)[i], k)).toString(16).padStart(2, '0')).join('')}`);
const mixV = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const mixCam = (a: Cam, b: Cam, k: number): Cam => ({ p: mixV(a.p, b.p, k), t: mixV(a.t, b.t, k), fov: lerp(a.fov, b.fov, k), sx: lerp(a.sx, b.sx, k), sy: lerp(a.sy, b.sy, k) });
const dusk = (k: number) => (k < 0.47 ? k * 0.7 : k > 0.53 ? 1 - (1 - k) * 0.7 : lerp(0.329, 0.671, (k - 0.47) / 0.06));
export function mixLook(a: Look, b: Look, k: number, cut = false): Look {
  // Entre le jour et la nuit, les gris moyens passent vite : le texte garde son contraste à tout instant.
  const c = cut ? (k >= 0.5 ? 1 : 0) : isDark(a.bg) !== isDark(b.bg) ? dusk(k) : k, n = (key: 'env' | 'key' | 'wallZ' | 'wall' | 'floor' | 'stars' | 'alt') => lerp(a[key], b[key], cut ? c : k);
  return { bg: mixHex(a.bg, b.bg, c), ink: mixHex(a.ink, b.ink, c), tip: mixHex(a.tip, b.tip, c), env: n('env'), key: n('key'), wallZ: n('wallZ'), wall: n('wall'), floor: n('floor'), stars: n('stars'), alt: n('alt') };
}

/** Matière : elle arrive quand le dessin est posé, et se retire avant que la ligne reparte. */
export function evaluate(S: Station[], u: number, vh: number): Frame {
  let i = 0; while (i < S.length - 1 && u >= S[i + 1].a) i++;
  const from = S[i], next = S[Math.min(i + 1, S.length - 1)], moving = u > from.b && next !== from;
  const k = moving ? ramp(u, from.b, next.a) : 0, levels: Frame['levels'] = {};
  const level = (s: Station, n: number) => {
    const prev = S[n - 1], nx = S[n + 1], hold = s.b - s.a;
    const inA = prev ? lerp(prev.b, s.a, 0.72) : -Infinity, inB = s.a + Math.min(hold * 0.3, 0.14 * vh);
    const outA = nx ? s.b : Infinity, outB = nx ? lerp(s.b, nx.a, 0.34) : Infinity;
    let m = (prev ? ramp(u, inA, inB) : 1) * (nx ? 1 - ramp(u, outA, outB) : 1);
    // Deux étapes voisines partagent le même objet (la fusée) : la matière reste.
    if (prev?.shape === s.shape && u < inB) m = 1; if (nx?.shape === s.shape && u > outA) m = 1;
    const g = ramp(u, s.a + hold * 0.12, s.a + hold * 0.62), old = levels[s.shape];
    if (!old || old.m < m) levels[s.shape] = { m, g: old ? Math.max(old.g, g) : g };
  };
  level(from, i); if (next !== from) level(next, i + 1);
  from.with?.forEach((id) => { levels[id] = { m: 1, g: 1 }; }); if (moving) next.with?.forEach((id) => { levels[id] = { m: 1, g: 1 }; });
  let cam = moving ? mixCam(from.cam, next.cam, smoother(k)) : from.cam, look = moving ? mixLook(from.look, next.look, smoother(ramp(k, 0.25, 0.75))) : from.look, gate: Frame['gate'] = null;
  if (moving && next.gate) gate = { color: next.gate, grow: ramp(k, 0.8, 1) * 0.6, dive: 0 };
  if (!moving && from.gate) gate = { color: from.gate, grow: 0.6 + 0.4 * ramp(u, from.a, from.b), dive: 0 };
  if (moving && from.gate) {
    // La plongée : la sphère grandit derrière la ligne jusqu'à couvrir l'écran, puis le monde prend sa place. L'anneau reste visible, à l'encre du monde d'arrivée.
    const dive = ramp(k, 0, 0.5);
    gate = dive < 1 ? { color: from.gate, grow: 1, dive: dive * dive } : null;
    const over = ramp(k, 0.03, 0.14); look = { ...mixLook(from.look, next.look, k, true), ink: mixHex(from.look.ink, next.look.ink, over), tip: mixHex(from.look.tip, next.look.tip, over) };
    cam = mixCam(from.cam, next.cam, smoother(ramp(k, 0.12, 1)));
  }
  return { i, from, to: moving ? next : from, k, look, cam, levels, gate };
}
/** Où défiler pour voir une étape bien installée. */
export const settlePoint = (s: Station) => lerp(s.a, s.b, 0.72);
export const luminance = (h: string) => { const [r, g, b] = hex(h).map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const isDark = (bg: string) => luminance(bg) < 0.2;
export { clamp };
