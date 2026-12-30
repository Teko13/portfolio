import { describe, expect, it } from 'vitest';
import { bake, box, rect, spline, type Stroke, type V3 } from '@/scene/lib/strokes';

const gaps = (p: Float32Array) => { let m = 0; for (let i = 3; i < p.length; i += 3) m = Math.max(m, Math.hypot(p[i] - p[i - 3], p[i + 1] - p[i - 2], p[i + 2] - p[i - 1])); return m; };
const cases: Record<string, Stroke[]> = {
  'aucun trait': [],
  'un simple point': [{ pts: [[1, 2, 0]] }],
  'un trait minuscule': [{ pts: [[0, 0, 0], [0.0005, 0, 0]] }],
  'plusieurs traits': [{ pts: rect(0, 0, 2, 1) }, { pts: rect(3, 0, 1, 1) }, { pts: [[5, 5, 0]] }],
  'une boîte': [{ pts: box(0, 0, 0, 1, 2, 1) }],
  'un gribouillis énorme': [{ pts: Array.from({ length: 20000 }, (_, i): V3 => [Math.sin(i * 0.13) * 2, Math.cos(i * 0.17) * 2, 0]) }],
  'points confondus': [{ pts: [[1, 1, 0], [1, 1, 0], [1, 1, 0], [2, 1, 0], [2, 1, 0]] }],
};
describe.each([512, 1024])('bake à %i points', (n) => {
  it.each(Object.entries(cases))('%s : %#', (_, strokes) => {
    const b = bake(strokes, n);
    expect(b.pos.length).toBe(n * 3);
    expect([...b.pos, ...b.rad, ...b.boneW].every(Number.isFinite)).toBe(true);
    expect(Math.min(...b.rad)).toBeGreaterThan(0);
  });
  it('ne coupe jamais la ligne', () => expect(gaps(bake(cases['plusieurs traits'], n).pos)).toBeLessThan(0.12));
});
it('garde les coins nets', () => {
  const p = bake([{ pts: rect(0, 0, 2, 2) }], 512).pos; let best = 9;
  for (let i = 0; i < p.length; i += 3) best = Math.min(best, Math.hypot(p[i] - 1, p[i + 1] - 1));
  expect(best).toBeLessThan(1e-5);
});
it('spline passe par ses points', () => expect(spline([[0, 0, 0], [1, 1, 0], [2, 0, 0]], 8)[8]).toEqual([1, 1, 0]));
