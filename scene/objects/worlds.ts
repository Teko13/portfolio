import * as THREE from 'three';
import type { Project } from '@/config/content';
import { clamp, damp, rand, ramp, smooth, smoother, TAU, type V3 } from '../lib/strokes';
import { ball, cyl, extrude, HUE, Kit, lathe, mixP, outline, rbox, slab, strokesGeometry, tube, type Ctx, type SceneObject } from '../lib/matter';
import { anchors, cues, input, spin } from '../lib/runtime';
import { FIGURES, GEM, KNOT, NET, PAD_BTN, PAD_OUT, PASSION_AT, PASSION_R, PLANETS, SAT, SPIRAL, STACK, MAX_SKILLS, skillSlot, starSlots, type Figure } from '../shapes/worlds';
import { placeSketch, type Sketch } from '../shapes/sketch';

const P = HUE.porcelain, N = HUE.navy, I = HUE.indigo, S = HUE.shade, L = HUE.lilac;
const wrap = (kit: Kit, group: THREE.Group, update: (c: Ctx) => void, more?: () => void): SceneObject => ({ group, update: (c) => { kit.grow.value = c.m; update(c); }, dispose: () => { kit.dispose(); more?.(); } });
const tmp = new THREE.Vector3(), inv = new THREE.Matrix4(), ray = new THREE.Ray();

/* ---------- Centauri : une idée passe de modèle en modèle ---------- */
export function createCentauri(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group();
  const star = kit.add(g, ball(0.3, 40), kit.mat('#FFFFFF', { emissive: '#6E93FF', glow: 1.6, rough: 0.5 })); star.castShadow = false;
  const tint = ['#4F7BFF', '#DCE6FF', '#2744B8', '#8DA9FF', '#FFFFFF'];
  const worlds = PLANETS.map((p, i) => {
    const o = new THREE.Group(); g.add(o); const body = kit.add(o, ball(p.size, 32), kit.mat(tint[i], { rough: 0.55 }));
    if (i === 3) kit.add(o, new THREE.TorusGeometry(p.size * 1.55, 0.012, 8, 60), kit.mat('#8FB0FF'), { r: [1.25, 0.3, 0] });
    // Ce que l'impulsion fait naître : du texte, une image, du son, en matières abstraites.
    const born = new THREE.Group(), kind = i % 3; born.position.y = p.size + 0.16; o.add(born);
    if (kind === 0) for (let k = 0; k < 4; k++) kit.add(born, rbox([0.46, 0.34, 0.42, 0.24][k], 0.04, 0.03, 0.02), kit.mat('#FFFFFF', { emissive: '#A9C0FF', glow: 0.5 }), { p: [([0.46, 0.34, 0.42, 0.24][k] - 0.46) / 2, 0.3 - k * 0.085, 0] });
    if (kind === 1) for (let k = 0; k < 16; k++) { const a = k % 4, b = Math.floor(k / 4), h = 0.04 + ((k * 7) % 5) * 0.03; kit.add(born, rbox(0.092, 0.092, h, 0.014, 1), kit.mat(['#4F7BFF', '#FFFFFF', '#1E3BB0', '#A9C0FF'][(a * 3 + b * 5) % 4], { emissive: '#2F55D8', glow: 0.3 }), { p: [(a - 1.5) * 0.1, b * 0.1 + 0.04, h / 2] }); }
    if (kind === 2) for (let k = 0; k < 9; k++) kit.add(born, rbox(0.032, 0.32, 0.032, 0.016), kit.mat('#8FB0FF', { emissive: '#5A84FF', glow: 0.7 }), { p: [(k - 4) * 0.055, 0.16, 0] });
    return { o, body, born, p, a: p.phase, lit: 0 };
  });
  const spark = kit.add(g, ball(0.055, 16), kit.mat('#FFFFFF', { emissive: '#FFFFFF', glow: 2 })); spark.castShadow = false;
  let start = -99, seen = 0, wasDown = false, autoDone = false; const sphere = new THREE.Sphere(), A = new THREE.Vector3(), B = new THREE.Vector3();
  return wrap(kit, g, ({ t, m, g: k, reduced, rig, ray: world, dt, lamp }) => {
    if (m <= 0) autoDone = false; else if (k > 0.25 && !autoDone) { autoDone = true; start = t; }
    if (cues.pulse !== seen) { seen = cues.pulse; start = t; }
    ray.copy(world).applyMatrix4(inv.copy(rig.root).invert());
    worlds.forEach((w) => { if (!reduced) w.a += dt * w.p.speed * 0.5; w.o.position.set(Math.cos(w.a) * w.p.r, 0, Math.sin(w.a) * w.p.r); w.body.rotation.y = t * 0.4; });
    if (input.down && !wasDown && input.zone === 'work') for (const w of worlds) { sphere.set(w.o.position, w.p.size + 0.16); if (ray.intersectsSphere(sphere)) { start = t; break; } }
    wasDown = input.down;
    const hop = 0.62, e = reduced ? 99 : (t - start) / hop, i = Math.floor(e), f = smoother(e - i);
    spark.visible = e >= 0 && i < worlds.length && m > 0.9;
    if (spark.visible) { A.copy(i === 0 ? tmp.set(0, 0, 0) : worlds[i - 1].o.position); B.copy(worlds[i].o.position); spark.position.lerpVectors(A, B, f); spark.position.y = Math.sin(f * Math.PI) * 0.55; }
    worlds.forEach((w, j) => { const on = reduced ? 1 : e > j + 0.95 && e < 14 ? 1 : 0; w.lit = damp(w.lit, on, 7, dt); w.born.visible = w.lit > 0.01; w.born.scale.setScalar(Math.max(0.001, w.lit)); if (j % 3 === 2) w.born.children.forEach((c, q) => { c.scale.y = 0.25 + 0.75 * Math.abs(Math.sin(t * 3.1 + q * 0.9)) * (1 - Math.abs(q - 4) / 7); }); w.born.rotation.y = Math.sin(t * 0.7 + j) * 0.25; w.body.scale.setScalar(1 + 0.14 * Math.exp(-((e - j - 1) ** 2) * 6)); });
    star.scale.setScalar(m * (1 + 0.02 * Math.sin(t * 2))); lamp('#7FA0FF', 14 * m, [0, 0, 0], 14);
  });
}

/* ---------- Monde par défaut, pour tout nouveau projet ---------- */
export function createGeneric(mobile: boolean, { world: w, items = [] }: Project, chosen: () => number): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), core = new THREE.Group(), o = w.object ?? 'knot'; g.add(core);
  const cards = o === 'spiral' ? SPIRAL(items.length) : [], loads: THREE.Texture[] = [], faces: { plane: THREE.Mesh; k: number }[] = []; let gone = false;
  if (o === 'stack') STACK.forEach(({ h, y, r }, i) => kit.add(core, rbox(h * 2, 0.36, h * 2, 0.03), kit.mat([P, w.accent, N][i]), { p: [0, y, 0], r: [0, -r, 0] }));
  else if (o === 'gem') kit.add(core, new THREE.OctahedronGeometry(GEM - 0.01, 0), kit.mat(w.accent, { flat: true }));
  else if (o === 'knot') { const c = new THREE.CatmullRomCurve3(Array.from({ length: 90 }, (_, i) => new THREE.Vector3(...KNOT((i / 90) * TAU))), true); kit.add(core, new THREE.TubeGeometry(c, 220, 0.11, 16, true), kit.mat(w.accent)); }
  // Chaque écran porte la vraie capture du projet ; tant qu'elle n'est pas là, il reste en porcelaine.
  cards.forEach(({ a, y, w: cw, h, R }, i) => {
    const q = new THREE.Group(); q.rotation.y = a; q.position.set(Math.sin(a) * R, y, Math.cos(a) * R); core.add(q); kit.add(q, rbox(cw, h, 0.035, 0.012), kit.mat(i % 2 ? N : P), { p: [0, 0, -0.012] });
    const src = items[i]?.image; if (!src) return; const face = new THREE.MeshBasicMaterial({ toneMapped: false }), plane = new THREE.Mesh(new THREE.PlaneGeometry(cw - 0.03, h - 0.03), face); plane.position.z = 0.009; plane.visible = false; q.add(plane); faces.push({ plane, k: 0 });
    new THREE.TextureLoader().load(`/_next/image?url=${encodeURIComponent(src)}&w=${mobile ? 384 : 640}&q=75`, (t) => { if (gone) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const im = t.image as { width: number; height: number }, want = (cw - 0.03) / (h - 0.03), has = im.width / im.height; if (has > want) t.repeat.x = want / has; else { t.repeat.y = has / want; t.offset.y = 1 - t.repeat.y; } face.map = t; face.transparent = true; face.opacity = 0; face.needsUpdate = true; plane.visible = true; loads.push(t); }, undefined, () => {});
  });
  kit.add(g, cyl(1.3, 1.26, 0.07, 64), kit.mat(P), { p: [0, -1.29, 0] }); let seen = cues.twirl, a = 0;
  return wrap(kit, g, ({ t, dt, reduced, m, rig }) => {
    if (cues.twirl !== seen) { seen = cues.twirl; if (m > 0 && !cards.length) spin.vy = 7; }
    if (cards.length) {
      // L'écran choisi vient en face, par le chemin le plus court.
      const c = cards[Math.min(cards.length - 1, chosen())], d = Math.atan2(Math.sin(-c.a - a), Math.cos(-c.a - a)); a = reduced ? -c.a : a + d * (1 - Math.exp(-4.2 * dt)); core.rotation.y = a; core.position.y = reduced ? 0 : Math.sin(t * 0.8) * 0.015;
      faces.forEach((f) => { const mat = f.plane.material as THREE.MeshBasicMaterial; if (mat.map) { f.k = reduced ? 1 : damp(f.k, 1, 5, dt); mat.opacity = f.k * smooth(ramp(m, 0.7, 1)); } });
    } else core.rotation.set(reduced ? 0.25 : Math.sin(t * 0.4) * 0.22, reduced ? 0.4 : t * 0.35, 0);
    core.updateMatrix(); rig.bones[2].copy(core.matrix);
  }, () => { gone = true; loads.forEach((t) => t.dispose()); faces.forEach((f) => { f.plane.geometry.dispose(); (f.plane.material as THREE.Material).dispose(); }); });
}

/* ---------- Profil : manette, planète, réseau ---------- */
export function createPassions(mobile: boolean, sketch: () => { k: Sketch; v: number }): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), pad = new THREE.Group(), planet = new THREE.Group(), net = new THREE.Group(); g.add(pad, planet, net);
  kit.add(pad, extrude(outline(PAD_OUT), 0.24, 0.05, 4), kit.mat(P)); kit.add(pad, rbox(0.2, 0.065, 0.05, 0.02), kit.mat(N), { p: [-0.42, 0.03, 0.125] }); kit.add(pad, rbox(0.065, 0.2, 0.05, 0.02), kit.mat(N), { p: [-0.42, 0.03, 0.125] });
  const btn = PAD_BTN.map((p, i) => kit.add(pad, cyl(0.05, 0.045, 0.07, 24), kit.mat([I, N, N, L][i]), { p: [p[0], p[1], 0.14], r: [Math.PI / 2, 0, 0] })); for (const x of [-0.17, 0.17]) { kit.add(pad, cyl(0.075, 0.085, 0.09, 28), kit.mat(N), { p: [x, -0.06, 0.15], r: [Math.PI / 2, 0, 0] }); }
  kit.add(planet, ball(0.35, 40), kit.mat(I, { rough: 0.45 })); for (const [y, rr] of [[0.1, 0.337], [-0.12, 0.331]]) kit.add(planet, new THREE.TorusGeometry(rr, 0.018, 8, 60), kit.mat(L), { p: [0, y, 0], r: [Math.PI / 2, 0, 0] });
  kit.add(planet, lathe([[0.5, -0.008], [0.69, -0.008], [0.69, 0.008], [0.5, 0.008], [0.5, -0.008]], 80), kit.mat(S, { double: true }));
  const nodes = NET.flat().map((p, i) => kit.add(net, ball(0.052, 18), kit.mat(i < 3 ? N : i < 7 ? I : N), { p }));
  // Le réseau apprend à refaire le dessin du visiteur, de plus en plus juste.
  const COUNT = 110, dots = new THREE.InstancedMesh(ball(0.015, 8), kit.mat(I), COUNT); dots.frustumCulled = false; net.add(dots); const target: V3[] = [], noise: V3[] = []; const rnd = rand(7); for (let i = 0; i < COUNT; i++) noise.push([(rnd() - 0.5) * 0.9, (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 0.5]);
  let ver = -1, learn = 0, seenJump = 0, seenTilt = 0, press = 0, hop = 9, tilt = 0.42, was = false; const M = new THREE.Matrix4(), sph = new THREE.Sphere();
  const retarget = (k: Sketch) => { const pts = placeSketch(k, 0.74, 0, 0.78).flatMap((s) => s.pts), seg: number[] = [0]; for (let i = 1; i < pts.length; i++) seg.push(seg[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const tot = seg[seg.length - 1] || 1; let j = 0; for (let i = 0; i < COUNT; i++) { const u = (i / (COUNT - 1)) * tot; while (j < seg.length - 2 && seg[j + 1] < u) j++; const f = clamp((u - seg[j]) / (seg[j + 1] - seg[j] || 1)); target[i] = pts.length > 1 ? mixP(pts[j], pts[j + 1], f) : pts[0]; } };
  return wrap(kit, g, ({ t, dt, m, rig, reduced, mobile: mob, ray: world }) => {
    const { k, v } = sketch(); if (v !== ver) { ver = v; retarget(k); learn = 0; }
    const R = PASSION_R(mob), a0 = (reduced ? 0 : Math.sin(t * 0.22) * 0.09) + spin.yaw * 0.7; ray.copy(world).applyMatrix4(inv.copy(rig.root).invert());
    if (cues.jump !== seenJump) { seenJump = cues.jump; hop = 0; press = 1; } if (cues.tilt !== seenTilt) { seenTilt = cues.tilt; tilt += 0.7; }
    if (input.down && !was && input.zone === 'about' && m > 0.8) { sph.set(pad.position, 0.6); if (ray.intersectsSphere(sph)) { hop = 0; press = 1; } } was = input.down;
    hop += dt; press = damp(press, 0, 6, dt); btn[0].position.z = 0.14 - press * 0.045; btn[2].position.z = 0.14 - press * 0.03;
    [pad, planet, net].forEach((o, i) => { const a = PASSION_AT[i] - a0, j = i === 0 ? 0 : Math.max(0, Math.sin(clamp((hop - i * 0.12) / 0.7) * Math.PI)) * 0.55; o.position.set(Math.cos(a) * R, [0.02, 0.06, 0.02][i] + j + (reduced ? 0 : Math.sin(t * 0.9 + i * 2) * 0.03) - press * (i === 0 ? 0.04 : 0), Math.sin(a) * R); o.scale.setScalar((mob ? 0.8 : 1) * [1, 0.88, 1][i]); });
    pad.rotation.set(-0.35 - press * 0.1, 0.25, 0.08); tilt = damp(tilt, 0.42, 0.5, dt); planet.rotation.set(0.32 + spin.pitch, 0, tilt + spin.yaw * 0.25); net.rotation.set(-0.15, Math.sin(t * 0.4) * (reduced ? 0 : 0.15), 0);
    [pad, planet, net].forEach((o, i) => { o.updateMatrix(); rig.bones[i + 1].copy(o.matrix); });
    // Un cycle d'apprentissage : tâtonnements, puis le trait juste, puis on recommence.
    learn = reduced ? 1 : m > 0.5 ? learn + dt / 7 : 0; const c = reduced ? 1 : learn % 1.35, err = c < 0.55 ? (1 - smooth(c / 0.55)) ** 1.6 : ramp(c, 1.22, 1.35) ** 2;
    for (let i = 0; i < COUNT; i++) { const w = err * (0.6 + 0.4 * Math.sin(t * 5 + i * 2.3)); M.makeScale(m, m, m); M.setPosition(target[i][0] + noise[i][0] * w, target[i][1] + noise[i][1] * w, noise[i][2] * w); dots.setMatrixAt(i, M); } dots.instanceMatrix.needsUpdate = true;
    nodes.forEach((o, i) => o.scale.setScalar(1 + 0.35 * Math.max(0, Math.sin(t * 6 - (i < 3 ? 0 : i < 7 ? 1.2 : 2.4) * 1.4)) * (reduced ? 0 : 0.6)));
  }, () => dots.dispose());
}

/* ---------- Trajectoire : deux étapes ---------- */
export function createPath(mobile: boolean, nodes: V3[], ids: string[], px: (v: THREE.Vector3) => { x: number; y: number }): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), marks = nodes.map((p, i) => kit.add(g, ball(0.085), kit.mat(i ? I : N), { p }));
  return wrap(kit, g, ({ m, g: k, t, reduced }) => marks.forEach((o, i) => { const on = smooth(ramp(k, i * 0.35, i * 0.35 + 0.3)); o.scale.setScalar(Math.max(0.001, on * m * (1 + (reduced ? 0 : 0.05 * Math.sin(t * 2 + i))))); const q = px(tmp.set(...nodes[i]).applyMatrix4(g.matrixWorld)); anchors.set(ids[i], { ...q, o: on * m }); }));
}

/* ---------- Constellations ---------- */
export function createSkills(mobile: boolean, skills: { slug: string; figure: Figure; stars: { name: string }[] }[], active: () => number, px: (v: THREE.Vector3) => { x: number; y: number }): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), named = kit.mat('#FFFFFF', { emissive: '#C9C2FF', glow: 0.9 }), dim = kit.mat('#A79BEA', { emissive: '#A79BEA', glow: 0.35 });
  const groups = skills.slice(0, MAX_SKILLS).map((s, i) => { const o = new THREE.Group(), f = FIGURES[s.figure], at = starSlots(s.figure); g.add(o); const stars = s.stars.slice(0, at.length).map((st, j) => ({ o: kit.add(o, ball(0.036, 16), named, { p: at[j] }), key: `${s.slug}:${st.name}`, p: at[j] })); f.dots.forEach((p) => kit.add(o, ball(0.014, 10), dim, { p })); o.traverse((c) => { c.castShadow = false; }); return { o, stars, slot: skillSlot(i, mobile, skills.length), k: 0 }; });
  return wrap(kit, g, ({ m, t, dt, rig, reduced }) => {
    const now = active();
    groups.forEach((q, i) => {
      q.k = reduced ? +(i === now) : damp(q.k, i === now ? 1 : 0, 5, dt); const s = (mobile ? 0.84 : 0.88) + q.k * 0.24, drift = reduced ? 0 : Math.sin(t * 0.5 + i * 1.4) * 0.025;
      q.o.position.set(q.slot[0] * (1 - q.k * 0.16), q.slot[1] * (1 - q.k * 0.2) + drift, q.k * 0.8 - 0.15); q.o.rotation.set(Math.sin(t * 0.3 + i) * 0.05 * (reduced ? 0 : 1) + spin.pitch * 0.5, Math.sin(t * 0.37 + i * 2) * 0.12 * (reduced ? 0 : 1) + clamp(spin.yaw, -0.7, 0.7), 0); q.o.scale.setScalar(s); q.o.updateMatrix(); q.o.matrixWorld.multiplyMatrices(g.matrix, q.o.matrix); rig.bones[i + 1].copy(q.o.matrix);
      q.stars.forEach((st, j) => { const tw = 1 + (reduced ? 0 : 0.18 * Math.sin(t * 2.2 + j * 1.9 + i)); st.o.scale.setScalar(Math.max(0.001, m * tw * (0.8 + q.k * 0.5))); const a = px(tmp.set(...st.p).applyMatrix4(q.o.matrixWorld)); anchors.set(st.key, { ...a, o: m * q.k }); });
    });
  });
}

/* ---------- Le dessin, déplié en satellite ---------- */
export function createSatellite(mobile: boolean, sketch: () => { k: Sketch; v: number }): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), body = new THREE.Group(), wings: THREE.Group[] = []; g.add(body); let ver = -1, geo: THREE.BufferGeometry | null = null;
  for (const d of [-1, 1]) { const w = new THREE.Group(), { panel } = SAT; kit.add(w, slab(panel.w, panel.h, 0.03, 0.02, 0.006), kit.mat(I, { rough: 0.2 })); for (let i = 0; i < 3; i++) kit.add(w, rbox(panel.w / 3 - 0.05, panel.h - 0.06, 0.012, 0.004, 1), kit.mat(N, { rough: 0.12 }), { p: [(i - 1) * (panel.w / 3), 0, 0.014] }); kit.add(w, rbox(0.34, 0.03, 0.03, 0.01), kit.mat(S), { p: [-d * (panel.w / 2 + 0.1), 0, -0.01] }); g.add(w); w.userData.d = d; wings.push(w); }
  return wrap(kit, g, ({ g: k }) => {
    const s = sketch(); if (s.v !== ver) { ver = s.v; geo?.dispose(); body.clear(); geo = strokesGeometry(placeSketch(s.k, SAT.size, 0, 0, 0, 0.036), 900, 8); kit.add(body, geo, kit.mat(P, { rough: 0.25, emissive: '#8E86D8', glow: 0.18 })); const x0 = Math.max(0.3, (s.k.w * SAT.size) / 2 + 0.12); wings.forEach((w) => { w.position.x = w.userData.d * (x0 + SAT.panel.w / 2 + 0.1); }); }
    void k;
  });
}
