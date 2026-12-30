import type { Selection } from './estimate';
import type { DesignId, FeatId, TypeId } from '@/config/pricing';

/**
 * La fusée est entièrement décrite par les choix de l'estimateur, et rien d'autre :
 * même sélection, même fusée.
 */
export interface RocketPart { id: string; kind: 'engine' | 'stage' | 'module' | 'flank' | 'nose'; y: number; h: number; r: number; feat?: FeatId; index: number }
export interface RocketSpec {
  key: string; r: number; height: number; scale: number; parts: RocketPart[]; paint: DesignId; type: TypeId | null;
  fins: { n: number; span: number; h: number; round: boolean }; antenna: boolean; plate: boolean; arm: boolean; boosters: boolean; flankY: number; flankH: number; stagesTop: number;
}
export const STAGES = { s: 1, m: 2, l: 3, xl: 4 } as const;
const BODY: Record<TypeId | 'none', { r: number; nose: number; flank: number; fins: RocketSpec['fins'] }> = {
  none: { r: 0.4, nose: 0.72, flank: 0.8, fins: { n: 3, span: 0.26, h: 0.5, round: false } },
  vitrine: { r: 0.42, nose: 0.6, flank: 0.82, fins: { n: 4, span: 0.24, h: 0.46, round: true } },
  ecommerce: { r: 0.42, nose: 0.92, flank: 0.84, fins: { n: 4, span: 0.3, h: 0.5, round: false } },
  webapp: { r: 0.45, nose: 0.98, flank: 0.82, fins: { n: 4, span: 0.22, h: 0.4, round: false } },
  mobile: { r: 0.37, nose: 1.12, flank: 0.8, fins: { n: 3, span: 0.3, h: 0.66, round: false } },
  refonte: { r: 0.44, nose: 0.86, flank: 0.84, fins: { n: 3, span: 0.42, h: 0.72, round: true } },
};
export function describeRocket(sel: Selection): RocketSpec {
  const b = BODY[sel.type ?? 'none'], parts: RocketPart[] = [];
  let y = 0;
  const put = (kind: RocketPart['kind'], id: string, h: number, index = 0, feat?: FeatId) => { parts.push({ id, kind, y, h, r: b.r, index, feat }); y += h; };
  put('engine', 'engine', 0.26);
  const n = sel.size ? STAGES[sel.size] : 1;
  for (let i = 0; i < n; i++) put('stage', `stage${i}`, 0.52, i);
  const stagesTop = y;
  // Les modules gardent l'ordre de la grille : l'ordre des clics ne change pas la fusée.
  sel.feats.forEach((f, i) => put('module', `mod-${f}`, 0.15, i, f));
  const flankY = y; put('flank', 'flank', b.flank);
  put('nose', `nose-${sel.type ?? 'none'}`, b.nose);
  const total = y + (sel.extras.includes('seo') ? 0.35 : 0);
  const key = JSON.stringify([sel.type, sel.size, sel.feats, sel.design, sel.extras, sel.delay]);
  return {
    key, r: b.r, height: y, scale: Math.min(1.04, 3.05 / total), parts, paint: sel.design ?? 'simple', type: sel.type, fins: b.fins, flankY, flankH: b.flank, stagesTop,
    antenna: sel.extras.includes('seo'), plate: sel.extras.includes('textes'), arm: sel.extras.includes('maint'), boosters: sel.delay === 'urgent',
  };
}
/** Profil de la coiffe : k = 0 à la base, 1 à la pointe. Renvoie le rayon relatif. */
export function noseProfile(type: TypeId | null, k: number): number {
  const ogive = Math.sqrt(Math.max(0, 1 - k * k));
  switch (type) {
    case 'vitrine': return ogive;
    case 'ecommerce': return k < 0.16 ? 1 + 0.32 * (k / 0.16) : k < 0.55 ? 1.32 : 1.32 * Math.sqrt(Math.max(0, 1 - ((k - 0.55) / 0.45) ** 2));
    case 'webapp': return k < 0.5 ? 1 - 0.55 * (k / 0.5) : k < 0.56 ? 0.45 : k < 0.62 ? 0.16 : Math.max(0, 0.1 * (1 - ((k - 0.62) / 0.38) ** 6));
    case 'mobile': return Math.max(0, 1 - k) ** 0.72;
    case 'refonte': return Math.max(0, 1 - k ** 1.7) ** 0.9;
    default: return Math.max(0, 1 - k ** 1.9) ** 0.8;
  }
}
/** Galbe du corps : seule la fusée « refonte » a des hanches, clin d'œil rétro. */
export const bodyRadius = (s: RocketSpec, y: number) => (s.type === 'refonte' ? s.r * (1 - 0.3 * Math.max(0, 1 - y / (s.height * 0.45)) ** 1.6) : s.r);
