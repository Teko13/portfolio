import { create } from 'zustand';
import { emptySelection, sanitizeSelection, type RecapLine, type Selection } from '@/lib/estimate';
import { PRICING, type DelayId, type DesignId, type ExtraId, type FeatId, type SizeId, type TypeId } from '@/config/pricing';

const KEY = 'teko-estimation';
interface EstimateState {
  sel: Selection; attached: boolean;
  restore: () => void;
  setType: (v: TypeId) => void; setSize: (v: SizeId) => void; setDesign: (v: DesignId) => void; setDelay: (v: DelayId) => void;
  toggleFeat: (v: FeatId) => void; toggleExtra: (v: ExtraId) => void; remove: (l: RecapLine) => void; reset: () => void; attach: (v: boolean) => void;
}
const save = (s: Selection) => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* sans conséquence */ } };
const FEATS = PRICING.feat.map((f) => f.id as FeatId), EXTRAS: ExtraId[] = ['seo', 'textes', 'maint'];
/** L'ordre est toujours celui de la grille : même sélection, même fusée. */
const toggle = <T,>(list: T[], v: T, all: T[]) => all.filter((x) => (x === v ? !list.includes(v) : list.includes(x)));

export const useEstimate = create<EstimateState>((set) => {
  const patch = (p: (s: Selection) => Partial<Selection>) => set((st) => { const sel = { ...st.sel, ...p(st.sel) }; save(sel); return { sel }; });
  return {
    sel: emptySelection(), attached: true,
    restore: () => { try { const r = sessionStorage.getItem(KEY); if (r) set({ sel: sanitizeSelection(JSON.parse(r)) }); } catch { /* idem */ } },
    setType: (type) => patch(() => ({ type })), setSize: (size) => patch(() => ({ size })), setDesign: (design) => patch(() => ({ design })), setDelay: (delay) => patch(() => ({ delay })),
    toggleFeat: (v) => patch((s) => ({ feats: toggle(s.feats, v, FEATS) })), toggleExtra: (v) => patch((s) => ({ extras: toggle(s.extras, v, EXTRAS) })),
    remove: (l) => patch((s) => {
      switch (l.group) {
        case 'type': return { type: null }; case 'size': return { size: null }; case 'design': return { design: null }; case 'delay': return { delay: 'normal' };
        case 'feat': return { feats: s.feats.filter((f) => f !== l.id) }; default: return { extras: s.extras.filter((f) => f !== l.id) };
      }
    }),
    reset: () => patch(() => emptySelection()), attach: (attached) => set({ attached }),
  };
});
