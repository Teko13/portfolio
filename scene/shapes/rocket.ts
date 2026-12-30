import { arc, clamp, rect, seg, spin, spline, TAU, type Stroke, type V3 } from '../lib/strokes';
import { bodyRadius, noseProfile, type RocketSpec } from '@/lib/rocket';
import { placeSketch, type Sketch } from './sketch';
import { FLOOR } from './services';
import { SAT } from './worlds';

/** La plaque gravée se glisse entre deux ailerons, toujours lisible de face. */
export const PLATE_A = 0.64;
export const PAD_Y = FLOOR + 0.2;
/** Repère fusée (y = 0 sous la tuyère) vers repère scène. */
export const rocketY = (s: RocketSpec, y: number) => PAD_Y + y * s.scale;

/** Le dessin du visiteur, enroulé sur le flanc. */
export function flankSketch(s: RocketSpec, k: Sketch, grow = 1.012, r = 0.012): Stroke[] {
  const arcMax = s.r * 1.75, size = Math.min(arcMax / Math.max(k.w, 0.01), (s.flankH - 0.16) / Math.max(k.h, 0.01), 1.05), cy = s.flankY + s.flankH / 2;
  return placeSketch(k, size, 0, cy, 0, r / s.scale ** 0.4).map((st) => ({ ...st, pts: st.pts.map(([x, y]): V3 => { const a = x / s.r, R = bodyRadius(s, y) * grow; return [Math.sin(a) * R, y, Math.cos(a) * R]; }) }));
}
export function boosterAt(s: RocketSpec) { return { x: s.r + 0.17, r: 0.16, y0: 0.05, y1: Math.min(1.15, s.stagesTop + 0.25) }; }

export function rocketShape(s: RocketSpec, k: Sketch): Stroke[] {
  const out: Stroke[] = [], R = (y: number) => bodyRadius(s, y), e = s.parts[0].h, nose = s.parts[s.parts.length - 1];
  const ring = (y: number, r: number, rr = 0.011): Stroke => ({ pts: arc(0, y, 0, r, r, 0, TAU, 'xz', 40), r: rr });
  out.push({ pts: arc(0, 0.02, 0, R(0) * 0.8, R(0) * 0.8, 0, TAU, 'xz', 30), r: 0.012 });
  if (s.boosters) { const b = boosterAt(s); for (const d of [-1, 1]) out.push({ pts: seg([d * b.x - b.r, b.y0, 0], [d * b.x - b.r, b.y1, 0], [d * b.x, b.y1 + 0.34, 0], [d * b.x + b.r, b.y1, 0], [d * b.x + b.r, b.y0, 0], [d * b.x - b.r, b.y0, 0]), r: 0.012 }); }
  const f = s.fins;
  for (const d of [-1, 1]) out.push({ pts: f.round ? spline([[d * R(e), e + f.h, 0], [d * (R(e) + f.span * 0.75), e + f.h * 0.35, 0], [d * (R(e) + f.span), 0.02, 0], [d * (R(e) + f.span * 0.55), 0.12, 0], [d * R(e), e, 0]], 6) : seg([d * R(e), e + f.h, 0], [d * (R(e) + f.span), e * 0.5, 0], [d * (R(e) + f.span), 0, 0], [d * R(e), e, 0]), r: 0.013 });
  const left: V3[] = [], right: V3[] = [];
  for (let i = 0; i <= 16; i++) { const y = e + ((nose.y - e) * i) / 16; left.push([-R(y), y, 0]); }
  for (let i = 0; i <= 26; i++) { const q = i / 26, r = noseProfile(s.type, q) * s.r; left.push([-r, nose.y + q * nose.h, 0]); }
  for (let i = left.length - 1; i >= 0; i--) right.push([-left[i][0], left[i][1], 0]);
  out.push({ pts: left, r: 0.015 }, { pts: right, r: 0.015 });
  s.parts.forEach((p) => { if (p.kind !== 'engine') out.push(ring(p.y, R(p.y) * 1.004, p.kind === 'module' ? 0.007 : 0.011)); });
  if (s.plate) out.push({ pts: spin(rect(0, s.parts[1].y + 0.26, 0.3, 0.2, R(0.5) + 0.02, 0.02), 1, PLATE_A), r: 0.009 });
  out.push(...flankSketch(s, k));
  if (s.antenna) out.push({ pts: seg([0, s.height - 0.02, 0], [0, s.height + 0.32, 0]), r: 0.012 });
  return out.map((st) => ({ ...st, bone: 1 }));
}

/** La traînée : du pas de tir jusqu'à la tuyère, à l'altitude `h`. */
export function trailInto(pos: Float32Array, rad: Float32Array, n: number, h: number, t: number, bottom: number) {
  for (let i = 0; i < n; i++) {
    const k = i / (n - 1), y = bottom + h * k, d = clamp((h * (1 - k)) / 6), w = Math.sin(y * 0.9 - t * 1.4) * 0.16 * d * clamp(h / 5);
    pos[i * 3] = w; pos[i * 3 + 1] = y; pos[i * 3 + 2] = Math.cos(y * 0.7 + t) * 0.12 * d;
    rad[i] = 0.02 + 0.05 * clamp(h / 8) * Math.sin(Math.PI * clamp(k * 1.05)) ;
  }
}
/** Le dessin déplié comme un satellite : lui au centre, deux panneaux solaires autour. */
export function satelliteShape(k: Sketch): Stroke[] {
  const { size, panel } = SAT, half = (k.w * size) / 2, x0 = Math.max(0.3, half + 0.12);
  const wing = (d: number): Stroke[] => {
    const cx = d * (x0 + panel.w / 2 + 0.1);
    return [{ pts: seg([d * half * 0.8, 0, 0], [d * (x0 + 0.1), 0, 0]), r: 0.014 }, { pts: rect(cx, 0, panel.w, panel.h, 0), r: 0.012 }, { pts: seg([cx - panel.w / 6, -panel.h / 2, 0], [cx - panel.w / 6, panel.h / 2, 0]), r: 0.008 }, { pts: seg([cx + panel.w / 6, panel.h / 2, 0], [cx + panel.w / 6, -panel.h / 2, 0]), r: 0.008 }];
  };
  return [...wing(-1), ...placeSketch(k, size, 0, 0, 0, 0.026), ...wing(1)];
}
