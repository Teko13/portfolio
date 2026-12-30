import { spline, type Stroke, type V2, type V3 } from '../lib/strokes';

/** Écriture liée dessinée pour ce site. Ligne de base y = 0, hauteur d'œil = 1. */
const GLYPH: Record<string, V2[]> = {
  e: [[0, 0.3], [0.36, 0.5], [0.58, 0.82], [0.42, 1.04], [0.17, 0.8], [0.14, 0.32], [0.4, 0], [0.8, 0.24]],
  k: [[0, 0.3], [0.32, 1.25], [0.44, 2.05], [0.3, 2.3], [0.15, 1.75], [0.1, 0.9], [0.08, 0.04], [0.12, 0.3], [0.3, 0.86], [0.58, 1.0], [0.6, 0.74], [0.36, 0.54], [0.24, 0.52], [0.44, 0.4], [0.62, 0.06], [0.98, 0.26]],
  o: [[0, 0.4], [0.3, 0.92], [0.52, 1.02], [0.2, 0.86], [0.1, 0.4], [0.34, 0], [0.68, 0.2], [0.74, 0.7], [0.54, 1.02], [0.62, 0.84], [1.0, 0.92]],
  a: [[0, 0.4], [0.32, 0.92], [0.66, 0.98], [0.3, 0.98], [0.08, 0.5], [0.26, 0.02], [0.56, 0.26], [0.74, 0.96], [0.7, 0.4], [0.84, 0.02], [1.12, 0.28]],
  b: [[0, 0.3], [0.32, 1.25], [0.44, 2.05], [0.3, 2.3], [0.15, 1.7], [0.1, 0.7], [0.24, 0.04], [0.56, 0.12], [0.7, 0.6], [0.52, 1.0], [0.56, 0.82], [1.0, 0.92]],
  r: [[0, 0.4], [0.2, 0.9], [0.27, 1.16], [0.36, 0.96], [0.62, 0.94], [0.6, 0.45], [0.74, 0.02], [1.16, 0.28]],
  i: [[0, 0.3], [0.26, 0.98], [0.24, 0.4], [0.38, 0.02], [0.68, 0.3]],
  c: [[0, 0.3], [0.34, 0.84], [0.62, 0.9], [0.4, 1.03], [0.12, 0.66], [0.18, 0.14], [0.5, 0], [0.86, 0.28]],
};
// La capitale se trace d'un geste : la barre, retour sur ses pas, le fût, puis le crochet qui file vers la lettre suivante.
const CAP: V2[] = [[-0.16, 1.86], [0.02, 2.18], [0.5, 2.26], [1.1, 2.24], [1.62, 2.34], [1.94, 2.5], [1.93, 2.47], [1.6, 2.31], [1.2, 2.22], [0.98, 2.08], [0.88, 1.5], [0.72, 0.5], [0.42, 0.02], [0.1, 0.05], [0.02, 0.3]];
const T_OUT: V2[] = [[0.24, 0.44], [0.6, 0.26], [1.0, 0.28]];
// Le F remonte et coupe son fût avant de rejoindre le « a ».
const F_OUT: V2[] = [[0.1, 0.72], [0.36, 1.1], [0.8, 1.24], [1.3, 1.2]];

interface Word { strokes: V2[][]; width: number }
function lower(word: string, x0: number, lead: V2[], skip: number): Word {
  let x = x0, pts: V2[] = [...lead]; const strokes: V2[][] = [];
  [...word].forEach((ch, i) => {
    const g = GLYPH[ch];
    g.forEach((p, k) => { if (k > 0 && !(i === 0 && k < skip)) pts.push([x + p[0], p[1]]); });
    // Le point du i se pose au passage, puis l'écriture reprend.
    if (ch === 'i') { strokes.push(pts, [[x + 0.4, 1.52], [x + 0.46, 1.6], [x + 0.4, 1.62]]); pts = [[x + g[g.length - 1][0], g[g.length - 1][1]]]; }
    x += g[g.length - 1][0];
  });
  strokes.push(pts); return { strokes, width: x };
}
function build(cap: 'T' | 'F', rest: string): Word {
  return cap === 'T' ? lower(rest, 1.02, [...CAP, ...T_OUT], 1) : lower(rest, 1.06, [...CAP, ...F_OUT], 2);
}

const toStroke = (p: V2[], s: number, ox: number, oy: number, z: number, r: number): Stroke => ({
  // Légère inclinaison vers la droite, et une petite profondeur pour que le nom existe en volume.
  fix: true, pts: spline(p.map(([x, y], i): V3 => [(x + y * 0.13) * s + ox, y * s + oy, z + Math.sin(i * 1.3) * 0.035 * s]), 9), r,
});

export function writeTeko(width: number, r = 0.03, oy = 0): Stroke[] {
  const w = build('T', 'eko'), s = width / w.width;
  return w.strokes.map((p) => toStroke(p, s, -width / 2, oy - s, 0, r));
}
/** La signature complète ; le dernier point est le bouton « Retour au début ». */
export function writeSignature(width: number, r = 0.022, stacked = false): { strokes: Stroke[]; dot: V3 } {
  const a = build('T', 'eko'), b = build('F', 'abrice'), gap = 0.55;
  if (stacked) {
    const s = width / b.width, ya = 1.7 * s, yb = -1.7 * s, dot: V3 = [width / 2 + 0.38 * s, yb + 0.1 * s, 0];
    return { strokes: [...a.strokes.map((p) => toStroke(p, s, -width / 2 + 0.2 * s, ya, 0, r)), ...b.strokes.map((p) => toStroke(p, s, -width / 2, yb, 0, r)), { pts: [dot, [dot[0] + 0.01, dot[1] + 0.005, 0.01]], r: r * 1.9 }], dot };
  }
  const total = a.width + gap + b.width, s = width / total, oy = -1.1 * s;
  const dot: V3 = [width / 2 + 0.4 * s, oy + 0.1 * s, 0];
  return { strokes: [...a.strokes.map((p) => toStroke(p, s, -width / 2, oy, 0, r)), ...b.strokes.map((p) => toStroke(p, s, -width / 2 + (a.width + gap) * s, oy, 0, r)), { pts: [dot, [dot[0] + 0.01, dot[1] + 0.005, 0.01]], r: r * 1.9 }], dot };
}
