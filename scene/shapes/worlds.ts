import { writeTeko } from './writing';
import type { Project } from '@/config/content';
import { arc, clamp, move, rect, seg, spin, spline, TAU, type Stroke, type V3 } from '../lib/strokes';

/** Pièce mobile n° 1 dans chaque monde : l'écran du projet, calé sur la page. */
export const screen = (mobile = false): Stroke[] => [{ pts: mobile ? seg([0.42, 0.5, 0], [-0.5, 0.5, 0], [-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [0.36, 0.5, 0]) : seg([0.5, 0.1, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0], [-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.18, 0]), r: 0.013, bone: 1, weight: 0.6 }];
/** L'objet se prend du côté de l'écran : à gauche sur grand écran, devant à droite sur mobile. */
export const side = (mobile: boolean) => (mobile ? Math.PI * 0.2 : Math.PI);
export const gateShape = (): Stroke[] => [{ pts: arc(0, 0, 0, 1, 1, Math.PI / 2, Math.PI / 2 + TAU * 1.01, 'xy', 90), r: 0.024 }];

/* ---------- Centauri ---------- */
export const PLANETS = [
  { r: 0.74, size: 0.11, speed: 0.5, phase: 0.6 }, { r: 1.05, size: 0.15, speed: 0.36, phase: 2.6 }, { r: 1.36, size: 0.13, speed: 0.27, phase: 4.4 }, { r: 1.68, size: 0.17, speed: 0.2, phase: 1.5 }, { r: 1.98, size: 0.1, speed: 0.15, phase: 5.4 },
];
export const centauriShape = (mobile = false): Stroke[] => [
  ...screen(mobile),
  ...[...PLANETS].reverse().map((p): Stroke => ({ pts: arc(0, 0, 0, p.r, p.r, side(mobile), side(mobile) + TAU, 'xz', 80), r: 0.0085 })),
  { pts: arc(0, 0, 0, 0.4, 0.4, 0, TAU, 'xy', 40), r: 0.014 },
];

/* ---------- Monde générique ---------- */
export type GenericObject = NonNullable<Project['world']['object']>;
export const KNOT = (t: number, off = 0): V3 => { const r = 0.72 + 0.3 * Math.cos(3 * t) + off; return [Math.cos(2 * t) * r, Math.sin(2 * t) * r, Math.sin(3 * t) * 0.36]; };
export const GEM = 0.98;
export const STACK = [0.56, 0.44, 0.32].map((h, i) => ({ h, y: -0.62 + i * 0.44, r: i * 0.4 }));
/** La spirale d'écrans : place, taille et angle de chaque écran. */
export const SPIRAL = (n: number) => { const c = Math.max(1, Math.min(8, n)), step = TAU / Math.max(5.6, c * 0.8), rise = c > 1 ? Math.min(0.42, 1.76 / (c - 1)) : 0, w = 1.02, h = 0.62, R = 0.74; return Array.from({ length: c }, (_, i) => ({ a: i * step, y: 0.1 + ((c - 1) / 2 - i) * rise, w, h, R })); };
const objectStrokes = (o: GenericObject, n: number): Stroke[] => {
  if (o === 'gem') { const E: V3[] = [[GEM, 0, 0], [0, 0, GEM], [-GEM, 0, 0], [0, 0, -GEM]], T: V3 = [0, GEM, 0], B: V3 = [0, -GEM, 0]; return [{ pts: [E[0], E[1], E[2], E[3], E[0], T, E[1], B, E[2], T, E[3], B, E[0]], r: 0.02, bone: 2 }]; }
  if (o === 'stack') return STACK.flatMap(({ h, y, r }) => { const q = (k: number, up: number): V3 => { const a = r + Math.PI / 4 + (k * Math.PI) / 2, d = h * Math.SQRT2; return [Math.cos(a) * d, y + up * 0.18, Math.sin(a) * d]; }; return [{ pts: [q(0, -1), q(1, -1), q(2, -1), q(3, -1), q(0, -1), q(0, 1), q(1, 1), q(2, 1), q(3, 1), q(0, 1)], r: 0.016, bone: 2 }]; });
  if (o === 'spiral') return SPIRAL(n).flatMap(({ a, y, w, h, R }) => { const at = (u: number, v: number): V3 => [Math.sin(a) * R + Math.cos(a) * u, y + v, Math.cos(a) * R - Math.sin(a) * u]; return [{ pts: [at(-w / 2, h / 2), at(w / 2, h / 2), at(w / 2, -h / 2), at(-w / 2, -h / 2), at(-w / 2, h / 2)], r: 0.013, bone: 2 }]; });
  return [{ pts: Array.from({ length: 261 }, (_, i) => KNOT((i / 260) * TAU, 0.125)), r: 0.02, bone: 2 }];
};
export function genericShape(mobile = false, object: GenericObject = 'knot', n = 1): Stroke[] {
  return [...screen(mobile), { pts: arc(0, FLOOR_RING, 0, 1.3, 1.3, side(mobile), side(mobile) + TAU, 'xz', 70), r: 0.011 }, ...objectStrokes(object, n)];
}
const FLOOR_RING = -1.25;

/* ---------- Profil : trois passions en orbite ---------- */
export const PAD_OUT: V3[] = spline([[-0.3, 0.24, 0], [0, 0.2, 0], [0.3, 0.24, 0], [0.52, 0.16, 0], [0.64, -0.16, 0], [0.6, -0.38, 0], [0.44, -0.36, 0], [0.26, -0.13, 0], [0, -0.12, 0], [-0.26, -0.13, 0], [-0.44, -0.36, 0], [-0.6, -0.38, 0], [-0.64, -0.16, 0], [-0.52, 0.16, 0]], 6, true);
export const PAD_BTN: V3[] = [[0.42, 0.09, 0], [0.33, 0, 0], [0.51, 0, 0], [0.42, -0.09, 0]];
/** Le petit réseau : trois couches de neurones. */
export const NET: V3[][] = [[-0.46, 3], [0, 4], [0.46, 3]].map(([x, n]) => Array.from({ length: n }, (_, i): V3 => [x, (i - (n - 1) / 2) * 0.25, 0]));
/** Place de chaque passion sur l'orbite, en radians : manette, planète, réseau. */
export const PASSION_AT = [Math.PI - 0.36, Math.PI / 2, 0.36];
export const PASSION_R = (mobile: boolean) => (mobile ? 1.2 : 1.55);
export function passionsShape(mobile: boolean): Stroke[] {
  const z = 0.13, web: V3[] = [], R = PASSION_R(mobile), on = (a: number, b: number, n: number): Stroke => ({ pts: arc(0, 0, 0, R, R, a, b, 'xz', n), r: 0.0075, fix: true }), [pa, pl, ne] = PASSION_AT;
  NET[0].forEach((a, i) => { NET[1].forEach((b, j) => { if ((i + j) % 2 === 0) web.push(a, b); }); });
  NET[1].forEach((a, i) => { const j = i % 3; web.push(a, NET[2][j]); });
  return [
    ...writeTeko(mobile ? 1.0 : 1.25, 0.018, mobile ? 0.62 : 0.66),
    on(-Math.PI / 2, pa - TAU, 40),
    { pts: move(PAD_OUT, 0, 0, z), r: 0.016, bone: 1 },
    { pts: seg([-0.5, 0.03, z], [-0.34, 0.03, z], [-0.42, 0.03, z], [-0.42, 0.11, z], [-0.42, -0.05, z]), r: 0.018, bone: 1 },
    ...PAD_BTN.map((p): Stroke => ({ pts: arc(p[0], p[1], z + 0.03, 0.038, 0.038, 0, TAU, 'xy', 12), r: 0.009, bone: 1 })),
    on(pa, pl, 24),
    { pts: spin(arc(0, 0, 0, 0.7, 0.7, 0, TAU, 'xz', 70), 2, 0), r: 0.013, bone: 2 },
    { pts: arc(0, 0, 0, 0.37, 0.37, 0, TAU, 'xy', 40), r: 0.014, bone: 2 },
    on(pl, ne - TAU + TAU, 24),
    { pts: web, r: 0.006, bone: 3 },
  ];
}

/* ---------- Profil : la trajectoire ---------- */
const PATH: V3[] = spline([[-1.62, -1.42, 0.4], [-1.2, -1.12, 0.3], [-0.72, -0.5, 0.1], [-0.1, -0.35, -0.1], [0.66, 0.52, -0.1], [1.02, 1.02, 0], [1.42, 1.28, 0.3]], 20), MAX_STEPS = 5;
/** Une étape par diplôme, réparties sur la courbe. */
const pathStops = (n: number) => { const k = Math.min(MAX_STEPS, n); return k <= 0 ? [] : k === 1 ? [60] : k === 2 ? [40, 80] : Array.from({ length: k }, (_, i) => Math.round(26 + (70 * i) / (k - 1))); };
export const pathNodes = (n: number): V3[] => pathStops(n).map((i) => PATH[i]);
export function pathShape(n = 2): Stroke[] {
  const stops = pathStops(n);
  const ring = (p: V3): V3[] => arc(p[0], p[1], p[2], 0.13, 0.13, 0, TAU, 'xy', 30);
  return [...stops.flatMap((i, k): Stroke[] => [{ pts: PATH.slice(k ? stops[k - 1] : 0, i + 1), r: 0.026 }, { pts: ring(PATH[i]), r: 0.014 }]), { pts: PATH.slice(stops.at(-1) ?? 0), r: 0.026 }];
}

/* ---------- Compétences : une constellation chacune ---------- */
export type Figure = 'browser' | 'phone' | 'blocks' | 'database' | 'shield' | 'pencil';
const F = (p: [number, number][], z = 0): V3[] => p.map(([x, y], i) => [x, y, z + Math.sin(i * 2.4) * 0.05]);
/** `nodes` : emplacements des étoiles nommées. `lines` : la figure. `dots` : étoiles anonymes. */
export const FIGURES: Record<Figure, { nodes: V3[]; lines: V3[][]; dots: V3[] }> = {
  browser: {
    nodes: F([[-0.46, 0.34], [0.46, 0.34], [0.46, -0.34], [-0.46, -0.34], [-0.46, 0.14], [0.46, 0.14], [0.04, -0.08]]),
    lines: [F([[-0.46, 0.34], [0.46, 0.34], [0.46, -0.34], [-0.46, -0.34], [-0.46, 0.14], [0.46, 0.14]]), F([[-0.46, -0.34], [-0.46, 0.34]]), F([[0.04, -0.08], [0.04, -0.28], [0.1, -0.23], [0.19, -0.22], [0.04, -0.08]])], dots: F([[0.19, -0.22], [0.04, -0.28]]),
  },
  phone: { nodes: F([[0, -0.3]]), lines: [F([[-0.08, 0.36], [0.08, 0.36]]), F([[0.24, 0.44], [-0.24, 0.44], [-0.24, -0.44], [0.24, -0.44], [0.24, 0.44]])], dots: F([[-0.24, 0.44], [0.24, 0.44], [0.24, -0.44], [-0.24, -0.44]]) },
  blocks: { nodes: F([[0, 0.42], [-0.44, -0.36], [0.44, -0.36]]), lines: [F([[-0.44, -0.36], [-0.44, 0.02], [-0.02, 0.02], [-0.02, -0.36], [-0.44, -0.36]]), F([[0.02, -0.36], [0.44, -0.36], [0.44, 0.02], [0.02, 0.02], [0.02, -0.36]]), F([[-0.21, 0.04], [-0.21, 0.42], [0.21, 0.42], [0.21, 0.04], [-0.21, 0.04]])], dots: F([[-0.44, 0.02], [0.44, 0.02], [-0.21, 0.42], [0.21, 0.42]]) },
  database: {
    nodes: F([[-0.36, 0.32], [0.36, 0.32], [0.36, -0.34], [-0.36, -0.34]]),
    lines: [arc(0, 0.32, 0, 0.36, 0.11, Math.PI, Math.PI * 3, 'xy', 40), F([[-0.36, 0.32], [-0.36, 0.1]]), arc(0, 0.1, 0, 0.36, 0.11, Math.PI, TAU, 'xy', 20), F([[0.36, 0.1], [0.36, -0.12]]), arc(0, -0.12, 0, 0.36, 0.11, TAU, Math.PI, 'xy', 20), F([[-0.36, -0.12], [-0.36, -0.34]]), arc(0, -0.34, 0, 0.36, 0.11, Math.PI, TAU, 'xy', 20), F([[0.36, -0.34], [0.36, 0.32]])], dots: F([[-0.36, 0.1], [0.36, -0.12]]),
  },
  shield: { nodes: F([[-0.36, 0.3], [0.36, 0.3], [0, -0.46]]), lines: [spline([[0, 0.44, 0], [-0.17, 0.35, 0], [-0.36, 0.3, 0], [-0.36, 0, 0], [-0.24, -0.27, 0], [0, -0.46, 0], [0.24, -0.27, 0], [0.36, 0, 0], [0.36, 0.3, 0], [0.17, 0.35, 0], [0, 0.44, 0]], 6), F([[-0.15, -0.02], [-0.03, -0.14], [0.18, 0.12]])], dots: F([[0, 0.44], [-0.03, -0.14], [0.18, 0.12]]) },
  pencil: { nodes: F([[-0.42, -0.42], [-0.33, -0.12], [0.33, 0.12], [0.4, 0.4]]), lines: [F([[-0.42, -0.42], [-0.33, -0.12], [0.24, 0.45], [0.4, 0.4], [0.45, 0.24], [-0.12, -0.33], [-0.42, -0.42]]), F([[-0.33, -0.12], [-0.12, -0.33]]), F([[0.12, 0.33], [0.33, 0.12]])], dots: F([[0.24, 0.45], [0.45, 0.24]]) },
};
/** La ligne sait tenir huit figures à la fois ; au-delà, les compétences restent dans la liste. */
export const MAX_SKILLS = 8;
/** Les étoiles nommées prennent d'abord leur place, puis celle des étoiles anonymes. */
export const starSlots = (f: Figure) => [...FIGURES[f].nodes, ...FIGURES[f].dots];
export const skillRows = (n: number, mobile: boolean) => Math.ceil(Math.min(MAX_SKILLS, n) / (mobile ? 3 : 2));
export const skillSlot = (i: number, mobile: boolean, n = 6): V3 => {
  // Les constellations s'enchaînent en serpentin : la liaison ne traverse aucune figure.
  const cols = mobile ? 3 : 2, mid = (skillRows(n, mobile) - 1) / 2, row = Math.floor(i / cols), c = row % 2 ? cols - 1 - (i % cols) : i % cols;
  return mobile ? [c * 1.12 - 1.12, (mid - row) * 1.24, 0] : [c * 1.66 - 0.83, (mid - row) * 1.24, 0];
};
export const skillsShape = (figs: Figure[]): Stroke[] => figs.slice(0, MAX_SKILLS).flatMap((f, i): Stroke[] => FIGURES[f].lines.map((pts) => ({ pts, r: 0.0085, bone: i + 1 })));

/* ---------- Orbite ---------- */
export const SAT = { size: 1.25, panel: { w: 0.92, h: 0.42 } };
