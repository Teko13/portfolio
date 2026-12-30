import { create } from 'zustand';
import type { V2 } from '@/scene/lib/strokes';
import { relax, simplify } from '@/scene/lib/strokes';
import { BULB_SKETCH, normalize, PRESETS, type Sketch } from '@/scene/shapes/sketch';

/**
 * Le dessin du visiteur. Il reste dans son navigateur (sessionStorage) et n'est
 * transmis que s'il coche la case prévue dans le formulaire.
 * Les traits sont stockés en « unités de feuille » : centre de la zone = 0,
 * plus petit côté de la zone = 1, y vers le haut. Un redimensionnement ne casse rien.
 */
const KEY = 'teko-dessin';
export type Mode = 'idle' | 'drawing' | 'lifted';
interface DrawingState {
  strokes: V2[][]; sketch: Sketch; version: number; mode: Mode; tool: 'draw' | 'turn'; mine: boolean; label: string;
  restore: () => void; begin: () => void; end: (stroke: V2[]) => void; reset: () => void; setTool: (t: 'draw' | 'turn') => void; preset: () => void;
}
/** Trait en cours : modifié à chaque mouvement du pointeur, hors de React. */
export const live: { stroke: V2[] | null } = { stroke: null };

const fit = (k: Sketch, size: number): V2[][] => k.strokes.map((s) => s.map(([x, y]): V2 => [x * size, y * size]));
export const DEFAULT_STROKES = fit(BULB_SKETCH, 0.78);
const save = (s: V2[][] | null) => {
  try { if (s) sessionStorage.setItem(KEY, JSON.stringify(s.map((p) => p.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)])))); else sessionStorage.removeItem(KEY); } catch { /* stockage plein ou refusé : le dessin vit en mémoire */ }
};
let nextPreset = 1;

export const useDrawing = create<DrawingState>((set, get) => ({
  strokes: DEFAULT_STROKES, sketch: BULB_SKETCH, version: 0, mode: 'idle', tool: 'draw', mine: false, label: 'une ampoule',
  restore: () => {
    try {
      const raw = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
      if (!Array.isArray(raw)) return;
      const strokes = raw.filter(Array.isArray).slice(0, 200).map((s: unknown[]) => s.filter((p): p is V2 => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])).slice(0, 4000)).filter((s) => s.length);
      if (strokes.length) set((st) => ({ strokes, sketch: normalize(strokes), version: st.version + 1, mode: 'lifted', mine: true, label: 'ton dessin' }));
    } catch { /* donnée illisible : on repart d'une page blanche */ }
  },
  begin: () => set((s) => ({ mode: 'drawing', strokes: s.mine ? s.strokes : [], mine: true })),
  end: (stroke) => {
    // On garde l'intention, on retire le tremblement et les points superflus.
    const clean = stroke.length > 2 ? simplify(relax(stroke, 2), 0.0016) : stroke;
    const strokes = [...get().strokes, clean].slice(-200);
    save(strokes);
    set((s) => ({ strokes, sketch: normalize(strokes), version: s.version + 1, mode: 'lifted', mine: true, label: 'ton dessin' }));
  },
  reset: () => { save(null); live.stroke = null; set((s) => ({ strokes: DEFAULT_STROKES, sketch: BULB_SKETCH, version: s.version + 1, mode: 'idle', tool: 'draw', mine: false, label: 'une ampoule' })); },
  setTool: (tool) => set({ tool }),
  preset: () => {
    const p = PRESETS[nextPreset % PRESETS.length]; nextPreset++;
    const strokes = fit(p.sketch, 0.78); save(strokes);
    set((s) => ({ strokes, sketch: p.sketch, version: s.version + 1, mode: 'lifted', tool: 'draw', mine: true, label: p.name }));
  },
}));
