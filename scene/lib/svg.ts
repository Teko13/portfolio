import type { Stroke, V3 } from './strokes';

/** Projette un tracé 3D en illustration au trait. Sert de secours sans WebGL. */
export function toSvg(strokes: Stroke[], opts: { yaw?: number; pitch?: number; alt?: boolean; place?: (bone: number, p: V3) => V3 } = {}) {
  const cy = Math.cos(opts.yaw ?? 0), sy = Math.sin(opts.yaw ?? 0), cx = Math.cos(opts.pitch ?? 0), sx = Math.sin(opts.pitch ?? 0);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const paths = strokes.filter((s) => s.pts.length).map((s) => {
    const src = opts.alt && s.alt ? s.alt : s.pts;
    const p = src.map((q) => {
      const [a, b, c] = opts.place ? opts.place(s.bone ?? 0, q) : q;
      const x = a * cy + c * sy, z = -a * sy + c * cy, y = b * cx - z * sx;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, -y); y1 = Math.max(y1, -y);
      return `${(x * 100).toFixed(1)} ${(-y * 100).toFixed(1)}`;
    });
    return { d: `M${p.join('L')}`, w: (s.r ?? 0.018) * 200 };
  });
  const m = 8;
  return { paths, viewBox: `${(x0 * 100 - m).toFixed(0)} ${(y0 * 100 - m).toFixed(0)} ${((x1 - x0) * 100 + 2 * m).toFixed(0)} ${((y1 - y0) * 100 + 2 * m).toFixed(0)}` };
}
