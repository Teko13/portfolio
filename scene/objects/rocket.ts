import * as THREE from 'three';
import type { RocketPart, RocketSpec } from '@/lib/rocket';
import { bodyRadius, noseProfile } from '@/lib/rocket';
import { backOut, clamp, damp, rand, ramp, smooth, smoother, TAU } from '../lib/strokes';
import { ball, cyl, extrude, HUE, Kit, lathe, outline, rbox, slab, strokesGeometry, type SceneObject } from '../lib/matter';
import { launch } from '../lib/runtime';
import { boosterAt, flankSketch, PAD_Y, PLATE_A } from '../shapes/rocket';
import type { Sketch } from '../shapes/sketch';
import { FLOOR } from '../shapes/services';

const P = HUE.porcelain, N = HUE.navy, I = HUE.indigo, S = HUE.shade, L = HUE.lilac;

/** Vapeur : un seul maillage instancié, des bouffées de porcelaine. */
class Puffs {
  readonly mesh: THREE.InstancedMesh; private p: Float32Array; private i = 0; private m = new THREE.Matrix4();
  constructor(readonly n: number) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#E9ECF8', roughness: 1, emissive: '#5B6598', emissiveIntensity: 0.25 }), n);
    this.mesh.frustumCulled = false; this.p = new Float32Array(n * 9); for (let i = 0; i < n; i++) this.p[i * 9 + 6] = 9; this.update(0, 0);
  }
  emit(x: number, y: number, z: number, vx: number, vy: number, vz: number, life: number, size: number) { const o = (this.i++ % this.n) * 9; this.p.set([x, y, z, vx, vy, vz, 0, life, size], o); }
  update(dt: number, drop: number) {
    let any = false;
    for (let i = 0; i < this.n; i++) { const o = i * 9, p = this.p; p[o + 6] += dt; const k = p[o + 6] / (p[o + 7] || 1), s = k >= 1 ? 0 : p[o + 8] * smooth(clamp(k * 5)) * (1 - k ** 3); if (s > 0) any = true; const f = Math.exp(-1.6 * dt); p[o + 3] *= f; p[o + 4] *= f; p[o + 5] *= f; p[o] += p[o + 3] * dt; p[o + 1] += p[o + 4] * dt - drop; p[o + 2] += p[o + 5] * dt; this.m.makeScale(s || 1e-5, s || 1e-5, s || 1e-5); this.m.setPosition(p[o], p[o + 1], p[o + 2]); this.mesh.setMatrixAt(i, this.m); }
    this.mesh.instanceMatrix.needsUpdate = true; this.mesh.visible = any;
  }
  dispose() { this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}

interface Live { key: string; kit: Kit; o: THREE.Group; grow: number; y: number; want: number; delay: number; dead: boolean; clack: boolean; r: number }

export function createRocket(mobile: boolean, spec: () => RocketSpec, sketch: () => { k: Sketch; v: number }): SceneObject {
  const group = new THREE.Group(), stand = new Kit(mobile), pad = new THREE.Group(), body = new THREE.Group(), puffs = new Puffs(mobile ? 44 : 90); group.add(pad, body, puffs.mesh);

  /* Le pas de tir */
  stand.add(pad, cyl(1.38, 1.3, 0.09, 72), stand.mat('#E6E9F5'), { p: [0, FLOOR + 0.045, 0] }); stand.add(pad, cyl(0.62, 0.56, 0.12, 48), stand.mat(N), { p: [0, FLOOR + 0.13, 0] });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + Math.PI / 4; stand.add(pad, rbox(0.09, 0.1, 0.09, 0.01), stand.mat(S), { p: [Math.cos(a) * 0.32, FLOOR + 0.2, Math.sin(a) * 0.32] }); }
  const tower = new THREE.Group(); tower.position.set(-1.08, 0, -0.36); pad.add(tower);
  for (const [x, z] of [[-0.13, -0.13], [0.13, -0.13], [0.13, 0.13], [-0.13, 0.13]]) stand.add(tower, rbox(0.032, 3.0, 0.032, 0.008, 1), stand.mat(S), { p: [x, FLOOR + 1.55, z] });
  for (let i = 0; i < 8; i++) { stand.add(tower, rbox(0.31, 0.026, 0.31, 0.006, 1), stand.mat(i % 4 === 3 ? I : S), { p: [0, FLOOR + 0.28 + i * 0.38, 0] }); if (i < 7) stand.add(tower, rbox(0.018, 0.46, 0.018, 0.004, 1), stand.mat(S), { p: [0, FLOOR + 0.47 + i * 0.38, 0.13], r: [0, 0, i % 2 ? 0.6 : -0.6] }); }
  stand.add(tower, ball(0.045, 14), stand.mat('#FF8E7A', { emissive: '#FF5B45', glow: 0.8 }), { p: [0, FLOOR + 3.12, 0] });
  const arms = [0.36, 0.72].map((f) => { const a = new THREE.Group(); a.position.y = f; tower.add(a); stand.add(a, rbox(0.78, 0.055, 0.075, 0.012), stand.mat(S), { p: [0.46, 0, 0] }); stand.add(a, rbox(0.06, 0.13, 0.2, 0.015), stand.mat(I), { p: [0.84, 0, 0] }); return { a, f }; });
  // Le bras d'entretien, quand la maintenance est choisie : une petite pince attentive.
  const careKit = new Kit(mobile), care = new THREE.Group(); care.position.set(1.0, FLOOR + 0.09, 0.2); pad.add(care); careKit.add(care, cyl(0.14, 0.11, 0.14), careKit.mat(N), { p: [0, 0.07, 0] });
  const c1 = new THREE.Group(); c1.position.y = 0.14; care.add(c1); careKit.add(c1, rbox(0.075, 0.72, 0.075, 0.03), careKit.mat(P), { p: [0, 0.34, 0] }); const c2 = new THREE.Group(); c2.position.y = 0.68; c1.add(c2); careKit.add(c2, ball(0.065, 18), careKit.mat(I)); careKit.add(c2, rbox(0.06, 0.5, 0.06, 0.025), careKit.mat(P), { p: [0, 0.24, 0] }); careKit.add(c2, new THREE.TorusGeometry(0.075, 0.02, 10, 24, Math.PI * 1.4), careKit.mat(I), { p: [0, 0.54, 0], r: [0, 0, -0.65] });

  /* La fusée : des pièces vivantes, chacune prend matière puis s'emboîte. */
  const live = new Map<string, Live>(); let shown = '', scale = 1, first = true, paintV = -1, halves: THREE.Object3D[] = [], flankKit: Live | null = null, paint: THREE.Mesh | null = null;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(1, 1, 28, 1, true).translate(0, -0.5, 0).rotateX(0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uP: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vU; uniform float uT; uniform float uP; void main(){ float k = vU.y; float f = .8 + .2 * sin(uT * 50. + vU.x * 30. + k * 20.); vec3 c = mix(vec3(.35, .3, .95), vec3(1., .82, .6), smoothstep(.3, .95, k)); gl_FragColor = vec4(c * f * uP * pow(k, .8), 1.); }' })); flame.rotation.x = Math.PI; flame.visible = false; body.add(flame);

  const paintMat = (kit: Kit, s: RocketSpec, i: number, kind: RocketPart['kind']) => {
    if (s.paint === 'motion' && kind !== 'flank') return kit.mat(kind === 'module' && i % 2 ? P : N, kind === 'module' && i % 2 ? {} : { flow: true, rough: 0.16 });
    if (kind === 'nose') return kit.mat(s.paint === 'custom' ? I : N);
    if (kind === 'module') return kit.mat([S, N, P, I][i % 4]);
    if (kind === 'stage') return kit.mat(s.paint === 'custom' ? [I, P, N, P][i % 4] : P);
    return kit.mat(kind === 'engine' ? N : P);
  };
  const buildPart = (p: RocketPart, s: RocketSpec, kit: Kit): THREE.Group => {
    const o = new THREE.Group(), R = (y: number) => bodyRadius(s, p.y + y), m = paintMat(kit, s, p.index, p.kind), wall = (h0: number, h1: number, mat: THREE.Material, k = 1) => { const pts: [number, number][] = []; for (let i = 0; i <= 6; i++) { const y = h0 + ((h1 - h0) * i) / 6; pts.push([R(y) * k, y]); } kit.add(o, lathe(pts, 56), mat); };
    if (p.kind === 'engine') { kit.add(o, lathe([[R(0) * 0.42, 0.2], [R(0) * 0.5, 0.12], [R(0) * 0.8, 0], [R(0) * 0.76, 0], [R(0) * 0.4, 0.14]], 44), kit.mat(S, { double: true, rough: 0.3 })); wall(0.16, p.h, kit.mat(N), 0.98); }
    if (p.kind === 'stage') { wall(0.012, p.h - 0.05, m); wall(p.h - 0.05, p.h, kit.mat(s.paint === 'simple' ? N : p.index % 2 ? I : N), 1.012); if (s.paint === 'custom') wall(0.12, 0.2, kit.mat(L), 1.008); }
    if (p.kind === 'module') {
      wall(0.008, p.h - 0.008, m, 1.03); const n = 10, t = p.index % 3;
      for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.31, r = R(p.h / 2) * 1.035, light = kit.mat(p.index % 4 === 1 || p.index % 4 === 3 ? P : I); const q = t === 0 ? kit.add(o, cyl(0.032, 0.032, 0.03, 18), light, { r: [Math.PI / 2, 0, 0] }) : t === 1 ? kit.add(o, rbox(0.13, 0.055, 0.03, 0.012, 1), light) : kit.add(o, rbox(0.024, 0.1, 0.04, 0.01, 1), light); q.position.set(Math.sin(a) * r, p.h / 2, Math.cos(a) * r); q.rotation.set(t === 0 ? Math.PI / 2 : 0, t === 0 ? 0 : a, t === 0 ? -a : 0); if (t === 0) q.rotation.order = 'YXZ', q.rotation.set(Math.PI / 2, a, 0); }
    }
    if (p.kind === 'flank') { wall(0.03, p.h - 0.03, m); wall(0, 0.03, kit.mat(N), 1.012); wall(p.h - 0.03, p.h, kit.mat(N), 1.012); }
    if (p.kind === 'nose') {
      const pts: [number, number][] = []; for (let i = 0; i <= 36; i++) { const q = i / 36; pts.push([Math.max(0.0005, noseProfile(s.type, q) * p.r), q * p.h]); }
      halves = [0, 1].map((d) => { const h = new THREE.Group(); kit.add(h, new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28, d * Math.PI, Math.PI), kit.mat(s.paint === 'custom' ? I : N, s.paint === 'motion' ? { flow: true, rough: 0.16, double: true } : { double: true })); h.userData.d = d ? 1 : -1; o.add(h); return h; });
      if (s.type === 'ecommerce' || s.type === 'webapp') { const y = s.type === 'webapp' ? 0.24 : 0.5, r = noseProfile(s.type, y) * p.r; for (let i = 0; i < 3; i++) { const a = (i - 1) * 0.7, w = kit.add(halves[0], cyl(0.055, 0.055, 0.03, 24), kit.mat(L, { rough: 0.1 })); w.rotation.order = 'YXZ'; w.rotation.set(Math.PI / 2, a, 0); w.position.set(Math.sin(a) * r, y * p.h, Math.cos(a) * r); } }
    }
    return o;
  };
  const extras = (s: RocketSpec): { key: string; y: number; make: (kit: Kit) => THREE.Group }[] => {
    const list: { key: string; y: number; make: (kit: Kit) => THREE.Group }[] = [], e = s.parts[0].h, f = s.fins, R = (y: number) => bodyRadius(s, y);
    list.push({ key: `fins:${s.type}:${s.paint}`, y: 0, make: (kit) => {
      const o = new THREE.Group(), r0 = R(e), sh = new THREE.Shape(); sh.moveTo(r0 - 0.03, e + f.h); if (f.round) { sh.bezierCurveTo(r0 + f.span * 0.7, e + f.h * 0.6, r0 + f.span * 1.05, e * 0.6, r0 + f.span, 0.02); sh.bezierCurveTo(r0 + f.span * 0.7, 0.1, r0 + f.span * 0.3, 0.14, r0 - 0.03, e); } else { sh.lineTo(r0 + f.span, e * 0.5); sh.lineTo(r0 + f.span, 0); sh.lineTo(r0 - 0.03, e); } sh.closePath();
      const an = f.n === 4 ? [0, Math.PI / 2, Math.PI, -Math.PI / 2] : [0, Math.PI, Math.PI / 2]; an.forEach((a) => kit.add(o, extrude(sh, 0.05, 0.014), kit.mat(s.paint === 'custom' ? N : I), { r: [0, a, 0] })); return o;
    } });
    if (s.boosters) list.push({ key: `boost:${s.r}:${s.stagesTop}`, y: 0, make: (kit) => { const b = boosterAt(s), o = new THREE.Group(); for (const d of [-1, 1]) { kit.add(o, lathe([[0, b.y0 + 0.02], [b.r * 0.9, b.y0 + 0.02], [b.r, b.y0 + 0.06], [b.r, b.y1], [b.r * 0.72, b.y1 + 0.17], [0.001, b.y1 + 0.34]], 32), kit.mat(P), { p: [d * b.x, 0, 0] }); kit.add(o, cyl(b.r * 1.02, b.r * 1.02, 0.09), kit.mat(I), { p: [d * b.x, b.y1 - 0.12, 0] }); kit.add(o, cyl(b.r * 0.85, b.r * 0.5, 0.12), kit.mat(N), { p: [d * b.x, 0.02, 0] }); kit.add(o, rbox(0.1, 0.05, 0.05, 0.01, 1), kit.mat(N), { p: [d * (s.r + 0.02), 0.62, 0] }); } return o; } });
    if (s.antenna) list.push({ key: `antenna:${s.type}`, y: s.height, make: (kit) => { const o = new THREE.Group(); kit.add(o, cyl(0.012, 0.008, 0.36, 10), kit.mat(P), { p: [0, 0.14, 0] }); kit.add(o, ball(0.035, 16), kit.mat(L, { emissive: L, glow: 0.7 }), { p: [0, 0.33, 0] }); for (const y of [0.12, 0.2]) kit.add(o, new THREE.TorusGeometry(0.07 - (y - 0.12) * 0.3, 0.008, 8, 28), kit.mat(P), { p: [0, y, 0], r: [Math.PI / 2, 0, 0] }); return o; } });
    if (s.plate) list.push({ key: `plate:${s.type}`, y: s.parts[1].y + 0.26, make: (kit) => { const o = new THREE.Group(), z = R(s.parts[1].y + 0.26) + 0.008; o.rotation.y = PLATE_A; kit.add(o, slab(0.3, 0.2, 0.03, 0.025, 0.006), kit.mat('#D8C9A2', { metal: 0.7, rough: 0.3 }), { p: [0, 0, z] }); [0.2, 0.16, 0.18].forEach((w, i) => kit.add(o, rbox(w, 0.014, 0.012, 0.004, 1), kit.mat(N), { p: [(w - 0.2) / 2, 0.05 - i * 0.05, z + 0.016] })); return o; } });
    return list;
  };
  const sync = (s: RocketSpec) => {
    const want = new Set<string>(); let order = 0;
    const put = (key: string, y: number, r: number, make: (kit: Kit) => THREE.Group) => {
      want.add(key); const old = live.get(key); if (old && !old.dead) { old.want = y; return; } if (old) { old.kit.dispose(); body.remove(old.o); live.delete(key); }
      const kit = new Kit(mobile), o = make(kit); body.add(o); live.set(key, { key, kit, o, grow: first ? 1 : 0, y: first ? y : y + 0.55, want: y, delay: first ? 0 : 0.4 + order++ * 0.05, dead: false, clack: first, r });
    };
    s.parts.forEach((p) => put(`${p.id}|${p.r}|${s.paint === 'simple' ? '' : s.paint}|${s.type === 'refonte' ? p.y.toFixed(2) : ''}|${p.kind === 'module' ? p.index : ''}`, p.y, p.r, (kit) => buildPart(p, s, kit)));
    extras(s).forEach((e) => put(e.key, e.y, s.r, e.make));
    live.forEach((l) => { if (!want.has(l.key)) l.dead = true; });
    flankKit = [...live.values()].find((l) => l.key.startsWith('flank') && !l.dead) ?? null; paintV = -1; first = false; shown = s.key;
  };
  let armOpen = 0, careGrow = 0, last = 0, lastH = 0; const rnd = rand(3);

  return {
    group,
    update: ({ m, t, dt, rig, reduced, lamp }) => {
      const s = spec(); if (s.key !== shown) { if (m < 0.05) first = true; if (first) { live.forEach((l) => { l.kit.dispose(); body.remove(l.o); }); live.clear(); } sync(s); if (first) first = false; }
      const k = sketch(); if (flankKit && k.v !== paintV) { paintV = k.v; if (paint) { paint.removeFromParent(); paint.geometry.dispose(); } const geo = strokesGeometry(flankSketch(s, k.k, 1.004, 0.014), 700, 6); geo.translate(0, -s.flankY, 0); paint = flankKit.kit.add(flankKit.o, geo, flankKit.kit.mat(N, { rough: 0.5 })); }
      stand.grow.value = m; scale = reduced ? s.scale : damp(scale, s.scale, 5, dt);
      live.forEach((l) => {
        if (l.dead) { l.grow = damp(l.grow, -0.05, 9, dt); l.y += dt * 0.6; if (l.grow <= 0) { l.kit.dispose(); body.remove(l.o); live.delete(l.key); return; } }
        else {
          l.delay -= dt; if (l.delay <= 0 || reduced) l.grow = Math.min(1, l.grow + (reduced ? 1 : dt * 1.7));
          const drop = l.grow > 0.55 ? l.want : l.want + 0.55; l.y = reduced ? l.want : l.grow >= 1 ? damp(l.y, l.want, 13, dt) : l.grow > 0.55 ? l.want + 0.55 * (1 - backOut(ramp(l.grow, 0.55, 1), 1.1)) : drop;
          // Le petit choc d'emboîtement, et sa vapeur.
          if (!l.clack && l.grow >= 0.86) { l.clack = true; if (!reduced && m > 0.9) for (let i = 0; i < 9; i++) { const a = rnd() * TAU, y = PAD_Y + l.want * scale; puffs.emit(Math.cos(a) * l.r * scale, y, Math.sin(a) * l.r * scale, Math.cos(a) * 0.9, 0.15, Math.sin(a) * 0.9, 0.55 + rnd() * 0.3, 0.05 + rnd() * 0.04); } }
        }
        l.o.position.y = l.y; l.kit.grow.value = Math.max(0, l.grow) * m; l.o.visible = l.grow * m > 0.01;
      });
      careGrow = reduced ? +s.arm : damp(careGrow, +s.arm, 6, dt); careKit.grow.value = careGrow * m; care.visible = careGrow > 0.02; const w = reduced ? 0 : Math.sin(t * 0.9) * 0.08; c1.rotation.z = 0.12 + w * 0.5; c2.rotation.z = 0.95 + w;

      /* Décollage : tout dépend du seul temps de vol. */
      const L0 = launch.t, on = L0 >= 0, ig = launch.hold, h = launch.height, open = armOpen = on ? Math.max(armOpen, smoother(ramp(L0, 0, 1))) : reduced ? 0 : damp(armOpen, 0, 3.2, dt);
      arms.forEach(({ a, f }, i) => { a.position.y = PAD_Y + s.height * f * scale; a.rotation.y = open * (1.75 + i * 0.12) - 0.02; a.scale.x = clamp((1.08 - s.r * scale - (s.boosters && i === 0 ? 0.3 : 0)) / 0.86, 0.4, 1); });
      const thrust = on && L0 > ig ? smooth(ramp(L0 - ig, 0, 0.8)) : 0, shake = thrust * (1 - ramp(h, 2, 14)) * 0.012;
      body.position.set(Math.sin(t * 71) * shake, PAD_Y + Math.sin(t * 53) * shake, 0); body.scale.setScalar(scale); body.rotation.y = on ? 0 : 0;
      pad.position.y = -h; pad.visible = h < 12;
      const nose = on ? smoother(ramp(L0 - ig, 5.2, 6.4)) : 0; halves.forEach((o) => { o.position.x = o.userData.d * nose * 1.1; o.rotation.z = -o.userData.d * nose * 1.2; o.position.y = -nose * 0.1; });
      flame.visible = thrust > 0.01; const fm = flame.material as THREE.ShaderMaterial; fm.uniforms.uT.value = t; fm.uniforms.uP.value = thrust; flame.scale.set(s.r * 0.72, Math.min(0.6 + thrust * 1.5 + Math.sin(t * 40) * 0.08, 0.22 + h / scale), s.r * 0.72); flame.position.y = 0.05; flame.rotation.set(0, 0, 0);
      if (thrust > 0) { lamp('#FFC9A0', thrust * 9 * (1 - ramp(h, 6, 20)), [0, PAD_Y - 0.15, 0.5], 6); if (h < 7 && t - last > (mobile ? 0.05 : 0.028)) { last = t; for (let i = 0; i < 2; i++) { const a = rnd() * TAU, v = 1.4 + rnd() * 2.4; puffs.emit(Math.cos(a) * 0.4, FLOOR + 0.2 - h, Math.sin(a) * 0.4, Math.cos(a) * v, 0.2 + rnd() * 0.5, Math.sin(a) * v, 1.6 + rnd() * 1.4, 0.13 + rnd() * 0.2); } } }
      puffs.update(dt, h - lastH > 0 ? h - lastH : 0); lastH = h;
      rig.bones[1].makeScale(scale, scale, scale).setPosition(0, PAD_Y, 0); rig.rs = 0.75 + scale * 0.3;
    },
    dispose: () => { stand.dispose(); careKit.dispose(); live.forEach((l) => l.kit.dispose()); puffs.dispose(); flame.geometry.dispose(); (flame.material as THREE.Material).dispose(); },
  };
}
