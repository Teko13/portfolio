import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { backOut, clamp, damp, lerp, ramp, rect, smooth, smoother, TAU, type V3 } from '../lib/strokes';
import { ball, cyl, extrude, Kit, lathe, morph, outline, rbox, slab, strokesGeometry, type Ctx, type SceneObject } from '../lib/matter';
import type { Rig } from '../lib/line';
import { cues, input } from '../lib/runtime';
import { AERO, aeroFront, BADGE, CRANE, DOC, HUBLOT, LAYER, lensRing, LIP, motif, PHONE, ribbonAt, SCAN, SKINS, squircle, STARS, STONES, templeOutline, TOWER, wakeAt, WAVE, WEAR } from '../shapes/projects';
import { side } from '../shapes/worlds';

/** Les volumes et le geste de chaque projet. Les tracés sont dans scene/shapes/projects.ts. */
const wrap = (kit: Kit, group: THREE.Group, update: (c: Ctx) => void, more?: () => void): SceneObject => ({ group, update: (c) => { kit.grow.value = c.m; update(c); }, dispose: () => { kit.dispose(); more?.(); } });
const inv = new THREE.Matrix4(), ray = new THREE.Ray(), ball0 = new THREE.Sphere();
/** Un vrai toucher (pas un glissé, pas un défilement) sur l'objet. */
function toucher(center: V3, radius: number) {
  let seen = input.tap;
  return (r: Rig, world: THREE.Ray) => { if (input.tap === seen) return false; seen = input.tap; if (input.zone !== 'work') return false; ray.copy(world).applyMatrix4(inv.copy(r.root).invert()); ball0.center.set(...center); ball0.radius = radius; return ray.intersectsSphere(ball0); };
}
const holed = (pts: V3[], holes: V3[][], d: number, bevel: number, seg = 3) => { const s = outline(pts); holes.forEach((h) => s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))))); return extrude(s, d, bevel, seg); };

/* ---------- Aero Vision : tout est là, rien ne dépasse ---------- */
export function createAero(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), front = new THREE.Group(), glass = new THREE.Group(); g.add(front, glass);
  const black = kit.mat('#1B1B1E', { rough: 0.42, coat: 0.35 }), metal = kit.mat('#B9BDC6', { rough: 0.22, metal: 0.9 });
  const hole = (s: number) => lensRing(s).slice(0, -1);
  kit.add(front, holed(aeroFront().slice(0, -1), [hole(1), hole(-1)], 0.095, 0.022, 4), black);
  const lens = kit.mat('#8FA3B8', { rough: 0.04, opacity: 0.3 });
  for (const s of [-1, 1]) { const l = kit.add(glass, holed(lensRing(s, -0.012).slice(0, -1), [], 0.03, 0.008), lens); l.renderOrder = 3; }
  // Chaque branche emporte sa charnière ; ses composants sortent un peu plus loin.
  const profile = new THREE.Shape(); templeOutline().forEach(([d, y], i) => (i ? profile.lineTo(d, y) : profile.moveTo(d, y)));
  const arms = [-1, 1].map((s) => {
    const arm = new THREE.Group(), parts = new THREE.Group(); g.add(arm, parts);
    const geo = extrude(profile, 0.075, 0.02, 3); geo.rotateY(Math.PI / 2); kit.add(arm, geo, black, { p: [s * AERO.x, 0, -0.04] });
    kit.add(arm, cyl(0.024, 0.024, 0.13, 16), metal, { p: [s * (AERO.x - 0.05), AERO.y + 0.13, -0.05] });
    const at = (dy: number, z: number): V3 => [s * AERO.x, AERO.y + 0.13 + dy, z];
    kit.add(parts, rbox(0.05, 0.095, 0.4, 0.02), kit.mat('#D08A46', { rough: 0.35, metal: 0.4 }), { p: at(0, -0.72) });
    kit.add(parts, rbox(0.022, 0.1, 0.34, 0.01), kit.mat('#2F6A5B', { rough: 0.5 }), { p: at(0.3, -0.42) });
    for (let i = 0; i < 3; i++) kit.add(parts, rbox(0.03, 0.05, 0.06, 0.008), kit.mat('#23252C'), { p: [s * (AERO.x + 0.02), AERO.y + 0.43, -0.32 - i * 0.1] });
    kit.add(parts, cyl(0.06, 0.06, 0.04, 28), metal, { p: at(-0.3, -0.6), r: [0, 0, Math.PI / 2] }); kit.add(parts, cyl(0.036, 0.036, 0.05, 20), kit.mat('#23252C'), { p: at(-0.3, -0.6), r: [0, 0, Math.PI / 2] });
    return { s, arm, parts };
  });
  let open = 0, want = 0, seen = cues.twirl, since = 0, auto = 0; const touch = toucher([0, AERO.y, -0.3], 1.35);
  return wrap(kit, g, ({ m, g: k, dt, t, rig, ray: w, reduced }) => {
    const hit = touch(rig, w), click = cues.twirl !== seen; seen = cues.twirl;
    if (m <= 0) { want = 0; open = 0; auto = 0; } else if (click || hit) { want = want > 0.5 ? 0 : 1; auto = 2; } else if (auto === 0 && k > 0.3) { auto = 1; want = 1; since = t; } else if (auto === 1 && t - since > 5.5) { auto = 2; want = 0; }
    open = reduced ? want : damp(open, want, 3.1, dt); const e = smooth(open), b = reduced ? 0 : Math.sin(t * 0.8) * 0.02;
    front.position.set(0, b, 0.28 * e); glass.position.set(0, b * 1.4, 0.72 * e); front.updateMatrix(); glass.updateMatrix(); rig.bones[2].copy(front.matrix); rig.bones[3].copy(glass.matrix);
    arms.forEach(({ s, arm, parts }, i) => { arm.position.set(s * 0.24 * e, b, -0.2 * e); arm.updateMatrix(); rig.bones[4 + i].copy(arm.matrix); parts.position.set(s * 0.1 * e, b, 0); parts.visible = e > 0.04; parts.children.forEach((c, q) => { const p = c.userData.y ??= c.position.y; c.position.y = lerp(AERO.y + 0.13, p, smooth(ramp(e, 0.05, 0.9))); c.scale.setScalar(Math.max(0.001, smooth(ramp(e, 0.04 + q * 0.02, 0.4)))); }); });
  });
}

/* ---------- MUE : on change de coque, le téléphone reste ---------- */
const SKIN_HUE: Record<(typeof SKINS)[number], [string, string]> = { onde: ['#1F3FD6', '#4F6BF0'], zeste: ['#FF6A1A', '#FFB23E'], strate: ['#B5472F', '#F0CFA5'], ecaille: ['#0F5A4C', '#2B8C76'], galet: ['#ECE8DF', '#2B2B2B'], nuit: ['#17181D', '#B9FFD0'] };
function paintSkin(c: CanvasRenderingContext2D, W: number, H: number, i: number) {
  const id = SKINS[i], [base, second] = SKIN_HUE[id], { w, h } = PHONE, X = (x: number) => (x / w + 0.5) * W, Y = (y: number) => (0.5 - y / h) * H, u = W / w;
  const path = (p: [number, number][]) => { c.beginPath(); p.forEach(([x, y], j) => (j ? c.lineTo(X(x), Y(y)) : c.moveTo(X(x), Y(y)))); };
  c.fillStyle = base; c.fillRect(0, 0, W, H); c.lineJoin = c.lineCap = 'round';
  if (id === 'onde') for (let k = -9; k <= 9; k += 0.46) { const p = Array.from({ length: 70 }, (_, j): [number, number] => { const y = -1.15 + (j / 69) * 2.3; return [WAVE(y, k), y]; }); path(p); c.strokeStyle = '#1530AE'; c.lineWidth = u * 0.021; c.stroke(); path(p.map(([x, y]) => [x + 0.02, y])); c.strokeStyle = second; c.lineWidth = u * 0.011; c.stroke(); }
  if (id === 'zeste') { const o: [number, number] = [0.06, -0.94]; for (let j = 0; j < 7; j++) for (const [q0, q1] of [[0.2, 0.74], [0.82, 1.38], [1.46, 2.2]]) { const a = 0.42 + j * 0.385 + 0.03, b = a + 0.325, p: [number, number][] = []; for (let s = 0; s <= 8; s++) p.push([o[0] + Math.cos(a + ((b - a) * s) / 8) * q1, o[1] + Math.sin(a + ((b - a) * s) / 8) * q1]); for (let s = 8; s >= 0; s--) p.push([o[0] + Math.cos(a + ((b - a) * s) / 8) * q0, o[1] + Math.sin(a + ((b - a) * s) / 8) * q0]); path(p); c.closePath(); c.fillStyle = j % 2 ? '#FF8A2E' : '#FF9A3A'; c.fill(); c.strokeStyle = second; c.lineWidth = u * 0.012; c.stroke(); } }
  if (id === 'strate') ['#C75D3C', '#D98355', '#E7AB7C', '#F0CFA5', '#B5472F'].forEach((hue, k) => { const p: [number, number][] = [[-0.6, 1.2]]; for (let x = -0.6; x <= 0.6; x += 0.03) p.push([x, k === 4 ? 1.3 : LAYER(x, k)]); p.push([0.6, 1.2]); if (k < 4) { path(p); c.closePath(); c.fillStyle = hue; c.fill(); } });
  if (id === 'ecaille') for (let j = 11; j >= -1; j--) for (let q = -4; q <= 4; q++) { const x = q * 0.25 + (((j % 2) + 2) % 2) * 0.125, y = -0.86 + j * 0.2, gr = c.createLinearGradient(0, Y(y + 0.13), 0, Y(y - 0.1)); gr.addColorStop(0, '#2B8C76'); gr.addColorStop(1, '#0B463B'); c.beginPath(); c.ellipse(X(x), Y(y), u * 0.125, u * 0.13, 0, 0, TAU); c.fillStyle = gr; c.fill(); }
  if (id === 'galet') STONES.forEach((s) => { path(s.pts); c.closePath(); c.fillStyle = ['#2B2B2B', '#D9674A', '#7D93A8', '#C9A66B'][s.hue]; c.fill(); });
  if (id === 'nuit') { path(STARS); c.strokeStyle = 'rgba(185,255,208,.55)'; c.lineWidth = u * 0.008; c.stroke(); STARS.forEach(([x, y], j) => { c.beginPath(); c.arc(X(x), Y(y), u * (0.014 + (j % 3) * 0.006), 0, TAU); c.fillStyle = second; c.fill(); }); for (let j = 0; j < 60; j++) { c.beginPath(); c.arc(((j * 137) % 100) / 100 * W, ((j * 61 + 17) % 100) / 100 * H, u * 0.004, 0, TAU); c.fillStyle = 'rgba(185,255,208,.5)'; c.fill(); } }
}
export function createMue(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), all = new THREE.Group(), body = new THREE.Group(); g.add(all); all.add(body);
  const { w, h, r, y, z, cam } = PHONE, dark = kit.mat('#1A1B20', { rough: 0.35 }), W = mobile ? 256 : 512, H = Math.round((W * h) / w);
  kit.add(body, slab(w - 0.05, h - 0.05, 0.2, r - 0.02, 0.02), dark, { p: [0, y, -0.035] }); kit.add(body, slab(w - 0.12, h - 0.12, 0.012, r - 0.04, 0.004), kit.mat('#05060A', { rough: 0.08 }), { p: [0, y, -0.138] });
  const bump = new THREE.Group(); bump.position.set(cam.x, y + cam.y, 0); body.add(bump); kit.add(bump, slab(cam.w * 2 - 0.04, cam.h * 2 - 0.04, 0.1, 0.12, 0.018), kit.mat('#24262D', { rough: 0.4 }), { p: [0, 0, 0.1] });
  for (const [x, yy, q] of [[-0.135, 0.06, 0.082], [0.045, -0.055, 0.082], [0.175, 0.09, 0.05]] as const) { kit.add(bump, cyl(q, q, 0.05, 32), kit.mat('#0B0C10', { rough: 0.2 }), { p: [x, yy, 0.155], r: [Math.PI / 2, 0, 0] }); kit.add(bump, cyl(q * 0.55, q * 0.55, 0.012, 24), kit.mat('#2C3A66', { rough: 0.05 }), { p: [x, yy, 0.182], r: [Math.PI / 2, 0, 0] }); }
  // Deux coques se relaient : celle qui part, celle qui arrive.
  const uv = (geo: THREE.BufferGeometry) => { const p = geo.attributes.position, a = geo.attributes.uv; for (let i = 0; i < p.count; i++) a.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return geo; };
  const maps = new Map<number, THREE.Texture>(), mapOf = (i: number) => { let q = maps.get(i); if (!q) maps.set(i, (q = kit.texture(W, H, (c) => paintSkin(c, W, H, i)))); return q; };
  const shells = [0, 1].map(() => { const sub = kit.sub(), o = new THREE.Group(); all.add(o); const mesh = sub.add(o, uv(holed(rect(0, 0, w, h, 0, r, 14).slice(0, -1), [rect(cam.x, cam.y, cam.w * 2, cam.h * 2, 0, 0.13, 10).slice(0, -1).reverse()], 0.24, 0.035, 5)), sub.mat('#FFFFFF', { map: mapOf(0), rough: 0.5, coat: 0.25 }), { p: [0, y, 0.005] }); return { sub, o, mesh }; });
  const dress = (s: (typeof shells)[number], i: number) => { s.mesh.material = [s.sub.mat('#FFFFFF', { map: mapOf(i), rough: i === 3 ? 0.28 : 0.52, coat: i === 3 ? 0.9 : 0.25 }), s.sub.mat(SKIN_HUE[SKINS[i]][0], { rough: 0.5, coat: 0.25 })]; };
  shells.forEach((s) => dress(s, 0));
  let now = 0, k0 = 0, skin = cues.look.mue; const touch = toucher([0, y, 0], 1.1);
  return wrap(kit, g, ({ m, g: k, dt, t, rig, ray: ww, reduced }) => {
    if (m > 0.6 && touch(rig, ww)) cues.look.mue++; else if (m <= 0) touch(rig, ww);
    if (m <= 0) { cues.look.mue = skin = 0; dress(shells[now], 0); k0 = 0; }
    const want = cues.look.mue % SKINS.length; if (cues.look.mue !== skin) { skin = cues.look.mue; now = 1 - now; dress(shells[now], want); k0 = 0; }
    // La première coque arrive avec le défilement, les suivantes au toucher.
    k0 = reduced ? 1 : clamp(k0 + dt / 1.05); const first = skin === 0 ? Math.min(k0, ramp(k, 0.02, 0.45)) : k0;
    shells.forEach((s, i) => {
      const on = i === now; if (on) { const q = 1 - backOut(first, 1.1); s.sub.grow.value = m * smooth(ramp(first, 0, 0.55)) || 0.0001; s.o.position.set(0.55 * q, 0.1 * q, 0.95 * q); s.o.rotation.set(0, 0.7 * q, -0.12 * q); }
      else { const q = smoother(k0); s.sub.grow.value = m * (1 - ramp(k0, 0.15, 0.8)); s.o.position.set(-0.75 * q, 0.15 * q, 0.75 * q); s.o.rotation.set(0, -1 * q, 0.2 * q); }
      s.o.visible = s.sub.grow.value > 0.004;
    });
    const b = reduced ? 0 : Math.sin(t * 0.9) * 0.025; all.position.y = b; all.rotation.set(-0.06, 0, -0.13); all.updateMatrix(); rig.bones[2].copy(all.matrix); const o = shells[now].o; o.updateMatrix(); rig.bones[3].multiplyMatrices(all.matrix, o.matrix);
  });
}

/* ---------- Minaude : le ruban s'enroule, puis se noue ---------- */
const ROSES = ['#F0468F', '#D92B78', '#A81B52', '#C4183C', '#E9A0A6', '#F58FB8'];
export function createMinaude(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), stick = new THREE.Group(), cap = new THREE.Group(); g.add(stick, cap); const { base, top, r, tube, bullet, tip, cap: C } = LIP;
  const lacquer = kit.mat('#F27FAE', { rough: 0.22 }), gold = kit.mat('#DB9A84', { rough: 0.14, metal: 0.9 });
  const waist: [number, number][] = [[0, base], [r - 0.02, base], [r, base + 0.02]]; for (let i = 1; i < 24; i++) { const u = i / 24; waist.push([r - 0.055 * Math.sin(u * Math.PI) ** 1.4, base + 0.02 + (top - base - 0.04) * u]); } waist.push([r, top - 0.02], [r - 0.02, top], [0, top]);
  kit.add(g, lathe(waist, 56), lacquer); for (const y of [0.02, 0.075]) kit.add(g, cyl(tube + 0.022, tube + 0.022, 0.035, 48), gold, { p: [0, top + y, 0] }); kit.add(g, cyl(tube, tube, 0.42, 48), gold, { p: [0, top + 0.28, 0] });
  // Le bâton : un cylindre arrondi, coupé en biseau.
  const prof: [number, number][] = [[0, 0.1], [bullet, 0.1], [bullet, tip - 0.34]]; for (let i = 1; i <= 12; i++) { const a = (i / 12) * (Math.PI / 2); prof.push([bullet * Math.cos(a) ** 0.8, tip - 0.34 + Math.sin(a) * 0.17]); }
  const geo = lathe(prof, 48), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const f = smooth(ramp(p.getY(i), 0.3, tip - 0.2)); p.setY(i, p.getY(i) + f * (0.16 - (p.getX(i) / bullet) * 0.17)); } geo.computeVertexNormals();
  const rouge = kit.mat(ROSES[0], { rough: 0.38, coat: 0.5 }), hue = new THREE.Color(ROSES[0]); kit.add(stick, geo, rouge);
  kit.add(cap, lathe([[0, -C.h / 2], [C.r, -C.h / 2], [C.r, C.h / 2 - 0.08], [C.r - 0.025, C.h / 2 - 0.02], [C.r - 0.08, C.h / 2], [0, C.h / 2]], 52), lacquer, { p: [C.x, C.y, C.z] }); kit.add(cap, cyl(C.r + 0.006, C.r + 0.006, 0.05, 48), gold, { p: [C.x, C.y - C.h / 2 + 0.05, C.z] });
  const nu = mobile ? 110 : 190, nv = 8, sheet = (bow: 0 | 1) => { const q: number[] = [], id: number[] = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) q.push(...ribbonAt(i / nu, (j / nv) * 2 - 1, bow, side(mobile))); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j; id.push(a, a + nv + 1, a + 1, a + 1, a + nv + 1, a + nv + 2); } const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); s.setIndex(id); s.computeVertexNormals(); return s; };
  const tied = sheet(1), silk = kit.sub(), band = silk.add(g, morph(sheet(0), tied), silk.mat('#EE5F9B', { double: true, rough: 0.34, coat: 0.35 })); band.frustumCulled = false; band.updateMorphTargets(); band.morphTargetInfluences = [0]; band.customDepthMaterial = undefined;
  const knot = kit.add(g, rbox(0.17, 0.2, 0.17, 0.07, 5), kit.mat('#E24E8D', { rough: 0.34, coat: 0.35 }), { p: [0, 0.02, 0.47] });
  let bow = 0, want = 0, seen = cues.twirl, tone = 0, up = 0; const touch = toucher([0, -0.1, 0], 1.0);
  return wrap(kit, g, ({ m, g: k, dt, t, rig, ray: w, reduced }) => {
    const hit = touch(rig, w); if (m <= 0) { bow = want = tone = 0; up = 0; rouge.color.set(ROSES[0]); } else if (cues.twirl !== seen || hit) { want = 1 - want; tone++; } seen = cues.twirl;
    bow = reduced ? want : damp(bow, want, 2.6, dt); const b = smooth(bow); band.morphTargetInfluences![0] = b; rig.g = b; silk.grow.value = m * smooth(ramp(k, 0, 0.3)); knot.scale.setScalar(Math.max(0.001, smooth(ramp(b, 0.72, 1))));
    rouge.color.lerp(hue.set(ROSES[tone % ROSES.length]), reduced ? 1 : 1 - Math.exp(-3 * dt));
    // Le capuchon se soulève et va se poser, puis la base tourne et la couleur monte.
    const q = reduced ? 1 : ramp(k, 0.04, 0.46), lift = smooth(ramp(q, 0, 0.42)), go = smoother(ramp(q, 0.3, 1)), land = 1 - go; cap.position.set(-C.x * land, (0.42 - C.y) * land + 0.62 * Math.sin(Math.PI * clamp(lift * 0.5 + go * 0.5)), -C.z * land); cap.updateMatrix(); rig.bones[3].copy(cap.matrix);
    up = reduced ? 1 : damp(up, ramp(k, 0.4, 0.75), 6, dt); stick.position.y = -0.52 * (1 - smooth(up)); stick.rotation.y = reduced ? 0 : (1 - up) * -4 + Math.sin(t * 0.4) * 0.12; stick.updateMatrix(); rig.bones[2].copy(stick.matrix);
  }, () => tied.dispose());
}

/* ---------- Sillage : un vrai ciel derrière la vitre ---------- */
const SKIES: string[][] = [['#8F97CC', '#EFA3A6', '#FFC7A0', '#FFF0E2', '#A49CCD', '#FFE9C8'], ['#3F86C9', '#8FC1E3', '#DCEFF5', '#FFFFFF', '#A9C3DC', '#FFFFFF'], ['#0B1430', '#28306A', '#7B5C96', '#6E76B4', '#1C2350', '#F4F1FF']];
export function createSillage(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { y, w, h, gw, gh, e } = HUBLOT, ring = (a: number, b: number) => squircle(0, 0, a, b, e, 0, 72).slice(0, -1);
  const shell = kit.mat('#F3ECE4', { rough: 0.5, coat: 0.15 }); kit.add(g, holed(ring(w, h), [ring(gw + 0.06, gh + 0.06).reverse()], 0.15, 0.05, 6), shell, { p: [0, y, 0] }); kit.add(g, holed(ring((w + gw) / 2 - 0.02, (h + gh) / 2 - 0.02), [ring(gw, gh).reverse()], 0.1, 0.04, 5), kit.mat('#FFFFFF', { rough: 0.45, coat: 0.2 }), { p: [0, y, 0.075] });
  kit.add(g, extrude(outline(ring(gw + 0.09, gh + 0.09)), 0.02, 0.004), kit.mat('#D8CEC4', { rough: 0.8, coat: 0 }), { p: [0, y, -0.07] });
  const U = { uT: { value: 0 }, uO: { value: 0 }, uShade: { value: 1 }, uCam: { value: new THREE.Vector3(0, 0, 8) }, uC: { value: SKIES[0].map((c) => new THREE.Color(c)) } };
  // Le regard traverse la vitre : nuages, soleil et aile glissent selon l'angle de vue.
  const sky = new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `
    uniform float uT, uO, uShade; uniform vec3 uCam; uniform vec3 uC[6]; varying vec3 vP;
    float h1(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
    float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < ${mobile ? 4 : 5}; i++) { s += a * ns(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
    float edge(vec2 p, vec2 a, vec2 b){ vec2 d = b - a; return ((p.x - a.x) * d.y - (p.y - a.y) * d.x) / length(d); }
    void main(){
      vec3 d = normalize(vP - uCam); vec2 q = vP.xy + (d.xy / max(.15, -d.z)) * 1.15; float hz = .06, up = q.y - hz;
      vec3 c = mix(uC[2], uC[1], smoothstep(0., .3, up)); c = mix(c, uC[0], smoothstep(.22, .95, up));
      vec2 sp = q - vec2(-.6, hz + .16); float sd = length(sp); c += uC[5] * (exp(-sd * 9.) * .5 + smoothstep(.062, .05, sd) * .8);
      float ci = fbm(vec2(q.x * 1.6 + uT * .008, up * 6.)); c = mix(c, uC[3], smoothstep(.52, .8, ci) * smoothstep(.05, .3, up) * .5);
      if (up < .02) { float z = .34 / (.035 - up); vec2 p = vec2(q.x * z * 1.5, z * 1.25 + uT * .13); float n = fbm(p * 1.35), l = fbm(p * 1.35 + vec2(.22, .16)); float lit = clamp(.62 + (n - l) * 3.2, 0., 1.); vec3 k = mix(uC[4], uC[3], lit * smoothstep(.2, .62, n)); k = mix(k, uC[1], smoothstep(.45, .25, n) * .55); c = mix(c, mix(k, uC[2], smoothstep(1., 7., z) * .85), smoothstep(.02, -.03, up)); }
      // L'aile et son winglet corail.
      vec2 a = (q - vec2(-.25, .05 + .008 * sin(uT * .9))) * .6; vec2 A = vec2(.72, -.42), B = vec2(-.02, -.1), D = vec2(.02, -.06), E = vec2(.72, -.2);
      float wing = max(max(-edge(a, A, B), -edge(a, B, D)), -edge(a, D, E));
      vec3 wc = mix(vec3(.8, .79, .82), uC[4], .28 + .5 * smoothstep(-.02, .12, a.x * .43 - a.y - .1)); c = mix(c, wc, smoothstep(.004, -.004, wing));
      vec2 F = vec2(-.02, -.1), G = vec2(-.12, .1), H = vec2(-.095, .1), I = vec2(.015, -.075); float tip = max(max(-edge(a, F, G), -edge(a, G, H)), max(-edge(a, H, I), -edge(a, I, F))); c = mix(c, vec3(.88, .115, .05), smoothstep(.004, -.004, tip));
      // Le store, et le reflet de la vitre.
      float s = step(${(gh + 0.04).toFixed(3)} - uShade * ${(2 * gh + 0.08).toFixed(3)}, vP.y); vec3 st = vec3(.86, .8, .73) - .05 * smoothstep(.92, 1., abs(sin(vP.y * 34.))); c = mix(c, st, s);
      c += (1. - s) * .07 * smoothstep(.03, 0., abs(vP.x * .8 + vP.y * .5 - .28 + d.x * 1.6) - .06); gl_FragColor = vec4(c, uO); #include <colorspace_fragment>
    }`.replace(' #include', '\n#include') });
  const pane = new THREE.Mesh(new THREE.ShapeGeometry(outline(ring(gw + 0.03, gh + 0.03))), sky); pane.position.set(0, y, 0.045); g.add(pane);
  // L'avion suit la ligne : elle est son sillage.
  const plane = new THREE.Group(), hull = kit.mat('#FFFFFF', { rough: 0.35 }), coral = kit.mat('#F2603F', { rough: 0.4 }); g.add(plane);
  const fus = lathe([[0, -0.3], [0.018, -0.27], [0.036, -0.16], [0.042, 0], [0.042, 0.16], [0.032, 0.235], [0.014, 0.275], [0, 0.285]], 24); fus.rotateX(Math.PI / 2); kit.add(plane, fus, hull);
  const flat = (pts: [number, number][], d = 0.012) => { const q = extrude(outline(pts.map(([a, b]): V3 => [a, b, 0])), d, 0.003, 1); q.rotateX(Math.PI / 2); return q; };
  for (const s of [-1, 1]) { kit.add(plane, flat([[0, 0.07], [s * 0.34, -0.09], [s * 0.34, -0.125], [0, -0.05]]), hull, { p: [0, -0.012, 0] }); kit.add(plane, flat([[0, -0.21], [s * 0.13, -0.27], [s * 0.13, -0.295], [0, -0.275]]), hull, { p: [0, 0.01, 0] }); const eng = cyl(0.02, 0.02, 0.07, 16); eng.rotateX(Math.PI / 2); kit.add(plane, eng, kit.mat('#C9D0D6'), { p: [s * 0.13, -0.036, 0.03] }); }
  const fin = extrude(outline([[0.18, 0, 0], [0.29, 0.13, 0], [0.32, 0.13, 0], [0.29, 0, 0]]), 0.014, 0.003, 1); fin.rotateY(Math.PI / 2); kit.add(plane, fin, coral, { p: [0, 0.03, 0] });
  let a = side(mobile), look = 0, seen = cues.twirl, phase = 0, boost = 0; const mix = SKIES[0].map((c) => new THREE.Color(c)), M = new THREE.Matrix4(), A = new THREE.Vector3(), B = new THREE.Vector3(), upv = new THREE.Vector3(), touch = toucher([0, y, 0], 0.95);
  return wrap(kit, g, ({ m, g: k, dt, t, rig, ray: ww, reduced, camera }) => {
    const hit = touch(rig, ww); if (m <= 0) { look = 0; phase = 0; mix.forEach((c, i) => c.set(SKIES[0][i])); } else if ((cues.twirl !== seen || hit) && phase <= 0) { phase = 1; boost = 1; } seen = cues.twirl;
    // Le store descend, le ciel change derrière lui, le store remonte.
    if (phase > 0) { const was = phase; phase = reduced ? 0 : phase - dt / 1.7; if (was > 0.5 && phase <= 0.5) { look = (look + 1) % SKIES.length; mix.forEach((c, i) => c.set(SKIES[look][i])); } }
    const pull = phase > 0 ? smoother(ramp(1 - Math.abs(phase - 0.5) * 2, 0, 0.8)) : 0; U.uShade.value = Math.max(pull, reduced ? 0 : 1 - smoother(ramp(k, 0.06, 0.5))); U.uC.value.forEach((c, i) => c.copy(mix[i]));
    U.uT.value = reduced ? 0 : t; U.uO.value = smooth(ramp(m, 0.25, 0.8)); pane.visible = m > 0.2; U.uCam.value.copy(camera.position).applyMatrix4(inv.copy(rig.root).invert()); U.uCam.value.y -= y; U.uCam.value.z = Math.max(0.6, U.uCam.value.z);
    boost = damp(boost, 0, 0.9, dt); a -= reduced ? 0 : dt * (0.26 + boost * 1.5); if (reduced) a = 0.62; A.set(...wakeAt(a)); B.set(...wakeAt(a - 0.03)).sub(A).normalize(); upv.set(-A.x * 0.35, 1, -A.z * 0.35); M.lookAt(B, A.clone().set(0, 0, 0), upv); plane.position.copy(A); plane.quaternion.setFromRotationMatrix(M); plane.scale.setScalar(Math.max(0.001, m * 1.3));
  }, () => { sky.dispose(); pane.geometry.dispose(); });
}

/* ---------- Personne : les vrais vêtements du site, portés par personne ---------- */
export const OUTFITS_URL = '/projets/tenues.bin';
/** Les neuf pièces viennent du dépôt « personne », allégées. Format : voir README. */
let wardrobe: Promise<Map<string, THREE.BufferGeometry>> | null = null;
const loadWardrobe = () => (wardrobe ??= (async () => {
  let b = await (await fetch(OUTFITS_URL)).arrayBuffer(); const z = new Uint8Array(b); if (z[0] === 0x1f && z[1] === 0x8b) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const v = new DataView(b), l = v.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))) as [string, number, number][], out = new Map<string, THREE.BufferGeometry>(); let o = 4 + l;
  for (const [id, n, m] of head) {
    const p = new Float32Array(n * 3), idx = new Uint16Array(m);
    for (let c = 0; c < 3; c++) { let q = 0; for (let i = 0; i < n; i++, o += 2) { q = ((q + v.getInt16(o, true)) << 16) >> 16; p[i * 3 + c] = ((q / 32767) * 1.3 + (c === 1 ? 1 : 0)) * WEAR.s + (c === 1 ? WEAR.y : 0); } }
    let q = 0; for (let i = 0; i < m; i++, o += 2) { q = (q + v.getInt16(o, true)) & 65535; idx[i] = q; }
    // L'ombre des plis, un octet par point.
    const c = new Float32Array(n * 3); for (let i = 0; i < n; i++, o++) c.fill(0.22 + 0.78 * (v.getUint8(o) / 255) ** 1.5, i * 3, i * 3 + 3); if (o % 2) o++;
    const g = new THREE.BufferGeometry(); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); out.set(id, g);
  }
  return out;
})().catch((e) => { wardrobe = null; throw e; }));
const LOOKS: [string, string, string?][][] = [[['jean', '#2C3B5E'], ['hoodie', '#EFC94F'], ['bonnet', '#DAD1BE']], [['large', '#E6E1D5'], ['maille', '#F4F1E8', '#2F5FA8'], ['cabas', '#2F5FA8']], [['pinces', '#3B3C40'], ['tee', '#B9B8B5'], ['veste', '#D8432F']]];
export function createPersonne(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const looks = LOOKS.map(() => { const sub = kit.sub(), o = new THREE.Group(); body.add(o); return { sub, o, k: 0 }; }); let gone = false, ready = false;
  loadWardrobe().then((w) => {
    if (gone) return;
    LOOKS.forEach((list, i) => list.forEach(([id, color, stripe]) => {
      const { sub, o } = looks[i], mat = sub.mat(color, { rough: 0.94, coat: 0, double: true }); mat.vertexColors = true;
      if (stripe) { const base = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { base.call(mat, s, r); s.uniforms.uStripe = { value: new THREE.Color(stripe) }; s.fragmentShader = s.fragmentShader.replace('uniform float uGrow;', 'uniform float uGrow; uniform vec3 uStripe;').replace('#include <roughnessmap_fragment>', 'if (vQ.y < .8) diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, smoothstep(-.06, .06, sin(vQ.y * 46.) - .25));\n#include <roughnessmap_fragment>'); }; mat.customProgramCacheKey = () => 'maille'; }
      sub.add(o, w.get(id)!.clone(), mat);
    })); ready = true;
  }).catch(() => {});
  let look = cues.look.personne, sway = 0; const touch = toucher([0, 0, 0], 1.3);
  return wrap(kit, g, ({ m, dt, t, rig, ray: w, reduced }) => {
    const hit = touch(rig, w); if (m <= 0) cues.look.personne = 0; else if (hit && m > 0.6) cues.look.personne++; if (cues.look.personne !== look) { look = cues.look.personne; sway = 1; }
    // Une tenue s'efface pendant que la ligne redessine la suivante, qui prend matière à son tour.
    looks.forEach((l, i) => { const on = i === look % LOOKS.length, wait = looks.some((q, j) => j !== i && q.k > 0.35); l.k = reduced ? (on ? 1 : 0) : on ? (wait || !ready ? l.k : damp(l.k, 1.02, 3.4, dt)) : damp(l.k, -0.02, 7, dt); l.k = clamp(l.k); l.sub.grow.value = m * l.k; l.o.visible = l.k > 0.01; });
    sway = damp(sway, 0, 1.6, dt); body.rotation.set(0, reduced ? 0 : Math.sin(t * 0.55) * 0.09 + sway * 0.5, reduced ? 0 : Math.sin(t * 0.8) * 0.012); body.position.y = reduced ? 0 : Math.abs(Math.sin(t * 0.8)) * 0.012; body.updateMatrix(); rig.bones[2].copy(body.matrix);
  }, () => { gone = true; });
}

/* ---------- Aplomb : un étage à la fois ---------- */
const bars = (list: [V3, V3][], w: number) => { const Q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), parts = list.map(([a, b]) => { A.set(...a); B.set(...b).sub(A); const l = B.length(), s = new THREE.BoxGeometry(l, w, w); s.applyQuaternion(Q.setFromUnitVectors(X, B.clone().divideScalar(l))); s.translate(A.x + B.x / 2, A.y + B.y / 2, A.z + B.z / 2); return s; }), out = mergeGeometries(parts)!; parts.forEach((q) => q.dispose()); return out; };
export function createAplomb(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), T = TOWER, C = CRANE, red = kit.mat('#C93A1C', { rough: 0.45, coat: 0.4 }), dark = kit.mat('#2B2E31', { rough: 0.5 });
  const w = C.w / 2, mast: [V3, V3][] = [], arm: [V3, V3][] = [], n = 13, posts = [[-w, -w], [w, -w], [w, w], [-w, w]];
  posts.forEach(([x, z]) => mast.push([[C.x + x, C.y0, C.z + z], [C.x + x, C.y1 + 0.12, C.z + z]]));
  for (let i = 0; i < n; i++) { const a = C.y0 + ((C.y1 - C.y0) * i) / n, b = C.y0 + ((C.y1 - C.y0) * (i + 1)) / n; posts.forEach(([x, z], j) => { const [x2, z2] = posts[(j + 1) % 4], f = i % 2; mast.push([[C.x + (f ? x2 : x), a, C.z + (f ? z2 : z)], [C.x + (f ? x : x2), b, C.z + (f ? z : z2)]]); }); }
  for (const z of [-w, w]) arm.push([[C.back, C.y1, C.z + z], [C.jib, C.y1, C.z + z]]); arm.push([[C.back + 0.25, C.y1 + C.h, C.z], [C.jib - 0.25, C.y1 + C.h, C.z]]);
  for (let i = 0; i < 16; i++) { const x = C.back + ((C.jib - C.back) * i) / 16, d = (C.jib - C.back) / 16; for (const z of [-w, w]) arm.push([[x, C.y1, C.z + z], [clamp(x + d / 2, C.back + 0.25, C.jib - 0.25), C.y1 + C.h, C.z]], [[clamp(x + d / 2, C.back + 0.25, C.jib - 0.25), C.y1 + C.h, C.z], [x + d, C.y1, C.z + z]]); }
  arm.push([[C.x, C.y1 + 0.1, C.z], [C.x, C.y1 + 0.52, C.z]], [[C.x, C.y1 + 0.5, C.z], [C.jib - 0.45, C.y1 + C.h, C.z]], [[C.x, C.y1 + 0.5, C.z], [C.back + 0.15, C.y1 + C.h, C.z]]);
  kit.add(g, bars(mast, 0.026), red); kit.add(g, bars(arm, 0.022), red); kit.add(g, rbox(0.3, 0.2, 0.22, 0.02), kit.mat('#8D8F90', { rough: 0.8 }), { p: [C.back + 0.17, C.y1 - 0.08, C.z] }); kit.add(g, rbox(0.17, 0.2, 0.17, 0.025), dark, { p: [C.x + 0.17, C.y1 - 0.13, C.z] }); kit.add(g, rbox(0.5, 0.07, 0.5, 0.015), kit.mat('#B9B6AE', { rough: 0.9, coat: 0 }), { p: [C.x, C.y0 + 0.035, C.z] });
  kit.add(g, rbox(T.w + 0.16, 0.09, T.d + 0.16, 0.015), kit.mat('#A9A69E', { rough: 0.95, coat: 0 }), { p: [T.x, T.y - 0.035, T.z] });
  // Un étage : dalle, poteaux, fenêtres. Le dernier porte la terrasse.
  const beton = '#D2CEC4', floor = (i: number) => {
    const sub = kit.sub(), o = new THREE.Group(), last = i === 3, H = last ? 0.2 : T.h; g.add(o); const X = T.w / 2, Z = T.d / 2, b = sub.mat(beton, { rough: 0.9, coat: 0 }), wood = sub.mat('#B5703D', { rough: 0.7, coat: 0 }), pane = sub.mat('#2C3A55', { rough: 0.12 }), warm = sub.mat('#FFD79A', { rough: 0.5, emissive: '#FFB84D', glow: 0.35 }), leaf = sub.mat('#5E8A5A', { rough: 0.95, coat: 0, flat: true });
    // Les pièces d'une même matière ne font qu'un objet : le téléphone respire.
    const lots = new Map<THREE.Material, THREE.BufferGeometry[]>(), put = (geo: THREE.BufferGeometry, mat: THREE.Material, at: { p: number[] }) => { lots.set(mat, [...(lots.get(mat) ?? []), geo.translate(at.p[0], at.p[1], at.p[2])]); };
    put(rbox(T.w, 0.065, T.d, 0.012), b, { p: [0, H - 0.033, 0] });
    if (last) { for (const [a, c, s] of [[-0.3, 0.12, 0.13], [0.02, -0.16, 0.16], [0.34, 0.14, 0.11]]) { put(rbox(0.24, 0.1, 0.24, 0.02), wood, { p: [a, H + 0.05, c] }); put(new THREE.IcosahedronGeometry(s, 1), leaf, { p: [a, H + 0.12 + s * 0.7, c] }); } put(rbox(T.w - 0.06, H - 0.06, T.d - 0.06, 0.01), b, { p: [0, H / 2 - 0.03, 0] }); }
    else {
      for (const a of [-1, 1]) for (const c of [-1, 1]) put(rbox(0.07, H - 0.06, 0.07, 0.01), b, { p: [a * (X - 0.035), H / 2 - 0.03, c * (Z - 0.035)] });
      const nx = 4, nz = 3, dx = (T.w - 0.14) / nx, dz = (T.d - 0.14) / nz, y = H / 2 - 0.03, hh = H - 0.07;
      for (let q = 0; q < nx; q++) for (const c of [-1, 1]) { const kind = (q * 3 + i * 5 + (c > 0 ? 1 : 0)) % 4; put(rbox(dx - 0.012, hh, 0.03, 0.006), kind === 0 ? wood : kind === 2 ? warm : pane, { p: [-X + 0.07 + dx * (q + 0.5), y, c * (Z - 0.05)] }); }
      for (let q = 0; q < nz; q++) for (const c of [-1, 1]) { const kind = (q + i * 3 + (c > 0 ? 2 : 0)) % 3; put(rbox(0.03, hh, dz - 0.012, 0.006), kind === 0 ? wood : pane, { p: [c * (X - 0.05), y, -Z + 0.07 + dz * (q + 0.5)] }); }
    }
    lots.forEach((l, mat) => { sub.add(o, mergeGeometries(l)!, mat); l.forEach((x) => x.dispose()); });
    return { sub, o, H, k: 0, y: T.y + 0.012 + i * T.h };
  };
  const floors = [0, 1, 2, 3].map(floor), hook = new THREE.Group(), cable = kit.add(g, new THREE.CylinderGeometry(0.0055, 0.0055, 1, 8), dark); kit.add(g, rbox(0.2, 0.07, 0.2, 0.015), dark, { p: [T.x, C.y1 - 0.04, C.z + 0.02] }); g.add(hook);
  kit.add(hook, rbox(0.72, 0.05, 0.05, 0.01), red, { p: [0, 0.17, 0] }); kit.add(hook, rbox(0.09, 0.12, 0.09, 0.02), red, { p: [0, 0.3, 0] }); kit.add(hook, bars([[[-0.32, 0.17, 0], [-0.5, 0, 0.32]], [[-0.32, 0.17, 0], [-0.5, 0, -0.32]], [[0.32, 0.17, 0], [0.5, 0, 0.32]], [[0.32, 0.17, 0], [0.5, 0, -0.32]], [[0, 0.3, 0], [-0.34, 0.18, 0]], [[0, 0.3, 0], [0.34, 0.18, 0]]], 0.009), dark);
  let done = 2, q = 0, busy = false, auto = false, seen = cues.twirl, clear = 0, swing = 0; const touch = toucher([0.1, 0, 0], 1.4);
  return wrap(kit, g, ({ m, g: k, dt, t, rig, ray: ww, reduced }) => {
    const hit = touch(rig, ww); if (m <= 0) { done = 2; q = 0; busy = auto = false; clear = 0; floors.forEach((f) => (f.k = 0)); }
    else if ((cues.twirl !== seen || hit) && !busy && !clear) { if (done >= 4) clear = 1; else busy = true; } seen = cues.twirl;
    if (m > 0.8 && k > 0.35 && !auto) { auto = true; busy = true; }
    if (clear) { floors.forEach((f, i) => { if (i > 0) f.k = reduced ? 0 : damp(f.k, 0, 5, dt); }); if (floors[3].k < 0.03) { clear = 0; done = 1; q = 0; busy = true; } }
    if (busy) { q = reduced ? 1 : q + dt / 2.6; if (q >= 1) { q = 0; done++; busy = false; } }
    const next = Math.min(3, done), H = floors[next].H, rest = T.wait + T.h - H, down = floors[next].y, y = busy ? lerp(rest, down, smoother(ramp(q, 0.05, 0.92))) : rest; swing = reduced ? 0 : Math.sin(t * 1.5) * 0.02 * (1 - (busy ? ramp(q, 0.3, 0.8) : 0));
    floors.forEach((f, i) => { const placed = i < done, load = i === next && done < 4 && !clear; if (placed || load) f.k = reduced ? 1 : damp(f.k, 1, i < 2 ? 9 : 4, dt); else if (!clear) f.k = 0; f.sub.grow.value = m * f.k; f.o.visible = f.k > 0.01; f.o.position.set(T.x, placed ? f.y : y, T.z); f.o.rotation.set(0, 0, placed ? 0 : swing); });
    // Le crochet reste avec sa charge ; à vide, il attend en haut.
    const top = done < 4 ? y + H : T.wait + T.h; hook.position.set(T.x, top, T.z); hook.rotation.z = swing; hook.updateMatrix(); const a = top + 0.34, c = C.y1 - 0.06; cable.position.set(T.x, (a + c) / 2, C.z + 0.02 + (T.z - C.z - 0.02) * 0.5); cable.scale.y = Math.max(0.01, c - a) * 1.02; cable.rotation.x = Math.atan2(T.z - C.z - 0.02, c - a) * -1;
    const y0 = T.wait + T.h, sy = done < 4 ? H / T.h : 0.02; rig.bones[2].makeTranslation(0, top - y0, 0); rig.bones[4].makeScale(1, sy, 1).setPosition(0, top - y0 * sy, 0);
  });
}

/* ---------- CertiScan : on scanne, c'est authentique ---------- */
export function createCertiscan(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), doc = new THREE.Group(), pivot = new THREE.Group(), phone = new THREE.Group(), badge = new THREE.Group(); g.add(doc, pivot, badge); pivot.add(phone);
  const font = getComputedStyle(document.body).fontFamily || 'sans-serif', Y = '#FACC15', faces: THREE.MeshBasicMaterial[] = [], planes: THREE.Mesh[] = [];
  const cells = Array.from({ length: 16 }, (_, j) => Array.from({ length: 16 }, (_, i) => i === 0 || j === 15 || (j === 0 && i % 2 === 0) || (i === 15 && j % 2 === 1) || (i > 0 && j > 0 && i < 15 && j < 15 && ((i * 73 + j * 151 + i * j * 37) % 97) % 5 < 2)));
  const code = (c: CanvasRenderingContext2D, x: number, y: number, s: number, ink: string) => { c.fillStyle = ink; const u = s / 16; cells.forEach((r, j) => r.forEach((on, i) => { if (on) c.fillRect(x + i * u, y + j * u, u + 0.6, u + 0.6); })); };
  const face = (parent: THREE.Object3D, w: number, h: number, px: number, z: number, draw: (c: CanvasRenderingContext2D, W: number, H: number) => void) => { const W = px, H = Math.round((px * h) / w), mat = new THREE.MeshBasicMaterial({ map: kit.texture(W, H, (c) => draw(c, W, H)), toneMapped: false, transparent: true, opacity: 0 }), mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); mesh.position.z = z; parent.add(mesh); faces.push(mat); planes.push(mesh); return mat; };
  // Le document, avec son coin plié et son code 2D-Doc.
  doc.position.set(DOC.x, DOC.y, DOC.z); doc.rotation.y = DOC.turn; const X = DOC.w / 2, H2 = DOC.h / 2, f = 0.22; kit.add(doc, extrude(outline([[-X, -H2, 0], [X, -H2, 0], [X, H2 - f, 0], [X - f, H2, 0], [-X, H2, 0]]), 0.02, 0.004), kit.mat('#FBF9F1', { rough: 0.8, coat: 0 })); kit.add(doc, extrude(outline([[X - f, H2, 0], [X - f, H2 - f, 0], [X, H2 - f, 0]]), 0.014, 0.003), kit.mat('#DAD5C4', { rough: 0.8, coat: 0 }), { p: [0, 0, 0.014] });
  const paper = face(doc, DOC.w - 0.06, DOC.h - 0.06, mobile ? 420 : 760, 0.0125, (c, W, H) => {
    const x0 = W * 0.09; c.fillStyle = '#17171A'; c.font = `700 ${W * 0.066}px ${font}`; c.fillText('Justificatif', x0, H * 0.115); c.fillText('de domicile', x0, H * 0.168); c.fillStyle = '#CFCBBD'; [0.62, 0.74, 0.5, 0.7, 0.58].forEach((w, i) => { c.beginPath(); c.roundRect(x0, H * (0.25 + i * 0.05), W * w, H * 0.017, 6); c.fill(); });
    const s = (DOC.code.s / (DOC.w - 0.06)) * W, cx = (DOC.code.x / (DOC.w - 0.06) + 0.5) * W, cy = (0.5 - DOC.code.y / (DOC.h - 0.06)) * H; code(c, cx - s * 0.42, cy - s * 0.42, s * 0.84, '#17171A'); c.fillStyle = '#CFCBBD'; [0.3, 0.24, 0.32, 0.2].forEach((w, i) => { c.beginPath(); c.roundRect(W * 0.56, H * (0.7 + i * 0.045), W * w, H * 0.015, 6); c.fill(); });
  });
  pivot.position.set(SCAN.x, SCAN.y, SCAN.z); pivot.rotation.y = SCAN.turn; kit.add(phone, slab(SCAN.w, SCAN.h, 0.1, 0.11, 0.02), kit.mat('#2A2A2F', { rough: 0.35 })); const sw = SCAN.w - 0.07, sh = SCAN.h - 0.07, px = mobile ? 300 : 520;
  const ui = (c: CanvasRenderingContext2D, W: number, H: number, ok: boolean) => {
    c.beginPath(); c.roundRect(0, 0, W, H, W * 0.11); c.clip(); c.fillStyle = '#0D0D0F'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.fillStyle = Y; c.font = `700 ${W * 0.085}px ${font}`; c.fillText('CertiScan', W / 2, H * 0.1); const s = W * 0.62, x = (W - s) / 2, y = H * 0.2;
    if (!ok) { c.fillStyle = '#F4F1E4'; c.beginPath(); c.roundRect(x + s * 0.12, y + s * 0.12, s * 0.76, s * 0.76, 8); c.fill(); code(c, x + s * 0.2, y + s * 0.2, s * 0.6, '#17171A'); c.strokeStyle = Y; c.lineWidth = W * 0.018; c.lineCap = 'round'; for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const u = s * 0.2, X0 = x + a * s, Y0 = y + b * s; c.beginPath(); c.moveTo(X0 + (a ? -u : u), Y0); c.lineTo(X0, Y0); c.lineTo(X0, Y0 + (b ? -u : u)); c.stroke(); } c.fillStyle = '#F3F0E4'; c.font = `500 ${W * 0.072}px ${font}`; c.fillText('Lecture du code', W / 2, H * 0.67); }
    else { c.fillStyle = Y; c.beginPath(); c.arc(W / 2, y + s * 0.46, s * 0.36, 0, TAU); c.fill(); c.strokeStyle = '#0D0D0F'; c.lineWidth = W * 0.045; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(W / 2 - s * 0.16, y + s * 0.47); c.lineTo(W / 2 - s * 0.04, y + s * 0.59); c.lineTo(W / 2 + s * 0.18, y + s * 0.33); c.stroke(); c.fillStyle = '#F3F0E4'; c.font = `700 ${W * 0.085}px ${font}`; c.fillText('Document', W / 2, H * 0.62); c.fillText('authentique', W / 2, H * 0.68); c.fillStyle = '#B8B4A4'; c.font = `500 ${W * 0.062}px ${font}`; c.fillText('Signature valide', W / 2, H * 0.76); }
  };
  const seek = face(phone, sw, sh, px, 0.0545, (c, W, H) => ui(c, W, H, false)), okay = face(phone, sw, sh, px, 0.0565, (c, W, H) => ui(c, W, H, true));
  // Le faisceau, du téléphone jusqu'au code.
  const s = DOC.code.s / 2, beamGeo = new THREE.BufferGeometry(); beamGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(15), 3)); beamGeo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]); const beamMat = new THREE.MeshBasicMaterial({ color: Y, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }), beam = new THREE.Mesh(beamGeo, beamMat); beam.frustumCulled = false; g.add(beam);
  const sweep = new THREE.Mesh(new THREE.BoxGeometry(DOC.code.s + 0.06, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: Y, transparent: true, toneMapped: false })); doc.add(sweep);
  kit.add(badge, cyl(0.25, 0.25, 0.06, 48), kit.mat(Y, { rough: 0.35, emissive: '#6B5200', glow: 0.6 }), { p: [BADGE[0], BADGE[1], BADGE[2]], r: [Math.PI / 2, 0, 0] });
  kit.add(badge, strokesGeometry([{ pts: [[-0.115, 0.005, 0], [-0.03, -0.085, 0], [0.125, 0.095, 0]], r: 0.034 }], 40, 10), kit.mat('#161618', { rough: 0.5 }), { p: [BADGE[0], BADGE[1], BADGE[2] + 0.03], s: [1, 1, 0.5] });
  let start = -99, seen = cues.twirl, auto = false, ok = 0; const V = new THREE.Vector3(), O = new THREE.Vector3(), touch = toucher([0, 0, 0], 1.35), B0 = new THREE.Matrix4(), B1 = new THREE.Matrix4();
  return wrap(kit, g, ({ m, g: k, dt, t, rig, ray: w, reduced, lamp }) => {
    const hit = touch(rig, w); if (m <= 0) { auto = false; start = -99; ok = 0; } else if (cues.twirl !== seen || hit || (!auto && k > 0.3)) { start = t; auto = true; } seen = cues.twirl;
    // Le téléphone s'approche, balaie le code deux fois, puis recule et confirme.
    const e = reduced ? 9 : start < 0 ? 0 : t - start, near = smoother(ramp(e, 0, 0.7)) * (1 - smoother(ramp(e, 2.3, 3))), scan = ramp(e, 0.55, 0.75) * (1 - ramp(e, 2.1, 2.35)), want = e > 2.3 ? 1 : 0; ok = reduced ? 1 : damp(ok, want, want ? 7 : 14, dt);
    const show = smooth(ramp(m, 0.55, 0.95)); paper.opacity = show; seek.opacity = show * (1 - smooth(ok * 2.2)); okay.opacity = show * smooth(ok); planes.forEach((p) => (p.visible = m > 0.5));
    phone.position.set(0.1 * near, 0.08 * near + (reduced ? 0 : Math.sin(t * 0.9) * 0.018), -0.24 * near); phone.rotation.set(-0.08 * near, 0.1 * near, reduced ? 0 : Math.sin(t * 0.7) * 0.012); phone.updateMatrix(); pivot.updateMatrix(); rig.bones[2].multiplyMatrices(B0.multiplyMatrices(pivot.matrix, phone.matrix), B1.copy(pivot.matrix).invert());
    const p = beamGeo.attributes.position as THREE.BufferAttribute; doc.updateMatrix(); O.set(0.12, SCAN.h / 2 - 0.14, -0.05).applyMatrix4(phone.matrix).applyMatrix4(pivot.matrix); p.setXYZ(0, O.x, O.y, O.z); ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).forEach(([a, b], i) => { V.set(DOC.code.x + a * s, DOC.code.y + b * s, 0.03).applyMatrix4(doc.matrix); p.setXYZ(i + 1, V.x, V.y, V.z); }); p.needsUpdate = true;
    beam.visible = sweep.visible = scan > 0.01; beamMat.opacity = 0.2 * scan; sweep.position.set(DOC.code.x, DOC.code.y + Math.cos(clamp((e - 0.6) / 1.6) * Math.PI * 4) * s, 0.035); (sweep.material as THREE.MeshBasicMaterial).opacity = scan;
    const z = Math.max(0.001, backOut(ok, 2.2) * (ok > 0.01 ? 1 : 0)); badge.position.set(BADGE[0] * (1 - z), BADGE[1] * (1 - z), BADGE[2] * (1 - z)); badge.scale.setScalar(z); badge.updateMatrix(); rig.bones[3].copy(badge.matrix); lamp(Y, 3.2 * m, [-0.2, 0.9, 1.6], 7);
  }, () => { faces.forEach((q) => q.dispose()); planes.forEach((q) => q.geometry.dispose()); beamGeo.dispose(); beamMat.dispose(); sweep.geometry.dispose(); (sweep.material as THREE.Material).dispose(); });
}
