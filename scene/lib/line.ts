import * as THREE from 'three';
import { clamp, smoother, TAU, type Baked } from './strokes';

/** Pose d'un tracé : repère général, pièces mobiles, déformation éventuelle. */
export interface Rig { root: THREE.Matrix4; bones: THREE.Matrix4[]; g: number; rs: number; deform: ((p: Float32Array, n: number) => void) | null }
const rigs = new Map<string, Rig>();
export function rig(id: string): Rig {
  let r = rigs.get(id);
  if (!r) { r = { root: new THREE.Matrix4(), bones: Array.from({ length: 9 }, () => new THREE.Matrix4()), g: 0, rs: 1, deform: null }; rigs.set(id, r); }
  return r;
}

const DELAY = 0.6, BEND = 0.8;

/**
 * La ligne : un seul maillage pour tout le site. Les points vivent dans une texture ;
 * le vertex shader en déduit position, orientation et épaisseur.
 */
export class Line {
  readonly mesh: THREE.Mesh; readonly tip: THREE.Mesh;
  readonly pos: Float32Array; readonly rad: Float32Array;
  readonly uniforms = { uP: { value: null as unknown as THREE.DataTexture }, uF: { value: null as unknown as THREE.DataTexture }, uN: { value: 0 }, uTip: { value: new THREE.Color('#5546C0') }, uSpark: { value: -1 }, uGlow: { value: 0 }, uBg: { value: new THREE.Color('#FBFBFD') }, uCut: { value: 0 } };
  private a: Float32Array; private b: Float32Array; private ra: Float32Array; private rb: Float32Array; private frozen: Float32Array; private frozenR: Float32Array;
  private pd: Float32Array; private fd: Float32Array;
  readonly material: THREE.MeshPhysicalMaterial; private tipMat: THREE.MeshBasicMaterial;
  freezeK = 1; freezeDur = 1;

  constructor(readonly n: number, sides: number) {
    const f = (k: number) => new Float32Array(n * k);
    this.pos = f(3); this.rad = f(1); this.a = f(3); this.b = f(3); this.ra = f(1); this.rb = f(1); this.frozen = f(3); this.frozenR = f(1); this.pd = f(4); this.fd = f(4);
    const tex = (d: Float32Array) => { const t = new THREE.DataTexture(d, n, 1, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; };
    this.uniforms.uP.value = tex(this.pd); this.uniforms.uF.value = tex(this.fd); this.uniforms.uN.value = n;
    const g = new THREE.BufferGeometry(), count = n * (sides + 1), at = new Float32Array(count * 2), idx: number[] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j <= sides; j++) { const k = (i * (sides + 1) + j) * 2; at[k] = i; at[k + 1] = (j / sides) * TAU; }
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < sides; j++) { const p = i * (sides + 1) + j, q = p + sides + 1; idx.push(p, q, p + 1, q, q + 1, p + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3)); g.setAttribute('aT', new THREE.BufferAttribute(at, 2)); g.setIndex(idx);
    this.material = new THREE.MeshPhysicalMaterial({ color: '#0E1B3D', roughness: 0.38, clearcoat: 0.55, clearcoatRoughness: 0.25 });
    this.patch(this.material);
    const depth = new THREE.MeshDepthMaterial(); this.patch(depth, true);
    this.mesh = new THREE.Mesh(g, this.material); this.mesh.customDepthMaterial = depth; this.mesh.frustumCulled = false; this.mesh.castShadow = true;
    this.tipMat = new THREE.MeshBasicMaterial({ color: '#5546C0', toneMapped: false });
    this.tip = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), this.tipMat); this.tip.frustumCulled = false;
  }
  private patch(m: THREE.Material, shadow = false) {
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.uniforms);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec2 aT; uniform sampler2D uP; uniform sampler2D uF; uniform float uN; uniform float uCut; varying float vT; varying float vL;
        vec3 lineN;
        vec3 linePoint() {
          int i = int(aT.x + .5), m = int(uN) - 1;
          vec4 c = texelFetch(uP, ivec2(i, 0), 0);
          vec3 t = texelFetch(uP, ivec2(min(i + 1, m), 0), 0).xyz - texelFetch(uP, ivec2(max(i - 1, 0), 0), 0).xyz;
          float l = length(t); t = l > 1e-7 ? t / l : vec3(1., 0., 0.);
          vec3 nn = texelFetch(uF, ivec2(i, 0), 0).xyz, bb = cross(t, nn);
          lineN = cos(aT.y) * nn + sin(aT.y) * bb; vT = aT.x / uN; vL = smoothstep(.0022, .0056, c.w);
          // Les liaisons et le cadre d'un écran ne projettent pas d'ombre.
          return c.xyz + lineN * c.w${shadow ? ' * vL * step(uCut, vT)' : ''};
        }`)
        .replace('#include <beginnormal_vertex>', 'linePoint(); vec3 objectNormal = lineN;')
        .replace('#include <begin_vertex>', 'vec3 transformed = linePoint();');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vT; varying float vL; uniform vec3 uBg; uniform vec3 uTip; uniform float uSpark; uniform float uGlow;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float tipK = smoothstep(.955, .998, vT), sp = exp(-pow((vT - uSpark) * 60., 2.)) * .85, kk = max(tipK, sp);
          diffuseColor.rgb = mix(mix(uBg, diffuseColor.rgb, mix(.34, 1., vL)), uTip, kk); totalEmissiveRadiance += uTip * kk * .55 + diffuseColor.rgb * uGlow;`);
    };
    m.customProgramCacheKey = () => `line-${m.type}-${shadow}`;
  }

  freeze(dur: number) { this.frozen.set(this.pos); this.frozenR.set(this.rad); this.freezeK = 0; this.freezeDur = dur; }

  /** Applique pièces mobiles, variante et repère général à un tracé. */
  pose(b: Baked, r: Rig, out: Float32Array, outR: Float32Array) {
    const { n, pos, alt, rad, boneA, boneB, boneW, hasBones } = b, g = alt ? r.g : 0;
    for (let i = 0; i < n; i++) {
      const j = i * 3; let x = pos[j], y = pos[j + 1], z = pos[j + 2];
      if (g && alt) { x += (alt[j] - x) * g; y += (alt[j + 1] - y) * g; z += (alt[j + 2] - z) * g; }
      if (hasBones && (boneA[i] || boneB[i])) {
        const w = boneW[i], e = r.bones[boneA[i]].elements; let X = e[0] * x + e[4] * y + e[8] * z + e[12], Y = e[1] * x + e[5] * y + e[9] * z + e[13], Z = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (w > 0) { const f = r.bones[boneB[i]].elements; X += (f[0] * x + f[4] * y + f[8] * z + f[12] - X) * w; Y += (f[1] * x + f[5] * y + f[9] * z + f[13] - Y) * w; Z += (f[2] * x + f[6] * y + f[10] * z + f[14] - Z) * w; }
        x = X; y = Y; z = Z;
      }
      out[j] = x; out[j + 1] = y; out[j + 2] = z; outR[i] = rad[i] * r.rs;
    }
    r.deform?.(out, n);
    const e = r.root.elements;
    for (let j = 0; j < n * 3; j += 3) { const x = out[j], y = out[j + 1], z = out[j + 2]; out[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; out[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; out[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
  }

  /**
   * Redessine A en B : chaque point suit une courbe passant par une grande boucle souple,
   * et la pointe part la première.
   */
  private blend(A: Float32Array, RA: Float32Array, B: Float32Array, RB: Float32Array, k: number, out: Float32Array, outR: Float32Array, seed: number) {
    const n = this.n, m = [0, 0, 0], q = Math.max(1, Math.floor(n / 32)); let c = 0, span = 0;
    for (let i = 0; i < n; i += q) { for (let a = 0; a < 3; a++) m[a] += (A[i * 3 + a] + B[i * 3 + a]) / 2; c++; }
    m[0] /= c; m[1] /= c; m[2] /= c;
    for (let i = 0; i < n; i += q) span = Math.max(span, Math.abs(A[i * 3 + 1] - m[1]), Math.abs(B[i * 3 + 1] - m[1]));
    const R = clamp(span * 0.75, 0.35, 1.15);
    for (let i = 0; i < n; i++) {
      const j = i * 3, t = i / (n - 1), e = smoother(clamp(k * (1 + DELAY) - (1 - t) * DELAY)), w = 2 * e * (1 - e) * BEND, a = t * TAU * 1.35 + seed;
      const C0 = m[0] + Math.cos(a) * R, C1 = m[1] + Math.sin(a) * R * 0.8 + (t - 0.5) * R * 0.5, C2 = m[2] + Math.sin(a * 0.5 + 1) * R * 0.7;
      out[j] = A[j] + (B[j] - A[j]) * e + w * (C0 - (A[j] + B[j]) / 2);
      out[j + 1] = A[j + 1] + (B[j + 1] - A[j + 1]) * e + w * (C1 - (A[j + 1] + B[j + 1]) / 2);
      out[j + 2] = A[j + 2] + (B[j + 2] - A[j + 2]) * e + w * (C2 - (A[j + 2] + B[j + 2]) / 2);
      outR[i] = RA[i] + (RB[i] - RA[i]) * e + w * 0.006;
    }
  }

  compose(from: Baked, rf: Rig, to: Baked | null, rt: Rig | null, k: number, dt: number, seed: number) {
    this.pose(from, rf, this.a, this.ra);
    let P = this.a, R = this.ra;
    if (to && rt && k > 0) { this.pose(to, rt, this.b, this.rb); this.blend(this.a, this.ra, this.b, this.rb, k, this.a, this.ra, seed); P = this.a; R = this.ra; }
    if (this.freezeK < 1) { this.freezeK = clamp(this.freezeK + dt / this.freezeDur); this.blend(this.frozen, this.frozenR, P, R, this.freezeK, this.pos, this.rad, seed + 2); }
    else { this.pos.set(P); this.rad.set(R); }
  }
  /** Écrit directement les points (traînée de la fusée). */
  raw(fn: (p: Float32Array, r: Float32Array, n: number) => void, dt: number) {
    fn(this.a, this.ra, this.n);
    if (this.freezeK < 1) { this.freezeK = clamp(this.freezeK + dt / this.freezeDur); this.blend(this.frozen, this.frozenR, this.a, this.ra, this.freezeK, this.pos, this.rad, 1); } else { this.pos.set(this.a); this.rad.set(this.ra); }
  }

  /** Repères par transport parallèle : aucune torsion brusque, même dans les boucles serrées. */
  upload(ink: string, tip: string, bg: string, t: number, tipScale: number) {
    const { n, pos, rad, pd, fd } = this; let nx = 0, ny = 0, nz = 1, px = 0, py = 0, pz = 0;
    for (let i = 0; i < n; i++) {
      const j = i * 3, a = Math.max(0, i - 1) * 3, b = Math.min(n - 1, i + 1) * 3; let tx = pos[b] - pos[a], ty = pos[b + 1] - pos[a + 1], tz = pos[b + 2] - pos[a + 2]; const l = Math.hypot(tx, ty, tz);
      if (l > 1e-7) { tx /= l; ty /= l; tz /= l; } else { tx = px || 1; ty = py; tz = pz; }
      if (i === 0) { if (Math.abs(tz) > 0.9) { nx = 0; ny = 1; nz = 0; } }
      let d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; let m = Math.hypot(nx, ny, nz);
      if (m < 1e-4) { nx = Math.abs(tx) < 0.8 ? 1 : 0; ny = 1 - nx; nz = 0; d = nx * tx + ny * ty; nx -= d * tx; ny -= d * ty; nz -= d * tz; m = Math.hypot(nx, ny, nz) || 1; }
      nx /= m; ny /= m; nz /= m; px = tx; py = ty; pz = tz;
      const q = i * 4; pd[q] = pos[j]; pd[q + 1] = pos[j + 1]; pd[q + 2] = pos[j + 2]; pd[q + 3] = rad[i]; fd[q] = nx; fd[q + 1] = ny; fd[q + 2] = nz;
    }
    this.uniforms.uP.value.needsUpdate = true; this.uniforms.uF.value.needsUpdate = true;
    this.material.color.set(ink); this.uniforms.uTip.value.set(tip); this.uniforms.uBg.value.set(bg); this.tipMat.color.set(tip);
    const e = (n - 1) * 3; this.tip.position.set(pos[e], pos[e + 1], pos[e + 2]); this.tip.scale.setScalar(Math.max(rad[n - 10] * 1.25, 0.012) * tipScale * (1 + 0.12 * Math.sin(t * 3.2)));
  }
  dispose() { this.mesh.geometry.dispose(); this.material.dispose(); this.tip.geometry.dispose(); this.tipMat.dispose(); this.uniforms.uP.value.dispose(); this.uniforms.uF.value.dispose(); }
}
