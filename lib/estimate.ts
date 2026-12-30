import { PRICING, type DelayId, type DesignId, type ExtraId, type FeatId, type SizeId, type TypeId } from '@/config/pricing';

export interface Selection {
  type: TypeId | null;
  size: SizeId | null;
  feats: FeatId[];
  design: DesignId | null;
  extras: ExtraId[];
  delay: DelayId;
}
export interface Estimate { min: number; max: number; weeksMin: number; weeksMax: number; monthly: { min: number; max: number } | null }

export const emptySelection = (): Selection => ({ type: null, size: null, feats: [], design: null, extras: [], delay: 'normal' });

const by = <T extends { id: string }>(list: readonly T[], id: string | null): T | undefined => list.find((o) => o.id === id);

/**
 * Calcul pur, porté de l'ancien site (fonction calc). L'ordre compte :
 *   (base + taille + fonctions) × design, puis + options ponctuelles, puis × urgence.
 * Le design ne majore donc pas le référencement ni la rédaction des textes.
 * La maintenance est renvoyée à part et n'est jamais additionnée.
 */
export function estimate(sel: Selection): Estimate {
  const type = by(PRICING.type, sel.type);
  const monthly = sel.extras.includes('maint') ? { min: PRICING.maintenance.monthlyMin, max: PRICING.maintenance.monthlyMax } : null;
  if (!type) return { min: 0, max: 0, weeksMin: 0, weeksMax: 0, monthly };

  let { min, max, days } = type;
  const add = (o?: { min: number; max: number; days: number }) => { if (o) { min += o.min; max += o.max; days += o.days; } };

  add(by(PRICING.size, sel.size));
  PRICING.feat.forEach((f) => sel.feats.includes(f.id) && add(f));
  const design = by(PRICING.design, sel.design)?.factor ?? 1;
  min *= design; max *= design; days *= design;
  PRICING.extra.forEach((o) => sel.extras.includes(o.id) && add(o));
  const delay = by(PRICING.delay, sel.delay) ?? PRICING.delay[0];
  min *= delay.factor; max *= delay.factor; days *= delay.time;

  const r = PRICING.rounding;
  const weeksMin = Math.max(1, Math.round(days / PRICING.daysPerWeek));
  return {
    min: Math.round(min / r) * r,
    max: Math.round(max / r) * r,
    weeksMin,
    weeksMax: weeksMin + Math.max(1, Math.round(weeksMin * PRICING.weekSpread)),
    monthly,
  };
}

/**
 * Valeur affichée pendant l'animation des chiffres.
 * L'ancien site laissait la progression devenir négative : l'horodatage donné par
 * requestAnimationFrame peut précéder performance.now() d'une image entière, et la
 * courbe cubique amplifiait l'écart. Ici tout est borné, deux fois.
 */
export function tweenValue(from: number, to: number, elapsed: number, duration: number): number {
  const raw = duration > 0 ? elapsed / duration : 1;
  const p = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw)) : 1;
  const v = from + (to - from) * (1 - (1 - p) ** 3);
  return Math.min(Math.max(from, to), Math.max(Math.min(from, to), v));
}

export const euros = (n: number) => Math.round(n).toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0');

export interface RecapLine { group: 'type' | 'size' | 'feat' | 'design' | 'extra' | 'maint' | 'delay'; id: string; step: number; label: string; price: string }

const range = (o: { min: number; max: number }) => (o.max ? `+ ${euros(o.min)} à ${euros(o.max)} €` : 'inclus');
export const percent = (f: number) => (f > 1 ? `+ ${Math.round((f - 1) * 100)} %` : 'inclus');
export const priceLabel = range;

export function recap(sel: Selection): RecapLine[] {
  const out: RecapLine[] = [];
  const type = by(PRICING.type, sel.type);
  if (type) out.push({ group: 'type', id: type.id, step: 0, label: type.label, price: `${euros(type.min)} à ${euros(type.max)} €` });
  const size = by(PRICING.size, sel.size);
  if (size) out.push({ group: 'size', id: size.id, step: 1, label: `${size.label}, ${size.desc}`, price: range(size) });
  PRICING.feat.forEach((f) => sel.feats.includes(f.id) && out.push({ group: 'feat', id: f.id, step: 2, label: f.label, price: range(f) }));
  const design = by(PRICING.design, sel.design);
  if (design) out.push({ group: 'design', id: design.id, step: 3, label: `Design : ${design.label.toLowerCase()}`, price: percent(design.factor) });
  PRICING.extra.forEach((o) => sel.extras.includes(o.id) && out.push({ group: 'extra', id: o.id, step: 4, label: o.label, price: range(o) }));
  if (sel.delay === 'urgent') out.push({ group: 'delay', id: 'urgent', step: 4, label: 'Urgent', price: percent(1.2) });
  if (sel.extras.includes('maint')) out.push({ group: 'maint', id: 'maint', step: 4, label: 'Maintenance', price: `${PRICING.maintenance.monthlyMin} à ${PRICING.maintenance.monthlyMax} € / mois` });
  return out;
}

export const hasAnyChoice = (s: Selection) => !!(s.type || s.size || s.design || s.feats.length || s.extras.length || s.delay === 'urgent');

export const priceText = (e: Pick<Estimate, 'min' | 'max'>) => `${euros(e.min)} à ${euros(e.max)} €`;
export const weeksText = (e: Estimate) => `${e.weeksMin} à ${e.weeksMax} semaines`;

const ids = <T extends { id: string }>(l: readonly T[]) => l.map((o) => o.id) as string[];
/** Relit une sélection venue du réseau ou du stockage local : tout ce qui est inconnu est ignoré. */
export function sanitizeSelection(raw: unknown): Selection {
  const s = emptySelection();
  if (!raw || typeof raw !== 'object') return s;
  const r = raw as Record<string, unknown>;
  const one = (v: unknown, l: string[]) => (typeof v === 'string' && l.includes(v) ? v : null);
  const many = (v: unknown, l: string[]) => (Array.isArray(v) ? l.filter((id) => v.includes(id)) : []);
  s.type = one(r.type, ids(PRICING.type)) as TypeId | null;
  s.size = one(r.size, ids(PRICING.size)) as SizeId | null;
  s.design = one(r.design, ids(PRICING.design)) as DesignId | null;
  s.delay = (one(r.delay, ids(PRICING.delay)) as DelayId | null) ?? 'normal';
  s.feats = many(r.feats, ids(PRICING.feat)) as FeatId[];
  s.extras = many(r.extras, [...ids(PRICING.extra), 'maint']) as ExtraId[];
  return s;
}
