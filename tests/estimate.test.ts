import { describe, expect, it } from 'vitest';
import { emptySelection, estimate, recap, sanitizeSelection, tweenValue, type Selection } from '@/lib/estimate';
import { PRICING, type ExtraId } from '@/config/pricing';

/** Copie littérale du calcul de l'ancien site : sert de témoin. */
function legacy(sel: Selection) {
  const f = <T extends { id: string }>(l: T[], id: string | null) => l.find((o) => o.id === id);
  const type = f(PRICING.type, sel.type);
  if (!type) return { min: 0, max: 0, wMin: 0, wMax: 0 };
  let min = type.min, max = type.max, days = type.days;
  const add = (o?: { min: number; max: number; days: number }) => { if (o && o.min != null) { min += o.min; max += o.max; days += o.days; } };
  add(f(PRICING.size, sel.size)); PRICING.feat.forEach((x) => sel.feats.includes(x.id) && add(x));
  const d = f(PRICING.design, sel.design) || { factor: 1 }; min *= d.factor; max *= d.factor; days *= d.factor;
  PRICING.extra.forEach((x) => sel.extras.includes(x.id) && add(x));
  const u = f(PRICING.delay, sel.delay)!; min *= u.factor; max *= u.factor; days *= u.time;
  const wMin = Math.max(1, Math.round(days / 5));
  return { min: Math.round(min / 50) * 50, max: Math.round(max / 50) * 50, wMin, wMax: wMin + Math.max(1, Math.round(wMin * 0.35)) };
}
const sel = (p: Partial<Selection>): Selection => ({ ...emptySelection(), ...p });

describe('estimate', () => {
  it('ne renvoie rien sans type de projet', () => expect(estimate(sel({ size: 'xl' }))).toMatchObject({ min: 0, max: 0 }));

  it.each([['vitrine', 500, 1500, 2, 3], ['ecommerce', 500, 3500, 4, 5], ['webapp', 3500, 6000, 6, 8], ['mobile', 4500, 8000, 8, 11], ['refonte', 700, 1400, 1, 2]] as const)(
    'base %s', (type, min, max, a, b) => expect(estimate(sel({ type }))).toMatchObject({ min, max, weeksMin: a, weeksMax: b }));

  it('additionne puis applique design, options, urgence dans cet ordre', () => {
    // (500+400+100) × 1,25 = 1250 ; + 250 = 1500 ; × 1,2 = 1800
    expect(estimate(sel({ type: 'vitrine', size: 'm', feats: ['contact'], design: 'custom', extras: ['seo'], delay: 'urgent' }))).toMatchObject({ min: 1800, max: 4300 });
  });

  it('donne exactement le résultat de l’ancien site sur toutes les combinaisons de base', () => {
    const extras: ExtraId[][] = [[], ['seo'], ['textes'], ['seo', 'textes', 'maint']];
    let n = 0;
    for (const type of PRICING.type) for (const size of [null, ...PRICING.size.map((s) => s.id)]) for (const design of [null, ...PRICING.design.map((s) => s.id)])
      for (const delay of ['normal', 'urgent'] as const) for (const ex of extras) for (let m = 0; m < 1024; m += 93) {
        const s = sel({ type: type.id, size, design, delay, extras: ex, feats: PRICING.feat.filter((_, i) => m & (1 << i)).map((f) => f.id) });
        const a = estimate(s), b = legacy(s);
        expect([a.min, a.max, a.weeksMin, a.weeksMax]).toEqual([b.min, b.max, b.wMin, b.wMax]); n++;
      }
    expect(n).toBeGreaterThan(5000);
  });

  it('ne mélange jamais la maintenance au total', () => {
    const a = estimate(sel({ type: 'webapp' })), b = estimate(sel({ type: 'webapp', extras: ['maint'] }));
    expect([b.min, b.max]).toEqual([a.min, a.max]);
    expect(b.monthly).toEqual({ min: 40, max: 80 });
    expect(recap(sel({ type: 'webapp', extras: ['maint'] })).at(-1)?.price).toContain('/ mois');
  });
});

describe('tweenValue', () => {
  it('reste toujours entre l’ancienne et la nouvelle valeur, même avec une horloge capricieuse', () => {
    for (const [from, to] of [[0, 1500], [21000, 500], [800, 800]])
      for (const t of [-5000, -16.7, -0.001, 0, 1, 300, 649, 650, 90000, NaN, Infinity]) {
        const v = tweenValue(from, to, t, 650);
        expect(v).toBeGreaterThanOrEqual(Math.min(from, to)); expect(v).toBeLessThanOrEqual(Math.max(from, to));
      }
    expect(tweenValue(0, 1500, 650, 650)).toBe(1500);
    expect(tweenValue(0, 1500, -16, 650)).toBe(0);
  });
});

describe('sanitizeSelection', () => {
  it('écarte l’inconnu', () => expect(sanitizeSelection({ type: 'pirate', size: 'm', feats: ['pay', 'x'], extras: 3, delay: 'hier' })).toEqual(sel({ size: 'm', feats: ['pay'] })));
});
