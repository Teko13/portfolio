import { arc, clamp, lerp, rect, seg, smooth, spin, spline, TAU, type Stroke, type V3 } from '../lib/strokes';
import OUTFITS from './outfits.json';
import { screen, side } from './worlds';

/**
 * Les mondes des projets : pour chacun, ce que la ligne trace. Les volumes qui
 * viennent s'y poser sont dans scene/objects/projects.ts et lisent les mêmes cotes.
 */

/** Rectangle très arrondi, à courbure continue. */
export function squircle(cx: number, cy: number, w: number, h: number, e: number, z = 0, n = 56, a0 = Math.PI): V3[] {
  return Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (i / n) * TAU, c = Math.cos(t), s = Math.sin(t); return [cx + w * Math.sign(c) * Math.abs(c) ** (2 / e), cy + h * Math.sign(s) * Math.abs(s) ** (2 / e), z]; });
}

/** Fait partir une boucle du point le plus proche : la ligne y entre sans traverser l'objet. */
function enter(loop: V3[], [x, y]: [number, number]): V3[] {
  const m = loop.length - 1; let b = 0; for (let i = 1; i < m; i++) if (Math.hypot(loop[i][0] - x, loop[i][1] - y) < Math.hypot(loop[b][0] - x, loop[b][1] - y)) b = i;
  return b ? [...loop.slice(b, m), ...loop.slice(0, b), loop[b]] : loop;
}
/** Le côté par lequel la ligne arrive : l'écran est à gauche, ou en dessous sur mobile. */
const gateway = (mobile: boolean): [number, number] => (mobile ? [1.2, -1.6] : [-2, 0]);

/* ---------- Aero Vision : les lunettes ---------- */
export const AERO = { cx: 0.62, a: 0.47, b: 0.335, rim: 0.062, y: 0.2, x: 1.12, len: 1.55 };
const lensAt = (t: number, grow: number, s: number, z: number): V3 => {
  const c = Math.cos(t), q = Math.sin(t), x = (AERO.a + grow) * Math.sign(c) * Math.abs(c) ** (2 / 2.7), y = (AERO.b + grow) * Math.sign(q) * Math.abs(q) ** (2 / 2.7);
  return [s * (AERO.cx + x * (1 + (0.05 * y) / AERO.b)), AERO.y + y + (0.045 * x) / AERO.a, z];
};
export const lensRing = (s: number, grow = 0, z = 0, n = 56): V3[] => Array.from({ length: n + 1 }, (_, i) => lensAt((i / n) * TAU, grow, s, z));
/** Contour de la face : un verre, le pont, l'autre verre, et retour. */
export const aeroFront = (z = 0): V3[] => {
  const a = 2.86 - TAU, b = 2.32, half = (s: number) => Array.from({ length: 49 }, (_, i) => lensAt(a + ((b - a) * i) / 48, AERO.rim, s, z)), r = half(1), l = half(-1).reverse();
  return [...r, ...l, r[0]];
};
/** Profil d'une branche, de la charnière (u = 0) au bout de l'oreille (u = 1). */
export const templeOutline = (n = 26): [number, number][] => {
  const mid = (u: number) => AERO.y + 0.13 - 0.42 * clamp((u - 0.66) / 0.34) ** 1.6, half = (u: number) => lerp(0.078, 0.05, smooth(u / 0.75)) + 0.012 * smooth((u - 0.7) / 0.3), tip = (u: number) => Math.sqrt(Math.max(0, 1 - clamp((u - 0.94) / 0.06) ** 2)), up: [number, number][] = [], down: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const u = i / n; up.push([u * AERO.len, mid(u) + half(u) * tip(u)]); down.push([u * AERO.len, mid(u) - half(u) * tip(u)]); }
  return [...up, ...down.reverse(), up[0]];
};
export function aeroShape(mobile = false): Stroke[] {
  const temple = (s: number): V3[] => templeOutline(20).map(([d, y]) => [s * (AERO.x + 0.035), y, -d - 0.04]);
  return [
    ...screen(mobile),
    { pts: temple(-1), r: 0.013, bone: 4 },
    { pts: aeroFront(0.05), r: 0.015, bone: 2 },
    { pts: lensRing(-1, 0.004, 0.052), r: 0.011, bone: 2 }, { pts: lensRing(1, 0.004, 0.052), r: 0.011, bone: 2 },
    { pts: lensRing(1, -0.012, 0.03), r: 0.008, bone: 3 }, { pts: lensRing(-1, -0.012, 0.03), r: 0.008, bone: 3 },
    { pts: temple(1), r: 0.013, bone: 5 },
  ];
}

/* ---------- MUE : le téléphone et ses coques ---------- */
export const PHONE = { w: 1.08, h: 2.2, r: 0.23, y: 0.06, z: 0.133, cam: { x: -0.145, y: 0.795, w: 0.29, h: 0.2 } };
export const SKINS = ['onde', 'zeste', 'strate', 'ecaille', 'galet', 'nuit'] as const;
const inCase = (x: number, y: number, pad = 0.055) => {
  const { w, h, r, cam } = PHONE, ax = Math.abs(x) - (w / 2 - r), ay = Math.abs(y) - (h / 2 - r);
  return Math.hypot(Math.max(ax, 0), Math.max(ay, 0)) + Math.min(Math.max(ax, ay), 0) < r - pad && !(Math.abs(x - cam.x) < cam.w + 0.07 && Math.abs(y - cam.y) < cam.h + 0.07);
};
/** Coupe un trait aux bords de la coque et autour de l'appareil photo. */
const clip = (pts: [number, number][]): [number, number][][] => { const out: [number, number][][] = []; let cur: [number, number][] = []; pts.forEach(([x, y]) => { if (inCase(x, y)) cur.push([x, y]); else { if (cur.length > 2) out.push(cur); cur = []; } }); if (cur.length > 2) out.push(cur); return out; };
export const WAVE = (y: number, k: number) => { const cm = y / 0.1438; return (0.85 * Math.sin(cm * 0.42 + 0.6) + 0.26 * Math.sin(cm * 0.95 + 2) + ((0.5 + 0.64 * smooth((cm + 9.5) / 18)) * k) / 1.0) * 0.1438; };
export const LAYER = (x: number, k: number) => -0.86 + k * 0.4 + 0.17 * Math.sin(x * 3.1 + k * 1.9) + 0.08 * Math.sin(x * 6.3 + k * 2.7);
export const STONES = Array.from({ length: 46 }, (_, i) => { const a = i * 2.39996, r = 0.13 * Math.sqrt(i + 0.6), n = 5 + (i % 3), s = 0.05 + ((i * 37) % 11) * 0.0055; return { x: Math.cos(a) * r * 0.66, y: Math.sin(a) * r * 1.35, hue: (i * 7) % 4, pts: Array.from({ length: n }, (_, j): [number, number] => { const t = i + (j / n) * TAU, q = s * (0.75 + 0.35 * Math.abs(Math.sin(i * 3 + j * 5))); return [Math.cos(a) * r * 0.66 + Math.cos(t) * q, Math.sin(a) * r * 1.35 + Math.sin(t) * q]; }) }; }).filter((s) => s.pts.every(([x, y]) => inCase(x, y, 0.03)));
export const STARS: [number, number][] = [[-0.32, 0.42], [-0.08, 0.5], [0.1, 0.24], [0.36, 0.36], [0.33, -0.02], [0.08, -0.12], [-0.22, 0.02], [-0.36, -0.3], [-0.1, -0.44], [0.2, -0.36], [0.36, -0.62], [0.06, -0.84], [-0.3, -0.76]];
/** Le motif de chaque coque, en traits : la ligne le redessine à chaque changement. */
export function motif(skin: number): [number, number][][] {
  const col = (f: (y: number) => number) => Array.from({ length: 61 }, (_, i): [number, number] => { const y = -1.1 + (i / 60) * 2.2; return [f(y), y]; }), row = (f: (x: number) => number) => Array.from({ length: 41 }, (_, i): [number, number] => { const x = -0.54 + (i / 40) * 1.08; return [x, f(x)]; });
  switch (SKINS[skin % SKINS.length]) {
    case 'zeste': { const o: [number, number] = [0.06, -0.94], rays = Array.from({ length: 7 }, (_, i) => { const a = 0.42 + i * 0.385; return clip(Array.from({ length: 41 }, (_, j): [number, number] => { const q = 0.16 + (j / 40) * 2.1; return [o[0] + Math.cos(a) * q, o[1] + Math.sin(a) * q]; })); }).flat(); return [...rays, ...[0.78, 1.42].flatMap((q) => clip(Array.from({ length: 61 }, (_, j): [number, number] => { const a = 0.02 + (j / 60) * 3.1; return [o[0] + Math.cos(a) * q, o[1] + Math.sin(a) * q]; })))]; }
    case 'strate': return [0, 1, 2, 3].flatMap((k) => clip(row((x) => LAYER(x, k))));
    case 'ecaille': return Array.from({ length: 9 }, (_, j) => { const p: [number, number][] = [], y = -0.86 + j * 0.2, off = (j % 2) * 0.125; for (let i = -3; i < 3; i++) for (let q = 0; q <= 10; q++) { const a = Math.PI * (1 - q / 10); p.push([i * 0.25 + off + 0.125 + Math.cos(a) * 0.125, y + Math.sin(a) * 0.13]); } return clip(p); }).flat();
    case 'galet': return STONES.filter((_, i) => i % 3 === 0).map((s) => [...s.pts, s.pts[0]]);
    case 'nuit': return [STARS];
    default: return [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4].flatMap((k) => clip(col((y) => WAVE(y, k * 0.92))));
  }
}
export function mueShape(mobile = false, skin = 0): Stroke[] {
  const { w, h, y, z, cam } = PHONE, box = (z0: number, pad = 0): V3[] => rect(0, y, w + pad, h + pad, z0, PHONE.r, 12);
  return [
    ...screen(mobile),
    { pts: enter(box(-0.13, -0.05), gateway(mobile)), r: 0.011, bone: 2 },
    { pts: box(z), r: 0.015, bone: 3 },
    { pts: rect(cam.x, y + cam.y, cam.w * 2, cam.h * 2, z, 0.13, 9), r: 0.011, bone: 3 },
    ...motif(skin).map((p): Stroke => ({ pts: p.map(([a, b]) => [a, b + y, z]), r: 0.0085, bone: 3 })),
  ];
}

/* ---------- Minaude : le rouge à lèvres et son ruban ---------- */
export const LIP = { base: -1.24, top: -0.1, r: 0.33, tube: 0.26, bullet: 0.205, tip: 1.02, cap: { x: 0.86, y: -0.7, z: -0.62, r: 0.31, h: 1.08 } };
const BOW: V3[] = spline([[-0.6, -1.0, 0.5], [-0.42, -0.62, 0.58], [-0.12, -0.12, 0.5], [0, 0.02, 0.46], [0.42, 0.2, 0.64], [0.86, 0.3, 0.58], [1.04, 0.28, 0.42], [0.62, 0.14, 0.3], [0, 0.02, 0.4], [-0.62, 0.14, 0.3], [-1.04, 0.28, 0.42], [-0.86, 0.3, 0.58], [-0.42, 0.2, 0.64], [0, 0.02, 0.46], [0.12, -0.12, 0.5], [0.4, -0.66, 0.58], [0.64, -1.08, 0.5]], 10);
const at = (p: V3[], t: number): V3 => { const q = clamp(t) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(q)), f = q - i; return [lerp(p[i][0], p[i + 1][0], f), lerp(p[i][1], p[i + 1][1], f), lerp(p[i][2], p[i + 1][2], f)]; };
/** Le ruban : `v` parcourt sa largeur de -1 à 1. `bow` = 0 il s'enroule, 1 il est noué. */
export function ribbonAt(t: number, v: number, bow: 0 | 1, a0 = Math.PI): V3 {
  if (!bow) { const a = a0 + t * TAU * 2.35, R = 0.52 + 0.1 * Math.sin(t * 7), w = 0.115 * Math.min(1, Math.sin(Math.PI * clamp(t * 0.94 + 0.03)) * 3.4), lean = 0.05 * v * Math.sin(t * 15); return [Math.cos(a) * (R + lean), -0.98 + t * 1.86 + v * w, Math.sin(a) * (R + lean)]; }
  const p = at(BOW, t), loop = clamp(1 - Math.abs(Math.abs(t - 0.5) - 0.19) / 0.17), tail = Math.max(clamp((0.16 - t) / 0.12), clamp((t - 0.84) / 0.12)), w = 0.045 + 0.25 * smooth(loop) + 0.1 * smooth(tail), f = smooth(tail), pli = 0.05 * smooth(loop) * Math.cos(v * 4.2);
  return [p[0] + v * w * f, p[1] + v * w * (1 - f) + v * w * 0.35 * f * (t < 0.5 ? -1 : 1), p[2] + pli];
}
export function minaudeShape(mobile = false): Stroke[] {
  const n = 90, edge = (v: number, bow: 0 | 1): V3[] => Array.from({ length: n + 1 }, (_, i) => ribbonAt(i / n, v, bow, side(mobile))), loop = (bow: 0 | 1): V3[] => [...edge(-1, bow), ...edge(1, bow).reverse()];
  const { base, top, r, tube, bullet, tip, cap } = LIP, ring = (y: number, q: number, x = 0, z = 0): V3[] => arc(x, y, z, q, q, side(mobile), side(mobile) + TAU, 'xz', 44);
  const flank = (s: number): V3[] => Array.from({ length: 16 }, (_, i) => { const u = i / 15; return [s * (r + 0.004 - 0.055 * Math.sin(u * Math.PI) ** 1.4), lerp(base, top, u), 0]; });
  return [
    ...screen(mobile),
    { pts: loop(0), alt: loop(1), r: 0.0095, fix: true },
    { pts: ring(base, r + 0.004), r: 0.013 }, { pts: flank(1), r: 0.009 }, { pts: ring(top, r + 0.004), r: 0.011 }, { pts: flank(-1), r: 0.009 }, { pts: ring(top + 0.1, tube + 0.02), r: 0.009 },
    { pts: [...arc(0, 0.42, 0, bullet, bullet, 0, TAU, 'xz', 30), ...spline([[bullet, 0.42, 0], [bullet, tip - 0.3, 0], [bullet * 0.7, tip - 0.14, 0], [-bullet * 0.35, tip + 0.02, 0], [-bullet, tip - 0.1, 0], [-bullet, 0.42, 0]], 8)], r: 0.011, bone: 2 },
    { pts: ring(cap.y - cap.h / 2, cap.r + 0.004, cap.x, cap.z), r: 0.011, bone: 3 }, { pts: seg([cap.x + cap.r, cap.y - cap.h / 2, cap.z], [cap.x + cap.r, cap.y + cap.h / 2 - 0.06, cap.z]), r: 0.009, bone: 3 }, { pts: ring(cap.y + cap.h / 2, cap.r - 0.02, cap.x, cap.z), r: 0.011, bone: 3 }, { pts: seg([cap.x - cap.r, cap.y + cap.h / 2 - 0.06, cap.z], [cap.x - cap.r, cap.y - cap.h / 2, cap.z]), r: 0.009, bone: 3 },
  ];
}

/* ---------- Sillage : le hublot, et l'avion qui laisse la ligne derrière lui ---------- */
export const HUBLOT = { y: 0.06, w: 0.84, h: 1.12, gw: 0.55, gh: 0.8, e: 3.1 };
export const wakeAt = (a: number): V3 => [Math.cos(a) * 1.3, 0.12 - 0.86 * Math.sin(a), Math.sin(a) * 0.78 + 0.04];
export function sillageShape(mobile = false): Stroke[] {
  const { y, w, h, gw, gh, e } = HUBLOT, a = side(mobile);
  return [
    ...screen(mobile),
    { pts: Array.from({ length: 91 }, (_, i) => wakeAt(a + (i / 90) * TAU)), r: 0.0105 },
    { pts: squircle(0, y, w + 0.052, h + 0.052, e, 0.02), r: 0.015 },
    { pts: squircle(0, y, (w + gw) / 2 - 0.03, (h + gh) / 2 - 0.03, e, 0.134), r: 0.009 },
    { pts: squircle(0, y, gw, gh, e, 0.075), r: 0.013 },
  ];
}

/* ---------- Personne : une tenue que personne ne porte ---------- */
export const WEAR = { s: 1.42, y: -1.2 };
export const personneShape = (mobile = false, look = 0): Stroke[] => [
  ...screen(mobile),
  ...(OUTFITS as V3[][][])[look % OUTFITS.length].map((c, i): Stroke => { const p = spline(c.map((q): V3 => [q[0] * WEAR.s, q[1] * WEAR.s + WEAR.y, q[2] * WEAR.s]), 3, true); return { pts: i ? p : enter(p, gateway(mobile)), r: 0.012, bone: 2 }; }),
];

/* ---------- Aplomb : la grue et l'immeuble qui monte ---------- */
export const CRANE = { x: -0.94, z: -0.2, w: 0.17, y0: -1.25, y1: 1.24, jib: 1.34, back: -1.42, h: 0.17 };
export const TOWER = { x: 0.4, z: 0.02, w: 1.16, d: 0.86, h: 0.46, y: -1.17, wait: 0.36 };
export function aplombShape(mobile = false): Stroke[] {
  const { x, z, w, y0, y1, jib, back, h } = CRANE, T = TOWER, f = z + w / 2, mast: V3[] = [[x - w / 2, y0, f], [x - w / 2, y1, f]], arm: V3[] = [[back, y1, f]], n = 13, k = 12;
  for (let i = n; i >= 0; i--) mast.push([x + (i % 2 ? w / 2 : -w / 2), y0 + ((y1 - y0) * i) / n, f]);
  mast.push([x + w / 2, y0, f], [x + w / 2, y1, f]);
  arm.push([jib, y1, f]); for (let i = k; i >= 0; i--) arm.push([lerp(back, jib, i / k), y1 + (i % 2 ? h : 0), f]);
  arm.push([lerp(back, jib, 1 / k), y1 + h, f], [lerp(back, jib, 11 / k), y1 + h, f]);
  const X = T.w / 2, Z = T.d / 2, top = T.wait + T.h, ring = (y: number): V3[] => [[-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z], [-X, y, Z]].map(([a, b, c]) => [a + T.x, b, c + T.z]), post = (sx: number, sz: number): V3[] => [[T.x + sx * X, top, T.z + sz * Z], [T.x + sx * X, T.wait, T.z + sz * Z]];
  return [
    ...screen(mobile),
    { pts: mast, r: 0.0105 }, { pts: arm, r: 0.0105 },
    { pts: seg([T.x - 0.34, top + 0.17, T.z], [T.x + 0.34, top + 0.17, T.z]), r: 0.014, bone: 2 },
    { pts: ring(top), r: 0.013, bone: 2 }, ...([[-1, 1], [1, 1], [1, -1]] as const).map(([a, b]): Stroke => ({ pts: post(a, b), r: 0.011, bone: 4 })),
    // Les deux étages déjà debout.
    { pts: ring(T.y + 0.012 + 2 * T.h), r: 0.012 }, { pts: [[X, 2, Z], [X, 0, Z], [-X, 0, Z], [-X, 1, Z], [X, 1, Z], [X, 1, -Z], [X, 0, -Z], [X, 2, -Z]].map(([a, k, c]) => [T.x + a, T.y + 0.012 + k * T.h, T.z + c]), r: 0.01 }, { pts: seg([T.x + X, T.y, T.z - Z], [T.x + X, T.y, T.z + Z], [T.x - X, T.y, T.z + Z], [T.x - X, T.y + 0.012 + 2 * T.h, T.z + Z]), r: 0.012 },
  ];
}

/* ---------- CertiScan : un téléphone lit un document ---------- */
export const DOC = { x: 0.36, y: 0.12, z: -0.4, w: 1.22, h: 1.66, turn: -0.12, code: { x: -0.3, y: -0.46, s: 0.4 } };
export const SCAN = { x: -0.62, y: -0.42, z: 0.42, w: 0.72, h: 1.44, turn: 0.42 };
export const BADGE: V3 = [0.98, 0.86, -0.24];
export const onDoc = (x: number, y: number, z = 0): V3 => spin([[DOC.x + x, DOC.y + y, DOC.z + z]], 1, DOC.turn, [DOC.x, 0, DOC.z])[0];
export const onScan = (x: number, y: number, z = 0): V3 => spin([[SCAN.x + x, SCAN.y + y, SCAN.z + z]], 1, SCAN.turn, [SCAN.x, 0, SCAN.z])[0];
export function certiscanShape(mobile = false): Stroke[] {
  const X = DOC.w / 2, Y = DOC.h / 2, c = DOC.code, s = c.s / 2, d = (...p: [number, number][]): V3[] => p.map(([x, y]) => onDoc(x, y, 0.02)), k = 0.22;
  const phone: Stroke[] = [
    { pts: rect(0, 0, SCAN.w, SCAN.h, 0.055, 0.11).map((p) => onScan(...p)), r: 0.014, bone: 2 },
    { pts: rect(0, 0, SCAN.w - 0.07, SCAN.h - 0.07, 0.058, 0.08).map((p) => onScan(...p)), r: 0.007, bone: 2 },
  ], sheet: Stroke[] = [
    ...[0.62, 0.74, 0.5, 0.7].map((w, i): Stroke => ({ pts: d([-0.476, 0.4 - i * 0.08], [-0.476 + w * 1.16, 0.4 - i * 0.08]), r: 0.008 })),
    { pts: d([c.x - s, c.y - s], [c.x + s, c.y - s], [c.x + s, c.y + s], [c.x - s, c.y + s], [c.x - s, c.y - s]), r: 0.012 },
    { pts: enter(d([-X, -Y], [X, -Y], [X, Y - k], [X - k, Y], [X - k, Y - k], [X, Y - k], [X - k, Y], [-X, Y], [-X, -Y]), gateway(mobile)), r: 0.013 },
  ];
  return [
    ...screen(mobile), ...(mobile ? [...sheet.reverse(), ...phone] : [...phone, ...sheet]),
    { pts: [...arc(BADGE[0], BADGE[1], BADGE[2], 0.25, 0.25, 0, TAU, 'xy', 36)], r: 0.014, bone: 3 },
    { pts: seg([BADGE[0] - 0.11, BADGE[1] + 0.005, BADGE[2] + 0.05], [BADGE[0] - 0.03, BADGE[1] - 0.08, BADGE[2] + 0.05], [BADGE[0] + 0.12, BADGE[1] + 0.09, BADGE[2] + 0.05]), r: 0.02, bone: 3 },
  ];
}
