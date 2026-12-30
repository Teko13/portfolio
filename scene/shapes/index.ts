import type { SiteContent } from '@/config/content';
import type { RocketSpec } from '@/lib/rocket';
import { bake, type Baked, type Stroke } from '../lib/strokes';
import { rocketShape, satelliteShape } from './rocket';
import { appShape, bagShape, benchShape, chairShape, cubesShape, lighthouseShape, loopShape, phonesShape, plantShape, shopShape, windowShape } from './services';
import type { Sketch } from './sketch';
import { aeroShape, aplombShape, certiscanShape, minaudeShape, mueShape, personneShape, sillageShape } from './projects';
import { centauriShape, gateShape, genericShape, passionsShape, pathShape, skillsShape } from './worlds';
import { writeSignature, writeTeko } from './writing';

export interface ShapeCtx { sketch: Sketch; version: number; mobile: boolean; content: SiteContent; rocket: RocketSpec;
  /** Coque ou tenue affichée : la ligne en redessine le motif. */
  look: Record<'mue' | 'personne', number>;
}
export const signatureWidth = (mobile: boolean) => (mobile ? 2.7 : 4.6);

/** Registre des tracés : un identifiant, une fonction qui renvoie des traits. */
export function strokesOf(id: string, c: ShapeCtx): Stroke[] {
  if (id.startsWith('world:')) { 
    const p = c.content.projects.find((q) => q.slug === id.slice(6)), m = c.mobile;
    switch (p?.world.kind) {
      case 'centauri': return centauriShape(m); case 'aero': return aeroShape(m); case 'mue': return mueShape(m, c.look.mue); case 'minaude': return minaudeShape(m); case 'sillage': return sillageShape(m);
      case 'personne': return personneShape(m, c.look.personne); case 'aplomb': return aplombShape(m); case 'certiscan': return certiscanShape(m); default: return genericShape(m, p?.world.object, p?.items?.length);
    }
  }
  switch (id) {
    case 'loop': return loopShape(); case 'window': return windowShape(c.sketch); case 'app': return appShape(c.sketch);
    case 'shop': return shopShape(); case 'bag': return bagShape(); case 'bench': return benchShape(); case 'phones': return phonesShape(); case 'chair': return chairShape();
    case 'cubes': return cubesShape(); case 'lighthouse': return lighthouseShape(); case 'plant': return plantShape(); case 'gate': return gateShape();
    case 'teko': return writeTeko(c.mobile ? 2.3 : 2.9, c.mobile ? 0.042 : 0.04, -0.02); case 'passions': return passionsShape(c.mobile); case 'path': return pathShape(c.content.diplomas.length);
    case 'skills': return skillsShape(c.content.skills.map((s) => s.figure)); case 'rocket': return rocketShape(c.rocket, c.sketch); case 'satellite': return satelliteShape(c.sketch);
    case 'signature': return writeSignature(signatureWidth(c.mobile), c.mobile ? 0.025 : 0.024, c.mobile).strokes;
    default: return [];
  }
}
/** Ce dont dépend chaque tracé ; il n'est recalculé que si cette clé change. */
const keyOf = (id: string, c: ShapeCtx) => (id === 'rocket' ? `${c.rocket.key}|${c.version}` : id === 'window' || id === 'app' || id === 'satellite' ? `${c.version}` : id === 'world:mue' || id === 'world:personne' ? `${c.mobile}|${c.look[id.slice(6) as 'mue']}` : `${c.mobile}${id === 'path' ? c.content.diplomas.length : id === 'skills' ? c.content.skills.map((s) => s.figure) : id.startsWith('world:') ? c.content.projects.find((p) => p.slug === id.slice(6))?.items?.length ?? '' : ''}`);
const cache = new Map<string, { key: string; baked: Baked }>();
export function shapeOf(id: string, c: ShapeCtx, n: number): { key: string; baked: Baked } {
  const key = `${n}|${keyOf(id, c)}`, hit = cache.get(id); if (hit?.key === key) return hit;
  const next = { key, baked: bake(strokesOf(id, c), n, { flow: true }) }; cache.set(id, next); return next;
}
