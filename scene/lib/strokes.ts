/** Boîte à outils de tracé : tout le site est une suite de traits reliés en une seule ligne. */
export type V3 = [number, number, number];
export type V2 = [number, number];

export interface Stroke {
  pts: V3[];
  /** Rayon du trait (unités monde). */
  r?: number;
  /** Pièce mobile qui porte ce trait (0 = immobile). Voir scene/Director. */
  bone?: number;
  /** Même tracé dans un autre état (chaise réparée, plante redressée…). */
  alt?: V3[];
  /** Densité de points relative : > 1 pour un détail fin. */
  weight?: number;
  /** Garde le sens et le départ du tracé tels qu'ils sont écrits. */
  fix?: boolean;
}
export interface Baked {
  n: number;
  pos: Float32Array; // n × 3
  alt: Float32Array | null;
  rad: Float32Array; // n
  boneA: Uint8Array; boneB: Uint8Array; boneW: Float32Array;
  hasBones: boolean;
}

export const LINK_R = 0.0019;
export const TAU = Math.PI * 2;
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => { const t = clamp(k); return t * t * (3 - 2 * t); };
export const smoother = (k: number) => { const t = clamp(k); return t * t * t * (t * (t * 6 - 15) + 10); };
export const ramp = (v: number, a: number, b: number) => (a === b ? (v >= b ? 1 : 0) : clamp((v - a) / (b - a)));
/** Rebond d'emboîtement, borné à 1 à l'arrivée. */
export const backOut = (k: number, s = 1.4) => { const t = clamp(k) - 1; return 1 + t * t * ((s + 1) * t + s); };
export const damp = (a: number, b: number, lambda: number, dt: number) => b + (a - b) * Math.exp(-lambda * dt);
export const rand = (seed: number) => { let s = seed * 9301 + 49297; return () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; };

/* ---------- primitives ---------- */
export const seg = (...pts: V3[]): V3[] => pts;
export function rect(cx: number, cy: number, w: number, h: number, z = 0, r = 0, n = 5): V3[] {
  const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2;
  if (r <= 0) return [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [x0, y0, z]];
  const out: V3[] = [];
  const corner = (x: number, y: number, a: number) => { for (let i = 0; i <= n; i++) { const t = a + (i / n) * (Math.PI / 2); out.push([x + Math.cos(t) * r, y + Math.sin(t) * r, z]); } };
  corner(x0 + r, y0 + r, Math.PI); corner(x1 - r, y0 + r, -Math.PI / 2); corner(x1 - r, y1 - r, 0); corner(x0 + r, y1 - r, Math.PI / 2);
  out.push([...out[0]] as V3);
  return out;
}
export function arc(cx: number, cy: number, cz: number, rx: number, ry: number, a0 = 0, a1 = TAU, plane: 'xy' | 'xz' | 'yz' = 'xy', n = 40): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n, a = Math.cos(t) * rx, b = Math.sin(t) * ry;
    out.push(plane === 'xy' ? [cx + a, cy + b, cz] : plane === 'xz' ? [cx + a, cy, cz + b] : [cx, cy + a, cz + b]);
  }
  return out;
}
/** Les douze arêtes d'une boîte en un seul geste (trois arêtes sont repassées). */
export function box(cx: number, cy: number, cz: number, w: number, h: number, d: number): V3[] {
  const X = w / 2, Y = h / 2, Z = d / 2;
  const v: V3[] = [[-X, -Y, Z], [X, -Y, Z], [X, Y, Z], [-X, Y, Z], [-X, -Y, -Z], [X, -Y, -Z], [X, Y, -Z], [-X, Y, -Z]].map(([x, y, z]) => [x + cx, y + cy, z + cz]);
  return [0, 1, 2, 3, 0, 4, 5, 1, 5, 6, 2, 6, 7, 3, 7, 4].map((i) => v[i]);
}
/** Catmull-Rom centripète : une main souple qui passe par des points. */
export function spline(p: V3[], per = 12, closed = false): V3[] {
  if (p.length < 3) return p.slice();
  const out: V3[] = [], m = p.length, at = (i: number) => (closed ? p[(i + m) % m] : p[Math.max(0, Math.min(m - 1, i))]);
  const count = closed ? m : m - 1;
  for (let i = 0; i < count; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < per; j++) {
      const t = j / per, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)) as V3);
    }
  }
  out.push([...at(count)] as V3);
  return out;
}
export const move = (pts: V3[], x: number, y: number, z = 0, s = 1): V3[] => pts.map((p) => [p[0] * s + x, p[1] * s + y, p[2] * s + z]);
export function spin(pts: V3[], axis: 0 | 1 | 2, a: number, o: V3 = [0, 0, 0]): V3[] {
  const c = Math.cos(a), s = Math.sin(a), [i, j] = axis === 0 ? [1, 2] : axis === 1 ? [2, 0] : [0, 1];
  return pts.map((p) => { const q = [...p] as V3, u = p[i] - o[i], v = p[j] - o[j]; q[i] = o[i] + u * c - v * s; q[j] = o[j] + u * s + v * c; return q; });
}

const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const span = (p: V3[]) => { let l = 0; for (let i = 1; i < p.length; i++) l += dist(p[i], p[i - 1]); return l; };
/** Irrégularité douce de l'épaisseur, fonction de la longueur parcourue : la main respire. */
export const hand = (len: number) => 1 + 0.13 * Math.sin(len * 2.1) + 0.08 * Math.sin(len * 5.3 + 1.7);

/**
 * La main cherche le chemin le plus court : une boucle démarre là où le trait précédent
 * finit, un trait ouvert se prend par le bout le plus proche.
 */
export function flow(list: Stroke[]): Stroke[] {
  const out: Stroke[] = [];
  list.forEach((s) => {
    const prev = out[out.length - 1]; if (!prev || s.fix || s.pts.length < 2 || (prev.bone ?? 0) !== (s.bone ?? 0)) { out.push(s); return; }
    const end = prev.pts[prev.pts.length - 1], m = s.pts.length - 1, closed = dist(s.pts[0], s.pts[m]) < 1e-3 && m > 2, alt = s.alt?.length === s.pts.length ? s.alt : undefined;
    if (closed) { let b = 0; for (let i = 1; i < m; i++) if (dist(s.pts[i], end) < dist(s.pts[b], end) - 1e-6) b = i; const turn = (p: V3[]) => [...p.slice(b, m), ...p.slice(0, b), p[b]]; out.push(b ? { ...s, pts: turn(s.pts), alt: alt && turn(alt) } : s); }
    else if (dist(s.pts[m], end) < dist(s.pts[0], end) - 1e-6) out.push({ ...s, pts: [...s.pts].reverse(), alt: alt && [...alt].reverse() });
    else out.push(s);
  });
  return out;
}

/**
 * Répartit exactement `n` points le long des traits, selon leur longueur réelle.
 * Entre deux traits, une liaison très fine garantit que la ligne n'est jamais coupée.
 */
export function bake(input: Stroke[], n: number, opts: { taper?: boolean; linkArch?: number; flow?: boolean } = {}): Baked {
  const kept = input.filter((s) => s.pts.length > 0), strokes = opts.flow ? flow(kept) : kept;
  const P: V3[] = [], A: V3[] = [], R: number[] = [], L: number[] = [0], K: boolean[] = [], B0: number[] = [], B1: number[] = [], W: number[] = [], len: number[] = [0];
  let hasAlt = false, hasBones = false;
  const push = (p: V3, a: V3, r: number, w: number, b0: number, b1: number, bw: number, keep: boolean, grow: number) => {
    if (P.length) { const d = dist(p, P[P.length - 1]); if (d < 1e-6) return; L.push(L[L.length - 1] + d * w); len.push(len[len.length - 1] + d * grow); }
    P.push(p); A.push(a); R.push(r); B0.push(b0); B1.push(b1); W.push(bw); K.push(keep);
  };
  strokes.forEach((s, si) => {
    const alt = s.alt && s.alt.length === s.pts.length ? s.alt : s.pts, r = s.r ?? 0.018, w = s.weight ?? (span(s.pts) < 0.4 ? 1.9 : 1), b = s.bone ?? 0;
    if (s.alt) hasAlt = true; if (b) hasBones = true;
    if (si > 0) {
      const p0 = P[P.length - 1], a0 = A[A.length - 1], b0 = B0[B0.length - 1], q = s.pts[0], qa = alt[0], gap = dist(p0, q), arch = -Math.min(0.09, gap * (opts.linkArch ?? 0.2)), lw = clamp(0.1 / Math.max(gap, 1e-4), 0.62, 1.6);
      // La liaison s'amincit tout de suite : pas d'épine au bout d'un trait.
      const nib = Math.min(0.1, 0.012 / Math.max(gap, 1e-4));
      for (let i = 1; i < 9; i++) {
        const t = i === 1 ? nib : i === 8 ? 1 - nib : (i - 1) / 7, z = Math.sin(t * Math.PI) * arch;
        push([lerp(p0[0], q[0], t), lerp(p0[1], q[1], t), lerp(p0[2], q[2], t) + z], [lerp(a0[0], qa[0], t), lerp(a0[1], qa[1], t), lerp(a0[2], qa[2], t) + z], LINK_R, lw, b0, b, t, false, 0);
      }
    }
    s.pts.forEach((p, i) => {
      let keep = i === 0 || i === s.pts.length - 1;
      if (!keep) {
        const u = s.pts[i - 1], v = s.pts[i + 1], d1 = dist(p, u), d2 = dist(p, v);
        const dot = ((p[0] - u[0]) * (v[0] - p[0]) + (p[1] - u[1]) * (v[1] - p[1]) + (p[2] - u[2]) * (v[2] - p[2])) / (d1 * d2 || 1);
        keep = dot < 0.82;
      }
      push(p, alt[i], r, i === 0 ? 0.3 : w, b, b, 0, keep, i === 0 ? 0 : 1);
    });
  });
  // Cas limite : un simple point devient une minuscule boucle, pour garder une vraie ligne.
  if (L[L.length - 1] < 1e-3) {
    const c: V3 = P[0] ?? [0, 0, 0], r = R[0] ?? 0.018;
    return bake([{ pts: arc(c[0], c[1], c[2], 0.02, 0.02, 0, TAU * 0.95, 'xy', 16), r }], n, opts);
  }
  const out: Baked = { n, pos: new Float32Array(n * 3), alt: hasAlt ? new Float32Array(n * 3) : null, rad: new Float32Array(n), boneA: new Uint8Array(n), boneB: new Uint8Array(n), boneW: new Float32Array(n), hasBones };
  const total = L[L.length - 1], u = new Float64Array(n);
  for (let i = 0; i < n; i++) u[i] = (i / (n - 1)) * total;
  // Les angles francs attirent l'échantillon le plus proche : les coins restent nets.
  const step = total / (n - 1);
  for (let k = 0, last = -1; k < P.length; k++) if (K[k]) { const i = Math.round(L[k] / step); if (i > last && i > 0 && i < n - 1) { u[i] = L[k]; last = i; } }
  let j = 0;
  for (let i = 0; i < n; i++) {
    while (j < L.length - 2 && L[j + 1] < u[i]) j++;
    const f = clamp((u[i] - L[j]) / (L[j + 1] - L[j] || 1));
    for (let c = 0; c < 3; c++) { out.pos[i * 3 + c] = lerp(P[j][c], P[j + 1][c], f); if (out.alt) out.alt[i * 3 + c] = lerp(A[j][c], A[j + 1][c], f); }
    out.rad[i] = lerp(R[j], R[j + 1], f) * hand(lerp(len[j], len[j + 1], f));
    const link = R[j + 1] === LINK_R ? j + 1 : j;
    out.boneA[i] = B0[link]; out.boneB[i] = B1[link]; out.boneW[i] = R[j] === LINK_R || R[j + 1] === LINK_R ? clamp(lerp(R[j] === LINK_R ? W[j] : 0, R[j + 1] === LINK_R ? W[j + 1] : 1, f)) : 0;
  }
  // Le passage trait / liaison s'affine en douceur.
  const src = out.rad.slice();
  for (let i = 0; i < n; i++) { let s = 0, w = 0; for (let k = -1; k <= 1; k++) { const q = i + k; if (q >= 0 && q < n) { const g = 3 - 2 * Math.abs(k); s += src[q] * g; w += g; } } out.rad[i] = s / w; }
  if (opts.taper !== false) for (let i = 0; i < 6; i++) { const f = Math.sqrt((i + 0.4) / 6); out.rad[i] *= f; out.rad[n - 1 - i] *= Math.max(f, 0.55); }
  return out;
}

/* ---------- nettoyage du geste du visiteur ---------- */
export function simplify(p: V2[], eps: number): V2[] {
  if (p.length < 3) return p.slice();
  const keep = new Uint8Array(p.length); keep[0] = keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!; let best = 0, at = -1;
    const dx = p[b][0] - p[a][0], dy = p[b][1] - p[a][1], l = Math.hypot(dx, dy);
    for (let i = a + 1; i < b; i++) { const d = l < 1e-9 ? Math.hypot(p[i][0] - p[a][0], p[i][1] - p[a][1]) : Math.abs((p[i][0] - p[a][0]) * dy - (p[i][1] - p[a][1]) * dx) / l; if (d > best) { best = d; at = i; } }
    if (best > eps && at > 0) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return p.filter((_, i) => keep[i]);
}
/** Lissage flatteur : on garde l'intention, on retire le tremblement. */
export function relax(p: V2[], passes = 2): V2[] {
  let q = p;
  for (let k = 0; k < passes; k++) q = q.map((v, i) => (i === 0 || i === q.length - 1 ? v : [(q[i - 1][0] + v[0] * 2 + q[i + 1][0]) / 4, (q[i - 1][1] + v[1] * 2 + q[i + 1][1]) / 4]));
  return q;
}
