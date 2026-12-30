import { arc, box, move, rect, seg, spin, spline, TAU, type Stroke, type V3 } from '../lib/strokes';
import { placeSketch, type Sketch } from './sketch';

/* Les cotes sont partagées avec les volumes (scene/objects) : le trait tombe pile sur les arêtes. */
export const FLOOR = -1.25;

/* ---------- Le site, puis l'appli : la même idée sur deux écrans ---------- */
export const WIN = { w: 3.0, h: 2.1, d: 0.14 };
export function windowShape(k: Sketch): Stroke[] {
  const { w, h } = WIN, z = WIN.d / 2, zi = z + 0.034, L = -w / 2, T = h / 2;
  return [
    { pts: rect(0, 0, w, h, z, 0.1), r: 0.02 },
    { pts: seg([L, T - 0.26, z], [-L, T - 0.26, z]), r: 0.012 },
    ...[0, 1, 2].map((i): Stroke => ({ pts: arc(L + 0.17 + i * 0.14, T - 0.13, zi, 0.035, 0.035, 0, TAU, 'xy', 12), r: 0.009 })),
    { pts: rect(0.62, 0.17, 1.42, 1.06, zi, 0.05), r: 0.013 },
    ...placeSketch(k, Math.min(0.92, 1.25 / Math.max(k.w, 0.01), 0.92 / Math.max(k.h, 0.01)), 0.62, 0.17, zi + 0.03, 0.016),
    { pts: seg([L + 0.2, 0.52, zi], [-0.38, 0.52, zi]), r: 0.022 },
    { pts: seg([-0.52, 0.34, zi], [L + 0.2, 0.34, zi]), r: 0.022 },
    { pts: seg([L + 0.2, 0.13, zi], [-0.42, 0.13, zi]), r: 0.009 },
    { pts: seg([-0.6, 0.02, zi], [L + 0.2, 0.02, zi]), r: 0.009 },
    { pts: rect(L + 0.47, -0.22, 0.54, 0.19, zi, 0.09), r: 0.012 },
    ...[0, 1, 2].map((i): Stroke => ({ pts: rect(-0.93 + i * 0.93, -0.71, 0.8, 0.42, zi, 0.05), r: 0.012 })),
  ];
}
export const APP = { w: 1.22, h: 2.36, d: 0.15, r: 0.19 };
export function appShape(k: Sketch): Stroke[] {
  const { w, h } = APP, z = APP.d / 2, zi = z + 0.034;
  return [
    { pts: rect(0, 0, w, h, z, APP.r), r: 0.021 },
    { pts: rect(0, h / 2 - 0.13, 0.3, 0.07, zi, 0.034), r: 0.008 },
    { pts: rect(0, 0.36, 1.0, 0.98, zi, 0.07), r: 0.012 },
    ...placeSketch(k, Math.min(0.8, 0.88 / Math.max(k.w, 0.01), 0.86 / Math.max(k.h, 0.01)), 0, 0.36, zi + 0.03, 0.015),
    { pts: seg([-0.48, -0.3, zi], [0.36, -0.3, zi]), r: 0.02 },
    { pts: seg([0.2, -0.44, zi], [-0.48, -0.44, zi]), r: 0.009 },
    { pts: rect(0, -0.68, 1.0, 0.22, zi, 0.11), r: 0.012 },
    ...[0, 1, 2].map((i): Stroke => ({ pts: arc(-0.32 + i * 0.32, -1.0, zi, 0.05, 0.05, 0, TAU, 'xy', 12), r: 0.009 })),
  ];
}
/** La grande boucle : l'idée part dans tous les sens. */
export const loopShape = (): Stroke[] => [{
  pts: spline([[-3.2, -1.7, -2.4], [-1.2, -1.3, -1.2], [1.5, -0.9, -0.3], [2.1, 0.6, 0.3], [0.7, 1.5, 0.2], [-0.8, 0.7, -0.5], [-0.4, -0.7, -1], [1.2, -1.0, -0.4], [2.3, 0.1, 0.8], [1.6, 1.3, 1.4], [0.2, 0.9, 1.6], [-0.1, -0.1, 1.5], [0.7, -0.6, 1.9], [1.45, 0.05, 2.4]], 24), r: 0.03,
}];

/* ---------- Les huit objets ---------- */
export const SHOP = { w: 2.3, top: 0.72, z: 0.45, win: { x: -0.36, y: -0.36, w: 1.3, h: 0.96 }, door: { x: 0.74, w: 0.5, top: 0.12 } };
export function shopShape(): Stroke[] {
  const { w, top, z, win, door } = SHOP, X = w / 2, bot = FLOOR;
  const lip: V3[] = [], n = 8;
  for (let i = 0; i < n; i++) lip.push(...arc(-X + (w / n) * (i + 0.5), 0.2, 0.98, w / n / 2, 0.11, Math.PI, TAU, 'xy', 8));
  return [
    { pts: seg([-X, bot, -z], [-X, top, -z], [-X, top, z], [-X, bot, z], [-X, bot, -z]), r: 0.017 },
    { pts: seg([-X, bot, z], [X, bot, z], [X, bot, -z], [X, top, -z], [X, top, z], [X, bot, z]), r: 0.018 },
    { pts: box(0, top + 0.08, 0, w + 0.18, 0.16, z * 2 + 0.16), r: 0.015 },
    { pts: rect(win.x, win.y, win.w, win.h, z + 0.05), r: 0.016 },
    { pts: rect(door.x, (bot + door.top) / 2, door.w, door.top - bot, z + 0.03, 0.02), r: 0.015 },
    { pts: arc(door.x - 0.16, -0.56, z + 0.07, 0.03, 0.03, 0, TAU, 'xy', 10), r: 0.012 },
    { pts: seg([-X, 0.52, z], [-X, 0.2, 0.98]), r: 0.015 },
    { pts: lip, r: 0.016 },
    { pts: seg([X, 0.2, 0.98], [X, 0.52, z], [-X, 0.52, z]), r: 0.015 },
    { pts: rect(0, top + 0.42, 1.36, 0.46, 0.3, 0.1), r: 0.017 },
    // Une tasse fumante sur l'enseigne : on comprend « commerce » sans lire.
    { pts: seg([-0.17, top + 0.5, 0.36], [-0.13, top + 0.3, 0.36], [0.09, top + 0.3, 0.36], [0.13, top + 0.5, 0.36], [-0.17, top + 0.5, 0.36]), r: 0.013 },
    { pts: arc(0.13, top + 0.42, 0.36, 0.07, 0.06, 1.5, -1.6, 'xy', 10), r: 0.011 },
  ];
}

export const BAG = { w: 1.56, h: 1.72, d: 0.72, y0: FLOOR };
export function bagShape(): Stroke[] {
  const { w, h, d, y0 } = BAG, X = w / 2, x = X * 0.93, z = d / 2, y1 = y0 + h;
  const handle = (zz: number, flip: boolean): V3[] => { const p = spline([[-0.36, y1 - 0.18, zz], [-0.35, y1 + 0.2, zz], [-0.2, y1 + 0.56, zz], [0.2, y1 + 0.56, zz], [0.35, y1 + 0.2, zz], [0.36, y1 - 0.18, zz]], 8); return flip ? p.reverse() : p; };
  return [
    { pts: seg([-x, y0, z], [x, y0, z], [X, y1, z], [-X, y1, z], [-x, y0, z], [-x, y0, -z], [-X, y1, -z], [-X, y1, z], [X, y1, z], [X, y1, -z], [x, y0, -z], [x, y0, z]), r: 0.019 },
    { pts: seg([X, y1, -z], [-X, y1, -z]), r: 0.016 },
    { pts: handle(-z, false), r: 0.03 },
    { pts: handle(z + 0.02, true), r: 0.034 },
    { pts: spline([[-0.3, y0 + 0.78, z + 0.025], [-0.16, y0 + 0.62, z + 0.025], [0, y0 + 0.57, z + 0.025], [0.16, y0 + 0.62, z + 0.025], [0.3, y0 + 0.78, z + 0.025]], 6), r: 0.022 },
  ];
}

export const BENCH = { w: 2.6, top: -0.18, d: 0.9, board: { y: 0.56, w: 2.3, h: 1.24, z: -0.4 }, cab: { x: 0.78, w: 0.86 } };
/** Contours des outils, centrés. Ils servent aussi de découpes sur le panneau. */
export const TOOLS: { x: number; y: number; out: V3[] }[] = [
  { x: -0.8, y: 0.54, out: seg([-0.06, -0.42, 0], [0.06, -0.42, 0], [0.05, 0.16, 0], [0.24, 0.16, 0], [0.24, 0.36, 0], [-0.2, 0.36, 0], [-0.28, 0.26, 0], [-0.2, 0.16, 0], [-0.05, 0.16, 0], [-0.06, -0.42, 0]) },
  { x: -0.16, y: 0.54, out: spline([[-0.055, -0.3, 0], [-0.1, -0.42, 0], [0, -0.48, 0], [0.1, -0.42, 0], [0.055, -0.3, 0], [0.055, 0.12, 0], [0.16, 0.24, 0], [0.15, 0.42, 0], [0.06, 0.44, 0], [0.05, 0.3, 0], [-0.05, 0.3, 0], [-0.06, 0.44, 0], [-0.15, 0.42, 0], [-0.16, 0.24, 0], [-0.055, 0.12, 0], [-0.055, -0.3, 0]], 4) },
  { x: 0.32, y: 0.54, out: seg([-0.09, -0.44, 0], [0.09, -0.44, 0], [0.09, -0.06, 0], [0.035, 0, 0], [0.03, 0.4, 0], [-0.03, 0.4, 0], [-0.035, 0, 0], [-0.09, -0.06, 0], [-0.09, -0.44, 0]) },
  { x: 0.82, y: 0.54, out: seg([-0.24, -0.4, 0], [0.26, -0.4, 0], [-0.24, 0.4, 0], [-0.24, -0.4, 0]) },
];
export function benchShape(): Stroke[] {
  const { w, top, d, board, cab } = BENCH, X = w / 2, z = d / 2;
  const s: Stroke[] = [
    { pts: seg([-X + 0.12, FLOOR, z - 0.1], [-X + 0.12, top, z - 0.1]), r: 0.02 },
    { pts: box(0, top + 0.06, 0, w, 0.12, d), r: 0.017 },
    { pts: rect(0, board.y, board.w, board.h, board.z + 0.05, 0.05), r: 0.017 },
    // Les découpes attendent chacune leur outil.
    ...TOOLS.map((t, i): Stroke => ({ pts: move(t.out, t.x, t.y, board.z + 0.12), r: 0.013, bone: i + 1 })),
    { pts: box(cab.x, (FLOOR + top) / 2, 0, cab.w, top - FLOOR, d - 0.1), r: 0.016 },
  ];
  for (let i = 0; i < 3; i++) {
    const y = top - 0.2 - i * 0.34;
    s.push({ pts: rect(cab.x, y, cab.w - 0.1, 0.28, z - 0.03, 0.03), r: 0.013, bone: 5 + i }, { pts: seg([cab.x - 0.12, y, z + 0.03], [cab.x + 0.12, y, z + 0.03]), r: 0.02, bone: 5 + i });
  }
  return s;
}

export const PHONE = { w: 1.08, h: 2.2, d: 0.14 };
const phoneFace = (bone: number, r: number, island: boolean): Stroke[] => {
  const { w, h, d } = PHONE, z = d / 2, zi = z + 0.034;
  return [
    { pts: rect(0, 0, w, h, z, r), r: 0.02, bone },
    island ? { pts: rect(0, h / 2 - 0.12, 0.28, 0.06, zi, 0.03), r: 0.008, bone } : { pts: arc(0, h / 2 - 0.12, zi, 0.035, 0.035, 0, TAU, 'xy', 12), r: 0.009, bone },
    { pts: spline([[-0.4, 0.34, zi], [-0.22, 0.62, zi], [-0.08, 0.44, zi], [0.12, 0.74, zi], [0.4, 0.34, zi]], 5), r: 0.013, bone },
    { pts: rect(0, 0.54, 0.86, 0.56, zi, 0.05), r: 0.011, bone },
    { pts: seg([-0.42, 0.08, zi], [0.3, 0.08, zi]), r: 0.018, bone },
    { pts: seg([0.1, -0.07, zi], [-0.42, -0.07, zi]), r: 0.009, bone },
    { pts: rect(-0.22, -0.38, 0.4, 0.36, zi, 0.05), r: 0.011, bone },
    { pts: rect(0.22, -0.38, 0.4, 0.36, zi, 0.05), r: 0.011, bone },
    { pts: rect(0, -0.78, 0.86, 0.2, zi, 0.1), r: 0.012, bone },
  ];
};
export const phonesShape = (): Stroke[] => [...phoneFace(1, 0.18, true), ...phoneFace(2, 0.1, false)];

/** Chaise : chaque pièce est une poutre entre deux points, avant → après. */
export interface Beam { a: V3; b: V3; a2: V3; b2: V3; t: number }
const SY = -0.28;
export const CHAIR: { legs: Beam[]; posts: Beam[]; slats: Beam[]; seat: { old: V3[]; now: V3[] } } = {
  legs: [
    { a: [-0.5, SY + 0.05, 0.45], b: [-0.78, FLOOR, 0.62], a2: [-0.5, SY, 0.45], b2: [-0.58, FLOOR, 0.54], t: 0.05 },
    { a: [0.52, SY - 0.1, 0.45], b: [0.4, FLOOR, 0.72], a2: [0.5, SY, 0.45], b2: [0.58, FLOOR, 0.54], t: 0.05 },
    { a: [0.5, SY - 0.12, -0.45], b: [0.86, FLOOR, -0.4], a2: [0.5, SY, -0.45], b2: [0.6, FLOOR, -0.62], t: 0.05 },
    { a: [-0.5, SY + 0.03, -0.45], b: [-0.42, FLOOR, -0.74], a2: [-0.5, SY, -0.45], b2: [-0.6, FLOOR, -0.62], t: 0.05 },
  ],
  posts: [
    { a: [-0.48, SY, -0.45], b: [-0.84, 1.0, -0.42], a2: [-0.5, SY, -0.45], b2: [-0.52, 1.22, -0.74], t: 0.05 },
    { a: [0.5, SY - 0.1, -0.45], b: [0.28, 0.78, -0.72], a2: [0.5, SY, -0.45], b2: [0.52, 1.22, -0.74], t: 0.05 },
  ],
  slats: [
    { a: [-0.72, 0.8, -0.44], b: [0.3, 0.42, -0.68], a2: [-0.51, 0.98, -0.7], b2: [0.51, 0.98, -0.7], t: 0.1 },
    { a: [-0.64, 0.42, -0.44], b: [0.36, 0.5, -0.62], a2: [-0.505, 0.66, -0.64], b2: [0.505, 0.66, -0.64], t: 0.1 },
    { a: [-0.58, 0.18, -0.45], b: [0.42, -0.02, -0.56], a2: [-0.5, 0.34, -0.58], b2: [0.5, 0.34, -0.58], t: 0.1 },
  ],
  seat: {
    old: [[-0.64, SY + 0.1, 0.56], [0.62, SY - 0.12, 0.6], [0.66, SY - 0.16, -0.52], [-0.6, SY + 0.05, -0.56]],
    now: [[-0.62, SY, 0.58], [0.62, SY, 0.58], [0.6, SY, -0.56], [-0.6, SY, -0.56]],
  },
};
export function chairShape(): Stroke[] {
  const beam = (k: Beam, r = 0.02): Stroke => ({ pts: [k.a, k.b], alt: [k.a2, k.b2], r });
  const c = CHAIR, up = (p: V3[], y: number): V3[] => [...p, p[0]].map(([a, b, d]) => [a, b + y, d]);
  const slat = (k: Beam): Stroke => { const f = (a: V3, b: V3): V3[] => [[a[0], a[1] + 0.09, a[2] + 0.03], [b[0], b[1] + 0.09, b[2] + 0.03], [b[0], b[1] - 0.09, b[2] + 0.03], [a[0], a[1] - 0.09, a[2] + 0.03], [a[0], a[1] + 0.09, a[2] + 0.03]]; return { pts: f(k.a, k.b), alt: f(k.a2, k.b2), r: 0.015 }; };
  return [beam(c.legs[0], 0.03), { pts: up(c.seat.old, -0.05), alt: up(c.seat.now, -0.05), r: 0.018 }, { pts: up(c.seat.old, 0.06), alt: up(c.seat.now, 0.06), r: 0.02 }, beam(c.legs[1], 0.03), beam(c.legs[2], 0.03), beam(c.legs[3], 0.03), beam(c.posts[0], 0.03), ...c.slats.map(slat), beam(c.posts[1], 0.03)];
}

export const CUBE = 0.74;
export const CUBES: { x: number; y: number; ry: number; icon: 'image' | 'text' | 'heart' | 'play' | 'star' | 'cart' }[] = [
  { x: -0.86, y: 0, ry: 0.12, icon: 'image' }, { x: 0, y: 0, ry: -0.08, icon: 'text' }, { x: 0.86, y: 0, ry: 0.06, icon: 'cart' },
  { x: -0.42, y: 1, ry: -0.1, icon: 'heart' }, { x: 0.44, y: 1, ry: 0.14, icon: 'play' }, { x: 0.02, y: 2, ry: -0.2, icon: 'star' },
];
export const cubeIcon = (k: (typeof CUBES)[number]['icon']): V3[][] => {
  const star: V3[] = []; for (let i = 0; i <= 10; i++) { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.1 : 0.23; star.push([Math.cos(a) * r, Math.sin(a) * r, 0]); }
  return {
    image: [rect(0, 0, 0.44, 0.36), seg([-0.2, -0.14, 0], [-0.06, 0.06, 0], [0.02, -0.04, 0], [0.1, 0.04, 0], [0.2, -0.14, 0])],
    text: [seg([-0.2, 0.16, 0], [0.2, 0.16, 0]), seg([0.2, 0.04, 0], [-0.2, 0.04, 0]), seg([-0.2, -0.08, 0], [0.2, -0.08, 0]), seg([0.04, -0.2, 0], [-0.2, -0.2, 0])],
    heart: [spline([[0, -0.21, 0], [-0.2, 0, 0], [-0.21, 0.14, 0], [-0.1, 0.2, 0], [0, 0.1, 0], [0.1, 0.2, 0], [0.21, 0.14, 0], [0.2, 0, 0], [0, -0.21, 0]], 5)],
    play: [seg([-0.12, -0.2, 0], [0.2, 0, 0], [-0.12, 0.2, 0], [-0.12, -0.2, 0])],
    star: [star],
    cart: [seg([-0.24, 0.17, 0], [-0.15, 0.17, 0], [-0.08, -0.08, 0], [0.16, -0.08, 0], [0.22, 0.1, 0], [-0.13, 0.1, 0]), arc(-0.05, -0.18, 0, 0.035, 0.035, 0, TAU, 'xy', 10), arc(0.13, -0.18, 0, 0.035, 0.035, 0, TAU, 'xy', 10)],
  }[k];
};
/** Chaque cube est tracé autour de son propre centre : sa pièce mobile le place. */
export const cubesShape = (): Stroke[] => CUBES.flatMap((c, i): Stroke[] => [{ pts: box(0, 0, 0, CUBE, CUBE, CUBE), r: 0.016, bone: i + 1 }, ...cubeIcon(c.icon).map((p): Stroke => ({ pts: move(p, 0, 0, CUBE / 2 + 0.026), r: 0.016, bone: i + 1 }))]);

export const LIGHT = { y0: -1.02, y1: 0.62, r0: 0.5, r1: 0.31 };
/** Le rocher : v = 0 au ras de l'eau, 1 au sommet. */
export const rockPoint = (a: number, v: number): V3 => { const k = 1 + 0.09 * Math.sin(a * 3 + 1) + 0.06 * Math.sin(a * 7) + 0.03 * Math.sin(a * 11 + 2), r = k * Math.sqrt(1 - v * v * 0.8); return [Math.cos(a) * r * 1.12, FLOOR + 0.01 + v * 0.27 * (1 + 0.12 * Math.sin(a * 5) * (1 - v)), Math.sin(a) * r * 0.84]; };
export function lighthouseShape(): Stroke[] {
  const { y0, y1, r0, r1 } = LIGHT, helix: V3[] = [], turns = 4;
  for (let i = 0; i <= 200; i++) { const k = i / 200, a = k * turns * TAU + 0.6, r = r0 + (r1 - r0) * k + 0.012; helix.push([Math.cos(a) * r, y0 + (y1 - y0) * k, Math.sin(a) * r]); }
  return [
    { pts: Array.from({ length: 81 }, (_, i) => rockPoint((i / 80) * TAU, 0)), r: 0.018 },
    { pts: arc(0, y0, 0, r0 + 0.02, r0 + 0.02, 0, TAU, 'xz'), r: 0.018 },
    { pts: seg([-r0, y0, 0], [-r1, y1, 0]), r: 0.018 },
    { pts: helix.reverse(), r: 0.019 },
    { pts: seg([r0, y0, 0], [r1, y1, 0]), r: 0.018 },
    { pts: arc(0, y1 + 0.03, 0, 0.45, 0.45, 0, TAU, 'xz'), r: 0.02 },
    { pts: arc(0, y1 + 0.2, 0, 0.45, 0.45, 0, TAU, 'xz'), r: 0.012 },
    ...[0, 1, 2, 3].map((i): Stroke => { const a = (i / 4) * TAU + 0.7, x = Math.cos(a) * 0.23, z = Math.sin(a) * 0.23; return { pts: i % 2 ? seg([x, y1 + 0.52, z], [x, y1 + 0.06, z]) : seg([x, y1 + 0.06, z], [x, y1 + 0.52, z]), r: 0.013 }; }),
    { pts: arc(0, y1 + 0.52, 0, 0.33, 0.33, 0, TAU, 'xz'), r: 0.018 },
    { pts: spline([[-0.33, y1 + 0.52, 0], [-0.24, y1 + 0.7, 0], [0, y1 + 0.82, 0], [0.24, y1 + 0.7, 0], [0.33, y1 + 0.52, 0]], 8), r: 0.016 },
    { pts: seg([0, y1 + 0.82, 0], [0, y1 + 1.02, 0]), r: 0.014 },
  ];
}

const DROOP: V3[] = [[0, -0.62, 0], [0.03, -0.2, 0.02], [0.14, 0.16, 0.04], [0.42, 0.34, 0.08], [0.72, 0.2, 0.1], [0.84, -0.1, 0.12]];
const TALL: V3[] = [[0, -0.62, 0], [-0.03, -0.28, 0.02], [0.03, 0.06, 0.02], [0.02, 0.42, 0], [-0.03, 0.76, 0.02], [0, 1.02, 0.04]];
export const STEM = { droop: DROOP, tall: TALL };
/** Feuilles : position sur la tige (0–1), direction et longueur, fatiguées puis en forme. */
export const LEAVES = [
  { t: 0.24, side: -1, len: 0.62, old: -1.0, now: 0.55, yaw: 0.3 }, { t: 0.36, side: 1, len: 0.66, old: -1.1, now: 0.5, yaw: -0.35 },
  { t: 0.52, side: -1, len: 0.56, old: -1.2, now: 0.62, yaw: -0.3 }, { t: 0.64, side: 1, len: 0.52, old: -1.25, now: 0.66, yaw: 0.35 }, { t: 0.78, side: -1, len: 0.4, old: -1.3, now: 0.75, yaw: 0.2 },
];
export const POT = { r0: 0.36, r1: 0.52, y0: FLOOR, y1: -0.6 };
/** Contour d'une feuille ; `a` = inclinaison, dans le plan de la feuille. */
export function leafOutline(o: V3, side: number, len: number, a: number, yaw: number, w = 0.34): V3[] {
  const pts: V3[] = [];
  for (let i = 0; i <= 20; i++) { const k = i / 20, u = k <= 0.5 ? k * 2 : 2 - k * 2, up = k <= 0.5 ? 1 : -1; pts.push([u * len, Math.sin(u * Math.PI) ** 0.8 * len * w * 0.5 * up + u * u * len * 0.06, 0]); }
  return spin(spin(pts, 2, a), 1, yaw).map(([x, y, z]) => [o[0] + x * side, o[1] + y, o[2] + z] as V3);
}
export const petals = (c: V3, r: number, n = 6, close = 0): V3[] => { const p: V3[] = []; for (let i = 0; i <= n * 10; i++) { const a = (i / (n * 10)) * TAU, k = r * (0.34 + 0.66 * Math.abs(Math.sin((a * n) / 2)) ** 0.7) * (1 - close); p.push([c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k, c[2] + 0.03]); } return p; };
const pointAt = (p: V3[], t: number) => p[Math.round(t * (p.length - 1))];
export function plantShape(): Stroke[] {
  const a = spline(STEM.droop, 10), b = spline(STEM.tall, 10), { r0, r1, y0, y1 } = POT;
  return [
    { pts: arc(0, y0, 0, r0, r0, 0, TAU, 'xz'), r: 0.017 },
    { pts: seg([r0, y0, 0], [r1 - 0.04, y1 - 0.14, 0], [r1 + 0.03, y1 - 0.14, 0], [r1 + 0.03, y1, 0]), r: 0.017 },
    { pts: arc(0, y1, 0, r1 + 0.03, r1 + 0.03, 0, TAU, 'xz'), r: 0.018 },
    { pts: arc(0, y1 - 0.14, 0, r1 + 0.03, r1 + 0.03, 0, -Math.PI, 'xz', 24), r: 0.014 },
    { pts: seg([-r1 + 0.04, y1 - 0.14, 0], [-r0, y0, 0]), r: 0.017 },
    ...LEAVES.map((l): Stroke => ({ pts: leafOutline(pointAt(a, l.t), l.side, l.len, l.old, l.yaw), alt: leafOutline(pointAt(b, l.t), l.side, l.len, l.now, l.yaw), r: 0.014 })),
    { pts: a, alt: b, r: 0.03 },
    { pts: petals(a[a.length - 1], 0.34, 6, 0.62), alt: petals(b[b.length - 1], 0.36), r: 0.016 },
  ];
}
