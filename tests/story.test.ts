import { describe, expect, it } from 'vitest';
import { buildStations, evaluate, type Marks } from '@/scene/lib/story';
import { CONTENT } from '@/config/content';

const V = 900, marks = (): Marks => {
  let y = 0; const b = (h: number) => { const r = { top: y, h: h * V }; y += h * V; return r; };
  const hero = b(1), deploy = b(2), services = b(4); b(0.6);
  return { vh: V, hero, deploy, services, work: CONTENT.projects.map(() => b(1.5)), about: b(3), skills: b(2.6), budget: b(2), contact: b(1.3), orbit: b(1.7) };
};
describe.each([false, true])('récit (mobile : %s)', (mobile) => {
  const S = buildStations(marks(), { services: CONTENT.services, projects: CONTENT.projects, mobile });
  it('enchaîne les étapes dans l’ordre, sans chevauchement', () => S.forEach((s, i) => { expect(s.b).toBeGreaterThan(s.a); if (i) expect(s.a).toBeGreaterThan(S[i - 1].b); }));
  it('est continu : la caméra ne saute jamais, hors plongée masquée par la sphère', () => {
    for (let u = 0; u < S.at(-1)!.b; u += 3) { const a = evaluate(S, u, V), b = evaluate(S, u + 3, V); if (a.from.gate) continue; expect(Math.hypot(...a.cam.p.map((v, i) => v - b.cam.p[i]))).toBeLessThan(0.35); }
  });
  it('est réversible : même position, même état', () => { const a = evaluate(S, 4321, V); evaluate(S, 99, V); expect(evaluate(S, 4321, V)).toEqual(a); });
  it('donne une matière pleine au cœur de chaque étape', () => S.filter((s) => !s.gate).forEach((s) => expect(evaluate(S, s.a + (s.b - s.a) * 0.72, V).levels[s.shape].m).toBeCloseTo(1, 5)));
});
