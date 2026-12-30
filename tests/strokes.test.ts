import { describe, expect, it } from 'vitest';
import { CONTENT, DEFAULT_WORLDS } from '@/config/content';
import { pathNodes, pathShape, skillSlot, skillsShape } from '@/scene/shapes/worlds';
import { describeRocket } from '@/lib/rocket';
import { strokesOf } from '@/scene/shapes';
import { useEstimate } from '@/store/useEstimate';
import { SKINS } from '@/scene/shapes/projects';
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

describe.each([false, true])('mondes des projets (mobile : %s)', (mobile) => {
  const ctx = (look = 0) => ({ sketch: { strokes: [], w: 1, h: 1 } as never, version: 0, mobile, content: { ...CONTENT, projects: [...CONTENT.projects, { ...CONTENT.projects[0], slug: 'nouveau', world: DEFAULT_WORLDS[0] }] }, rocket: describeRocket(useEstimate.getState().sel), look: { mue: look, personne: look } });
  it.each([...CONTENT.projects.map((p) => p.slug), 'nouveau'])('%s : une seule ligne, qui commence par l’écran et reste cadrée', (slug) => {
    for (let look = 0; look < (slug === 'mue' ? SKINS.length : 3); look++) {
      const strokes = strokesOf(`world:${slug}`, ctx(look)), b = bake(strokes, mobile ? 512 : 1024, { flow: true });
      expect(strokes.length).toBeGreaterThan(2); expect(b.boneA[0]).toBe(1); expect([...b.pos, ...b.rad].every(Number.isFinite)).toBe(true);
      for (let i = 0; i < b.n; i++) { const [x, y, z] = [b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]]; expect(Math.max(Math.abs(x), Math.abs(z))).toBeLessThan(2.1); expect(Math.abs(y)).toBeLessThan(1.6); }
    }
  });
});

describe('la scène suit la base', () => {
  it('place chaque compétence à part, quel que soit leur nombre', () => {
    for (const mobile of [false, true]) for (const n of [1, 3, 6, 8]) {
      const at = Array.from({ length: n }, (_, i) => skillSlot(i, mobile, n).join());
      expect(new Set(at).size).toBe(n);
    }
    expect(skillsShape(Array.from({ length: 12 }, () => 'phone' as const)).every((s) => (s.bone ?? 0) <= 8)).toBe(true);
  });
  it('trace un parcours continu, avec une étape par diplôme', () => {
    for (const n of [0, 1, 2, 3, 5]) { expect(pathNodes(n)).toHaveLength(n); expect(pathShape(n)).toHaveLength(2 * n + 1); expect(pathShape(n).every((s) => s.pts.length > 1)).toBe(true); }
  });
});
