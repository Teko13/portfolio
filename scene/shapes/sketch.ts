import { arc, spline, type Stroke, type V2, type V3 } from '../lib/strokes';

/** Dessin normalisé : centré, plus grande dimension = 1, y vers le haut. */
export interface Sketch { strokes: V2[][]; w: number; h: number }

const flat = (p: V3[]): V2[] => p.map((v) => [v[0], v[1]]);
const curve = (p: V2[]): V2[] => flat(spline(p.map(([x, y]) => [x, y, 0]), 10));

/** L'ampoule maladroite, tracée quand personne ne dessine. */
const BULB: V2[] = curve([
  [-0.16, -0.3], [-0.17, -0.12], [-0.3, 0.04], [-0.37, 0.24], [-0.27, 0.46], [-0.02, 0.56], [0.25, 0.47], [0.37, 0.25], [0.3, 0.03], [0.15, -0.13], [0.15, -0.3],
  [0.02, -0.315], [-0.17, -0.29], [-0.1, -0.37], [0.16, -0.36], [0.13, -0.43], [-0.13, -0.42], [-0.06, -0.5], [0.05, -0.52], [0.09, -0.46],
]);
const FILAMENT: V2[] = curve([[-0.07, -0.28], [-0.08, -0.05], [-0.14, 0.12], [-0.06, 0.2], [-0.01, 0.07], [0.03, 0.2], [0.09, 0.08], [0.14, 0.19], [0.1, 0], [0.06, -0.28]]);
const HOUSE: V2[] = [...curve([[-0.36, -0.42], [-0.35, -0.1], [-0.37, 0.06]]), ...curve([[-0.48, -0.02], [-0.2, 0.26], [0.01, 0.46], [0.24, 0.24], [0.5, -0.01]]), ...curve([[0.36, 0.07], [0.35, -0.2], [0.37, -0.43], [0, -0.42], [-0.35, -0.43]])];
const HOUSE_DOOR: V2[] = curve([[-0.08, -0.42], [-0.09, -0.1], [0.02, -0.03], [0.11, -0.11], [0.1, -0.42]]);
const HOUSE_SMOKE: V2[] = curve([[0.26, 0.26], [0.25, 0.42], [0.33, 0.45], [0.36, 0.55], [0.27, 0.58], [0.31, 0.68], [0.42, 0.7]]);
const CAT: V2[] = curve([
  [-0.3, -0.12], [-0.36, 0.06], [-0.37, 0.24], [-0.4, 0.5], [-0.33, 0.47], [-0.18, 0.31], [0, 0.33], [0.17, 0.3], [0.33, 0.48], [0.39, 0.49], [0.36, 0.2], [0.32, -0.05], [0.2, -0.24], [0, -0.3], [-0.2, -0.23], [-0.3, -0.1],
]);
const CAT_FACE: V2[] = curve([[-0.18, 0.1], [-0.15, 0.13], [-0.13, 0.08], [-0.17, 0.07]]);
const CAT_EYE: V2[] = curve([[0.13, 0.1], [0.16, 0.13], [0.19, 0.08], [0.14, 0.07]]);
const CAT_MOUTH: V2[] = curve([[-0.12, -0.1], [-0.06, -0.14], [0, -0.05], [0.07, -0.14], [0.13, -0.09]]);
const CAT_W1: V2[] = curve([[-0.55, 0.04], [-0.38, 0], [-0.24, -0.02]]);
const CAT_W2: V2[] = curve([[0.24, -0.02], [0.38, 0], [0.55, 0.05]]);

export function normalize(strokes: V2[][]): Sketch {
  const all = strokes.flat();
  if (!all.length) return BULB_SKETCH;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of all) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, span = Math.max(x1 - x0, y1 - y0);
  // Un point ou un trait minuscule reste lisible partout : il devient un petit point rond.
  if (span < 0.012) return { strokes: [arc(0, 0, 0, 0.16, 0.16, 0.4, 0.4 + Math.PI * 2.15, 'xy', 30).map((p, i) => [p[0] * (1 - i * 0.008), p[1] * (1 - i * 0.008)] as V2)], w: 0.32, h: 0.32 };
  return { strokes: strokes.map((s) => s.map(([x, y]) => [(x - cx) / span, (y - cy) / span] as V2)), w: (x1 - x0) / span, h: (y1 - y0) / span };
}
const raw = (strokes: V2[][]): Sketch => { let s = { strokes, w: 1, h: 1 }; const a = strokes.flat(), xs = a.map((p) => p[0]), ys = a.map((p) => p[1]); const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), sp = Math.max(x1 - x0, y1 - y0); s = { strokes: strokes.map((q) => q.map(([x, y]) => [(x - (x0 + x1) / 2) / sp, (y - (y0 + y1) / 2) / sp] as V2)), w: (x1 - x0) / sp, h: (y1 - y0) / sp }; return s; };

export const BULB_SKETCH: Sketch = raw([FILAMENT, BULB]);
export const PRESETS: { name: string; sketch: Sketch }[] = [
  { name: 'une ampoule', sketch: BULB_SKETCH },
  { name: 'une maison', sketch: raw([HOUSE, HOUSE_DOOR, HOUSE_SMOKE]) },
  { name: 'un chat', sketch: raw([CAT, CAT_FACE, CAT_EYE, CAT_MOUTH, CAT_W1, CAT_W2]) },
];

/** Place le dessin du visiteur n'importe où dans une autre scène. */
export function placeSketch(k: Sketch, size: number, x = 0, y = 0, z = 0, r = 0.014, bone = 0): Stroke[] {
  // Un gribouillis très dense réclame un trait plus fin pour rester lisible en petit.
  let len = 0; for (const s of k.strokes) for (let i = 1; i < s.length; i++) len += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  const rr = Math.min(r, r * Math.sqrt(9 / Math.max(9, len)));
  const weight = Math.min(2.2, 1.7 * Math.sqrt(8 / Math.max(3, len)));
  return k.strokes.map((s) => ({ pts: s.map(([u, v]): V3 => [u * size + x, v * size + y, z]), r: rr, bone, weight }));
}
