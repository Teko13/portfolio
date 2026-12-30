import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Rig } from './line';
import { bake, type Stroke, type V3 } from './strokes';

/** Ce que chaque objet reçoit à chaque image. */
export interface Ctx { m: number; g: number; t: number; dt: number; rig: Rig; reduced: boolean; mobile: boolean; camera: THREE.PerspectiveCamera; ray: THREE.Ray; lamp: Lamp }
/** Une seule lampe d'appoint pour tout le site : le nombre de lumières ne change jamais, donc aucun shader n'est recompilé en route. */
export type Lamp = (color: string, power: number, at: V3, reach?: number) => void;
export interface SceneObject { group: THREE.Group; update: (c: Ctx) => void; dispose?: () => void }

export const HUE = { porcelain: '#FFFFFF', shade: '#DADEEB', navy: '#0E1B3D', indigo: '#5546C0', lilac: '#A79BEA', ink: '#1B2A55' };
interface MatOpts { rough?: number; metal?: number; coat?: number; emissive?: string; glow?: number; opacity?: number; double?: boolean; map?: THREE.Texture; flat?: boolean; flow?: boolean }

/** Temps partagé par les laques animées. */
export const flowTime = { value: 0 };

/** La signature du site : une membrane se tend depuis les traits, puis prend de l'épaisseur. */
function patch(m: THREE.Material, grow: { value: number }) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrow = grow; s.uniforms.uFlow = flowTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aQ; varying vec3 vQ; uniform float uGrow;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vQ = aQ.xyz; float gz = smoothstep(.42, 1., uGrow), cz = position.z - aQ.z * aQ.w;
        transformed.z = mix(cz + aQ.z * min(aQ.w, .01), position.z, gz);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; uniform float uGrow; uniform float uFlow;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        #ifdef FLOW
          float fl = sin(vQ.y * 2.6 + vQ.x * 1.9 + sin(vQ.x * 2.4 - uFlow * .7) * .9 - uFlow * 1.1);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09, .06, .53), smoothstep(-.25, .25, fl)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.39, .33, .83), smoothstep(.86, .93, fl));
        #endif`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        if (uGrow < .7) { float e = 1. - max(abs(vQ.x), abs(vQ.y)); if (e > uGrow * 1.75 + .035 * sin(vQ.x * 9. + vQ.y * 7.)) discard; }`);
  };
  m.customProgramCacheKey = () => `matter-${m.type}-${m.defines?.FLOW ?? ''}`;
}
function addQ(g: THREE.BufferGeometry) {
  g.computeBoundingBox(); const b = g.boundingBox!, c = b.getCenter(new THREE.Vector3()), h = b.getSize(new THREE.Vector3()).multiplyScalar(0.5), p = g.attributes.position, q = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) { q[i * 4] = (p.getX(i) - c.x) / (h.x || 1); q[i * 4 + 1] = (p.getY(i) - c.y) / (h.y || 1); q[i * 4 + 2] = (p.getZ(i) - c.z) / (h.z || 1); q[i * 4 + 3] = h.z; }
  g.setAttribute('aQ', new THREE.BufferAttribute(q, 4)); return g;
}

type At = { p?: V3; r?: V3; s?: number | V3 };
export class Kit {
  readonly grow = { value: 0 };
  private mats = new Map<string, THREE.MeshStandardMaterial>(); private depth: THREE.MeshDepthMaterial | null = null; private kids: Kit[] = []; private geos: THREE.BufferGeometry[] = []; private tex: THREE.Texture[] = [];
  constructor(readonly mobile: boolean) {}
  /** Une pièce qui prend matière à son propre rythme. */
  sub() { const k = new Kit(this.mobile); this.kids.push(k); return k; }
  mat(color: string, o: MatOpts = {}): THREE.MeshStandardMaterial {
    const key = JSON.stringify([color, { ...o, map: o.map?.uuid }]); let m = this.mats.get(key); if (m) return m;
    const light = color === HUE.porcelain || color === HUE.shade, base = { color, roughness: o.rough ?? (light ? 0.42 : 0.26), metalness: o.metal ?? 0, side: o.double ? THREE.DoubleSide : THREE.FrontSide, map: o.map ?? null };
    // Sur mobile le vernis est supprimé : même dessin, moitié moins de calcul par pixel.
    m = this.mobile ? new THREE.MeshStandardMaterial(base) : new THREE.MeshPhysicalMaterial({ ...base, clearcoat: o.coat ?? (light ? 0.3 : 0.9), clearcoatRoughness: light ? 0.35 : 0.12 });
    if (o.emissive) { m.emissive.set(o.emissive); m.emissiveIntensity = o.glow ?? 1; }
    if (o.opacity != null) { m.transparent = true; m.opacity = o.opacity; m.depthWrite = false; }
    if (o.flat) m.flatShading = true;
    if (o.flow) m.defines = { ...m.defines, FLOW: '1' };
    patch(m, this.grow); this.mats.set(key, m); return m;
  }
  add(parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, at: At = {}): THREE.Mesh {
    if (!geo.attributes.aQ) addQ(geo); this.geos.push(geo);
    const mesh = new THREE.Mesh(geo, mat);
    if (at.p) mesh.position.set(...at.p); if (at.r) mesh.rotation.set(...at.r); if (at.s != null) { if (typeof at.s === 'number') mesh.scale.setScalar(at.s); else mesh.scale.set(...at.s); }
    if (!mat.transparent) { if (!this.depth) { this.depth = new THREE.MeshDepthMaterial(); patch(this.depth, this.grow); } mesh.customDepthMaterial = this.depth; mesh.castShadow = mesh.receiveShadow = true; }
    parent.add(mesh); return mesh;
  }
  texture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.tex.push(t); return t;
  }
  dispose() { this.mats.forEach((m) => m.dispose()); this.depth?.dispose(); this.geos.forEach((g) => g.dispose()); this.tex.forEach((t) => t.dispose()); this.kids.forEach((k) => k.dispose()); }
}

/* ---------- géométries ---------- */
export const rbox = (w: number, h: number, d: number, r = 0.03, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
export function slab(w: number, h: number, d: number, r: number, bevel = 0.014) {
  const s = new THREE.Shape(), x = w / 2 - bevel, y = h / 2 - bevel; r = Math.max(0.001, r - bevel);
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2, false); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return extrude(s, d, bevel);
}
export function extrude(s: THREE.Shape, d: number, bevel = 0.012, seg = 2) { const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.001, d - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: seg, curveSegments: 14 }); g.translate(0, 0, -d / 2 + bevel); return g; }
export const outline = (p: V3[]) => { const s = new THREE.Shape(); p.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return s; };
export const lathe = (p: [number, number][], seg = 48) => new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), seg);
export const cyl = (r0: number, r1: number, h: number, seg = 32) => new THREE.CylinderGeometry(r1, r0, h, seg);
export const ball = (r: number, seg = 28) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
export const tube = (p: V3[], r: number, seg = 48, sides = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v))), seg, r, sides);
/** Volume figé d'un tracé : peinture sur la fusée, satellite, image à télécharger. */
export function strokesGeometry(strokes: Stroke[], samples = 420, sides = 7, scaleR = 1): THREE.BufferGeometry {
  const total = strokes.reduce((a, s) => a + s.pts.length, 0) || 1, parts: THREE.BufferGeometry[] = [];
  for (const s of strokes) {
    const n = Math.max(12, Math.round((samples * Math.max(0.15, Math.min(1, s.pts.length / total))))), b = bake([{ ...s, bone: 0, alt: undefined }], n, { taper: false });
    const curve = new THREE.CurvePath<THREE.Vector3>(), v: THREE.Vector3[] = []; for (let i = 0; i < n; i++) { const p = new THREE.Vector3(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]); if (!v.length || p.distanceTo(v[v.length - 1]) > 1e-5) v.push(p); }
    if (v.length < 2) continue; for (let i = 1; i < v.length; i++) curve.add(new THREE.LineCurve3(v[i - 1], v[i]));
    const r = (s.r ?? 0.018) * scaleR, g = new THREE.TubeGeometry(curve as unknown as THREE.Curve<THREE.Vector3>, v.length, r, sides); parts.push(g);
    for (const e of [v[0], v[v.length - 1]]) { const c = new THREE.SphereGeometry(r, 10, 8); c.translate(e.x, e.y, e.z); parts.push(c); }
  }
  const out = mergeGeometries(parts) ?? new THREE.BufferGeometry(); parts.forEach((g) => g.dispose()); return out;
}
/** Associe deux états d'une même forme (plante fatiguée → en forme). */
export function morph(a: THREE.BufferGeometry, b: THREE.BufferGeometry) { a.morphAttributes.position = [b.attributes.position]; a.morphAttributes.normal = [b.attributes.normal]; return a; }
const X = new THREE.Vector3(0, 1, 0), D = new THREE.Vector3();
/** Étire un cylindre unitaire entre deux points. */
export function between(m: THREE.Object3D, a: V3, b: V3) { D.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = D.length(); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(X, D.normalize()); m.scale.y = l; }
export const mixP = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
