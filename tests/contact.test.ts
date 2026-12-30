import { describe, expect, it } from 'vitest';
import { cleanDrawing, drawingSvg, validate } from '@/lib/contact';

const ok = { name: 'Ada', email: 'ada@exemple.fr', message: 'Bonjour' };
describe('validate', () => {
  it('accepte un message simple', () => expect(validate(ok)).toMatchObject({ ok: true, data: { estimate: null, drawing: null } }));
  it.each([[{ ...ok, name: ' ' }, 'name'], [{ ...ok, email: 'ada@' }, 'email'], [{ ...ok, email: 'a b@c.fr' }, 'email'], [{ ...ok, message: '' }, 'message'], [{ ...ok, message: 'x'.repeat(5001) }, 'message']])('refuse %#', (v, f) => { const r = validate(v); expect(r.ok).toBe(false); if (!r.ok) expect(r.errors).toHaveProperty(f); });
  it('accepte une estimation sans message, et recalcule le prix lui-même', () => { const r = validate({ ...ok, message: '', selection: { type: 'vitrine', extras: ['maint'], price: '1 €' } }); expect(r).toMatchObject({ ok: true, data: { estimate: { result: { min: 500, max: 1500 } } } }); });
});
describe('dessin joint', () => {
  it('écarte les données douteuses', () => { expect(cleanDrawing([[[0, 0], ['x', 1], [NaN, 2], [0.5, 0.5]], 'non'])).toEqual([[[0, 0], [0.5, 0.5]]]); expect(cleanDrawing('<svg>')).toBeNull(); });
  it('produit un SVG sans contenu injecté', () => expect(drawingSvg([[[0, 0], [1, 1]]])).toMatch(/^<svg[^>]+>.*<\/svg>$/s));
});
