import * as THREE from 'three';
import { backOut, clamp, ramp, rect as rectPts, smooth, smoother, spline, TAU, type V3 } from '../lib/strokes';
import { ball, between, cyl, extrude, HUE, Kit, lathe, mixP, morph, outline, rbox, slab, tube, type Ctx, type SceneObject } from '../lib/matter';
import { APP, BAG, BENCH, CHAIR, CUBE, CUBES, FLOOR, LEAVES, leafOutline, LIGHT, petals, PHONE, POT, rockPoint, SHOP, STEM, TOOLS, WIN, type Beam } from '../shapes/services';
import { input } from '../lib/runtime';

const P = HUE.porcelain, N = HUE.navy, I = HUE.indigo, S = HUE.shade, L = HUE.lilac;
const finish = (kit: Kit, group: THREE.Group, update: (c: Ctx) => void): SceneObject => ({ group, update: (c) => { kit.grow.value = c.m; update(c); }, dispose: () => kit.dispose() });

export function createWindow(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { w, h, d } = WIN, z = d / 2;
  kit.add(g, slab(w, h, d, 0.1), kit.mat(P));
  kit.add(g, slab(w - 0.02, 0.25, 0.04, 0.08), kit.mat(S), { p: [0, h / 2 - 0.135, z] });
  kit.add(g, slab(1.42, 1.06, 0.05, 0.05), kit.mat('#EEF0F9'), { p: [0.62, 0.17, z] });
  kit.add(g, slab(0.54, 0.19, 0.05, 0.09), kit.mat(I), { p: [-w / 2 + 0.47, -0.22, z] });
  [0, 1, 2].forEach((i) => kit.add(g, slab(0.8, 0.42, 0.05, 0.05), kit.mat(i === 1 ? N : S), { p: [-0.93 + i * 0.93, -0.71, z] }));
  return finish(kit, g, () => {});
}
export function createApp(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { w, h, d, r } = APP, z = d / 2;
  kit.add(g, slab(w, h, d, r), kit.mat(N));
  kit.add(g, slab(w - 0.1, h - 0.1, 0.03, r - 0.05), kit.mat(P, { rough: 0.3 }), { p: [0, 0, z - 0.004] });
  kit.add(g, slab(1.0, 0.98, 0.04, 0.07), kit.mat('#EEF0F9'), { p: [0, 0.36, z + 0.005] });
  kit.add(g, slab(1.0, 0.22, 0.05, 0.11), kit.mat(I), { p: [0, -0.68, z + 0.005] });
  return finish(kit, g, () => {});
}

export function createShop(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { w, top, z, win, door } = SHOP, bot = FLOOR, X = w / 2;
  const face = outline([[-X + 0.012, bot + 0.012, 0], [X - 0.012, bot + 0.012, 0], [X - 0.012, top - 0.012, 0], [-X + 0.012, top - 0.012, 0]]), hole = new THREE.Path();
  rectPts(win.x, win.y, win.w, win.h).forEach(([x, y], i) => (i ? hole.lineTo(x, y) : hole.moveTo(x, y))); face.holes.push(hole);
  kit.add(g, extrude(face, z * 2, 0.012), kit.mat(P));
  const inside = kit.mat('#2A2468', { emissive: '#FFC36B', glow: 0, rough: 0.8 });
  kit.add(g, rbox(win.w + 0.1, win.h + 0.1, 0.05), inside, { p: [win.x, win.y, -0.12] });
  kit.add(g, rbox(win.w, 0.05, 0.5), kit.mat(P), { p: [win.x, win.y - win.h / 2 + 0.1, 0.14] });
  // Trois objets en vitrine, sans marque ni texte.
  const y0 = win.y - win.h / 2 + 0.125;
  kit.add(g, lathe([[0, 0], [0.13, 0], [0.17, 0.1], [0.09, 0.24], [0.06, 0.32], [0.09, 0.38]]), kit.mat(I), { p: [win.x - 0.42, y0, 0.15] });
  kit.add(g, ball(0.15), kit.mat(P), { p: [win.x, y0 + 0.15, 0.17] });
  kit.add(g, cyl(0.16, 0.12, 0.26), kit.mat(L), { p: [win.x + 0.42, y0 + 0.13, 0.15] });
  kit.add(g, rbox(w + 0.18, 0.16, z * 2 + 0.16, 0.02), kit.mat(P), { p: [0, top + 0.08, 0] });
  kit.add(g, rbox(door.w, door.top - bot, 0.06, 0.02), kit.mat(N), { p: [door.x, (door.top + bot) / 2, z] });
  kit.add(g, rbox(door.w - 0.16, 0.62, 0.02, 0.01), kit.mat('#C9CFEA', { rough: 0.1 }), { p: [door.x, -0.28, z + 0.03] });
  // Auvent rayé, festonné.
  const len = Math.hypot(0.32, 0.53), ang = Math.atan2(0.32, 0.53);
  for (let i = 0; i < 8; i++) {
    const x = -X + (w / 8) * (i + 0.5), m = kit.mat(i % 2 ? P : I, { double: true });
    kit.add(g, rbox(w / 8, 0.025, len, 0.008, 1), m, { p: [x, 0.36, 0.715], r: [ang, 0, 0] });
    kit.add(g, new THREE.CylinderGeometry(w / 16, w / 16, 0.02, 20, 1, false, -Math.PI / 2, Math.PI), m, { p: [x, 0.2, 0.975], r: [Math.PI / 2, 0, 0], s: [1, 1, 0.8] });
  }
  const sign = kit.mat(P, { emissive: '#FFCE7A', glow: 0, coat: 0.2 });
  kit.add(g, slab(1.36, 0.46, 0.12, 0.1), sign, { p: [0, top + 0.42, 0.23] });
  // Le rideau, en lames.
  const curtain = new THREE.Group(); curtain.position.set(win.x, win.y + win.h / 2, z + 0.03); g.add(curtain);
  for (let i = 0; i < 9; i++) kit.add(curtain, rbox(win.w + 0.04, win.h / 9 - 0.008, 0.03, 0.012, 2), kit.mat(S), { p: [0, -(i + 0.5) * (win.h / 9), 0] });
  return finish(kit, g, ({ g: k, m, lamp }) => {
    curtain.scale.y = 1 - 0.93 * smoother(ramp(k, 0.02, 0.6)); const on = smooth(ramp(k, 0.55, 0.75)) * (k < 0.72 && k > 0.6 ? 0.55 + 0.45 * Math.sin(k * 260) : 1);
    sign.emissiveIntensity = on * 0.75; inside.emissiveIntensity = on * 0.5; lamp('#FFC978', on * 1.6 * m, [win.x, win.y + 0.2, 0.25], 2.4);
  });
}

export function createBag(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { w, h, d, y0 } = BAG, X = w / 2, x = X * 0.93, z = d / 2, y1 = y0 + h, e = 0.016;
  const panel = () => extrude(outline([[-x, y0, 0], [x, y0, 0], [X, y1, 0], [-X, y1, 0]]), 0.03, 0.006);
  kit.add(g, panel(), kit.mat(P, { rough: 0.6, double: true }), { p: [0, 0, z - e] }); kit.add(g, panel(), kit.mat(P, { rough: 0.6, double: true }), { p: [0, 0, -z + e] });
  const tilt = Math.atan((X - x) / h);
  for (const s of [-1, 1]) kit.add(g, rbox(0.03, h, d - 0.03, 0.01, 1), kit.mat(S, { rough: 0.6 }), { p: [s * ((x + X) / 2 - e), y0 + h / 2, 0], r: [0, 0, -s * tilt] });
  kit.add(g, rbox(x * 2, 0.03, d - 0.02), kit.mat(S), { p: [0, y0 + 0.02, 0] });
  const items: { o: THREE.Object3D; y: number; at: number; r: number }[] = [];
  const drop = (o: THREE.Object3D, xx: number, y: number, zz: number, at: number, r: number) => { o.position.set(xx, y, zz); g.add(o); items.push({ o, y, at, r }); };
  const box = new THREE.Group(); kit.add(box, rbox(0.52, 0.52, 0.42, 0.03), kit.mat(I)); kit.add(box, rbox(0.09, 0.535, 0.435, 0.01), kit.mat(P)); drop(box, -0.36, y1 - 0.06, 0, 0.02, 0.16);
  const bottle = new THREE.Group(); kit.add(bottle, lathe([[0, -0.5], [0.15, -0.5], [0.16, -0.46], [0.16, 0.1], [0.06, 0.28], [0.06, 0.46], [0.075, 0.47], [0.075, 0.52], [0, 0.52]]), kit.mat(N)); kit.add(bottle, cyl(0.163, 0.163, 0.26), kit.mat(P), { p: [0, -0.14, 0] }); drop(bottle, 0.12, y1 + 0.02, -0.06, 0.2, -0.12);
  const fruit = new THREE.Group(); kit.add(fruit, ball(0.2), kit.mat(L)); kit.add(fruit, cyl(0.012, 0.01, 0.1, 8), kit.mat(N), { p: [0.01, 0.22, 0] }); drop(fruit, 0.46, y1 + 0.02, 0.06, 0.38, 0.3);
  // Le ticket : une bande souple imprimée, qui se déroule par-dessus le bord.
  const print = kit.texture(128, 512, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 128, 512); c.fillStyle = N; for (let i = 0; i < 7; i++) { c.globalAlpha = 0.75; c.fillRect(16, 70 + i * 42, 40 + ((i * 17) % 26), 9); c.fillRect(90, 70 + i * 42, 22, 9); } c.globalAlpha = 1; c.fillRect(16, 392, 96, 4); c.fillRect(16, 416, 44, 16); c.fillRect(78, 416, 34, 16); c.fillStyle = I; c.beginPath(); c.arc(64, 34, 15, 0, TAU); c.fill(); });
  const path = spline([[0, y1 - 0.5, z - 0.08], [0, y1 - 0.02, z - 0.07], [0, y1 + 0.13, z + 0.03], [0, y1 + 0.02, z + 0.14], [0, y1 - 0.3, z + 0.13], [0, y1 - 0.62, z + 0.2]], 10), seg = path.length - 1, strip = new THREE.PlaneGeometry(0.44, 1, 1, seg);
  const ticket = kit.add(g, strip, kit.mat(P, { map: print, double: true, rough: 0.8, coat: 0 })); ticket.frustumCulled = false;
  const pa = strip.attributes.position as THREE.BufferAttribute, uv = strip.attributes.uv as THREE.BufferAttribute;
  return finish(kit, g, ({ g: k, m }) => {
    items.forEach(({ o, y, at, r }) => { const f = ramp(k, at, at + 0.26), b = f < 0.7 ? (f / 0.7) ** 2 : 1 - Math.sin(((f - 0.7) / 0.3) * Math.PI) * 0.045; o.position.y = y + (1 - b) * 2.5; o.rotation.z = r + (1 - f) * 1.4; o.visible = f > 0 && m > 0.1; });
    const out = smoother(ramp(k, 0.62, 0.98)), n = seg * out;
    for (let i = 0; i <= seg; i++) { const q = clamp(n - i, 0, seg), a = Math.floor(q), f = q - a, p0 = path[a], p1 = path[Math.min(seg, a + 1)]; for (const s of [0, 1]) { const j = i * 2 + s; pa.setXYZ(j, (s ? 0.22 : -0.22) + 0.34, p0[1] + (p1[1] - p0[1]) * f, p0[2] + (p1[2] - p0[2]) * f); uv.setY(j, 1 - i / seg); } }
    pa.needsUpdate = uv.needsUpdate = true; strip.computeVertexNormals(); ticket.visible = out > 0.03 && m > 0.5;
  });
}

export function createBench(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { w, top, d, board, cab } = BENCH, z = d / 2;
  kit.add(g, rbox(w, 0.12, d, 0.025), kit.mat(P), { p: [0, top + 0.06, 0] });
  for (const zz of [-1, 1]) kit.add(g, rbox(0.1, top - FLOOR, 0.1, 0.015), kit.mat(N), { p: [-w / 2 + 0.12, (top + FLOOR) / 2, zz * (z - 0.1)] });
  kit.add(g, slab(board.w, board.h, 0.08, 0.05), kit.mat(S), { p: [0, board.y, board.z] });
  // Les empreintes creusées dans le panneau.
  TOOLS.forEach((t) => kit.add(g, extrude(outline(t.out), 0.03, 0.004), kit.mat('#B9C0DD'), { p: [t.x, t.y, board.z + 0.04], s: [1.12, 1.07, 1] }));
  kit.add(g, rbox(cab.w, top - FLOOR, d - 0.12, 0.02), kit.mat(P), { p: [cab.x, (top + FLOOR) / 2, -0.02] });
  const drawers = [0, 1, 2].map((i) => { const o = new THREE.Group(), y = top - 0.2 - i * 0.34; kit.add(o, rbox(cab.w - 0.1, 0.28, 0.05, 0.02), kit.mat(i === 1 ? I : N), { p: [cab.x, y, z - 0.055] }); kit.add(o, rbox(cab.w - 0.18, 0.2, d - 0.3, 0.01), kit.mat(S), { p: [cab.x, y - 0.02, -0.06] }); g.add(o); return o; });
  const from: { p: V3; r: V3 }[] = [{ p: [-0.95, top + 0.2, 0.2], r: [1.45, 0, 0.9] }, { p: [-0.35, top + 0.19, 0.26], r: [1.5, 0, -1.2] }, { p: [0.1, top + 0.19, 0.16], r: [1.5, 0, 2.1] }, { p: [0.72, top + 0.19, 0.2], r: [1.5, 0, -0.7] }];
  const heads: Record<number, [number, number, number, number]> = { 0: [0.5, 0.21, 0.13, 0.26] };
  const tools = TOOLS.map((t, i) => {
    const o = new THREE.Group(); kit.add(o, extrude(outline(t.out), 0.09, 0.014), kit.mat([P, N, I, N][i]));
    if (heads[i]) kit.add(o, rbox(heads[i][0], heads[i][1], heads[i][2], 0.03), kit.mat(N), { p: [-0.02, heads[i][3], 0] });
    if (i === 2) kit.add(o, cyl(0.1, 0.08, 0.38, 20), kit.mat(I), { p: [0, -0.25, 0] });
    g.add(o); return o;
  });
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), eu = new THREE.Euler();
  return finish(kit, g, ({ g: k, rig, t, reduced }) => {
    drawers.forEach((o, i) => { const f = smoother(ramp(k, 0.55 + i * 0.1, 0.8 + i * 0.1)), out = f * [0.34, 0.2, 0.08][i]; o.position.z = out; rig.bones[5 + i].makeTranslation(0, 0, out); });
    tools.forEach((o, i) => {
      const f = smoother(ramp(k, i * 0.12, 0.42 + i * 0.12)), a = from[i], b: V3 = [TOOLS[i].x, TOOLS[i].y, board.z + 0.11], p = mixP(a.p, b, f), arch = Math.sin(f * Math.PI) * 0.7;
      o.position.set(p[0], p[1] + arch * 0.35 + (f === 0 && !reduced ? Math.sin(t * 2 + i) * 0.012 : 0), p[2] + arch); o.quaternion.slerpQuaternions(qa.setFromEuler(eu.set(...a.r)), qb.identity(), f);
    });
  });
}

export function createPhones(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { w, h, d } = PHONE, z = d / 2;
  const make = (r: number, color: string) => {
    const o = new THREE.Group(); kit.add(o, slab(w, h, d, r), kit.mat(color)); kit.add(o, slab(w - 0.09, h - 0.09, 0.03, r - 0.045), kit.mat(P, { rough: 0.3 }), { p: [0, 0, z - 0.004] });
    kit.add(o, slab(0.86, 0.56, 0.035, 0.05), kit.mat(L), { p: [0, 0.54, z + 0.005] });
    for (const s of [-1, 1]) kit.add(o, slab(0.4, 0.36, 0.035, 0.05), kit.mat(S), { p: [s * 0.22, -0.38, z + 0.005] });
    kit.add(o, slab(0.86, 0.2, 0.045, 0.1), kit.mat(I), { p: [0, -0.78, z + 0.005] }); g.add(o); return o;
  };
  const a = make(0.18, N), b = make(0.1, S);
  return finish(kit, g, ({ g: k, rig, t, reduced }) => {
    const e = backOut(smoother(ramp(k, 0.05, 0.85)), 0.8), bob = reduced ? 0 : Math.sin(t * 1.1) * 0.03 * e;
    a.position.set(-0.64 * e, bob, 0.02); a.rotation.y = 0.24 * e; b.position.set(0.64 * e, -bob, -0.02 - 0.12 * e); b.rotation.y = 0.24 * e; b.visible = e > 0.02;
    [a, b].forEach((o, i) => { o.updateMatrix(); rig.bones[i + 1].copy(o.matrix); });
  });
}

export function createChair(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), all: { m: THREE.Mesh; b: Beam }[] = [];
  const lacquer = kit.mat('#8E97BC', { rough: 0.9, coat: 0 }) as THREE.MeshPhysicalMaterial, cushion = kit.mat('#C6CBE0', { rough: 0.95, coat: 0 }) as THREE.MeshPhysicalMaterial;
  [...CHAIR.legs, ...CHAIR.posts].forEach((b) => all.push({ m: kit.add(g, cyl(b.t, b.t * 0.86, 1, 18), lacquer), b }));
  CHAIR.slats.forEach((b) => all.push({ m: kit.add(g, rbox(0.19, 1, 0.045, 0.02), lacquer), b }));
  const seatGeo = rbox(1.24, 0.11, 1.12, 0.045), seat = kit.add(g, seatGeo, cushion), base = Float32Array.from(seatGeo.attributes.position.array), sp = seatGeo.attributes.position as THREE.BufferAttribute;
  const c0 = new THREE.Color('#8E97BC'), c1 = new THREE.Color(N), d0 = new THREE.Color('#C6CBE0'), d1 = new THREE.Color(I); let last = -1;
  seat.frustumCulled = false;
  return finish(kit, g, ({ g: k, rig, t, reduced }) => {
    const f = backOut(smoother(ramp(k, 0.1, 0.85)), 1.1); rig.g = f; const wob = reduced ? 0 : Math.sin(t * 5.2) * 0.035 * clamp(1 - f * 1.6); g.rotation.z = 0;
    rig.root.multiply(new THREE.Matrix4().makeRotationZ(wob));
    all.forEach(({ m, b }) => between(m, mixP(b.a, b.a2, f), mixP(b.b, b.b2, f)));
    lacquer.color.lerpColors(c0, c1, clamp(f)); lacquer.roughness = 0.9 - 0.66 * clamp(f); lacquer.clearcoat = clamp(f); cushion.color.lerpColors(d0, d1, clamp(f)); cushion.roughness = 0.95 - 0.4 * clamp(f);
    if (Math.abs(f - last) > 1e-4) {
      last = f; const q = CHAIR.seat.old.map((o, i) => mixP(o, CHAIR.seat.now[i], f));
      // L'assise suit ses quatre coins.
      for (let i = 0; i < sp.count; i++) { const u = base[i * 3] / 1.24 + 0.5, v = 0.5 - base[i * 3 + 2] / 1.12; const at = (a: number) => (q[0][a] * (1 - u) + q[1][a] * u) * (1 - v) + (q[3][a] * (1 - u) + q[2][a] * u) * v; sp.setXYZ(i, at(0), at(1) + base[i * 3 + 1], at(2)); }
      sp.needsUpdate = true; seatGeo.computeVertexNormals();
    }
  });
}

export function createCubes(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), base = FLOOR + CUBE / 2, colors = [P, N, P, I, P, N], ray = new THREE.Ray(), inv = new THREE.Matrix4(), pl = new THREE.Plane(new THREE.Vector3(0, 0, 1)), hit = new THREE.Vector3(), sphere = new THREE.Sphere();
  const cubes = CUBES.map((c, i) => { const o = kit.add(g, rbox(CUBE, CUBE, CUBE, 0.05), kit.mat(colors[i])); return { o, x: c.x, y: base + c.y * CUBE, ry: c.ry, home: c, held: false }; });
  // Les icônes gravées sur un cube foncé restent lisibles grâce à une plaque claire.
  cubes.forEach((c, i) => { if (colors[i] !== P) kit.add(c.o, slab(0.56, 0.56, 0.02, 0.08, 0.004), kit.mat(P), { p: [0, 0, CUBE / 2 + 0.004] }); });
  let grab = -1, was = false; const off = { x: 0, y: 0 };
  const support = (i: number, x: number) => { let y = FLOOR; cubes.forEach((q, j) => { if (j !== i && !q.held && Math.abs(q.x - x) < CUBE * 0.86 && q.y < cubes[i].y + CUBE * 0.35) y = Math.max(y, q.y + CUBE / 2); }); return y; };
  return finish(kit, g, ({ g: k, rig, dt, ray: world, m, reduced }) => {
    ray.copy(world).applyMatrix4(inv.copy(rig.root).invert());
    if (input.down && !was && input.zone === 'services' && m > 0.9) {
      let best = Infinity; cubes.forEach((c, i) => { sphere.set(c.o.position, CUBE * 0.62); if (ray.intersectSphere(sphere, hit)) { const d = hit.distanceTo(ray.origin); if (d < best) { best = d; grab = i; } } });
      if (grab >= 0) { input.captured = true; pl.constant = 0; ray.intersectPlane(pl, hit); off.x = cubes[grab].x - hit.x; off.y = cubes[grab].y - hit.y; cubes[grab].held = true; }
    }
    if (!input.down && grab >= 0) { cubes[grab].held = false; grab = -1; input.captured = false; }
    was = input.down;
    if (m <= 0 && grab < 0) cubes.forEach((c) => { c.x = c.home.x; c.y = base + c.home.y * CUBE; c.ry = c.home.ry; });
    // Les cubes tombent toujours en ordre, du bas vers le haut.
    [...cubes.keys()].sort((a, b) => cubes[a].y - cubes[b].y).forEach((i) => {
      const c = cubes[i], fall = ramp(k, i * 0.1, i * 0.1 + 0.36);
      if (c.held && ray.intersectPlane(pl, hit)) { c.x += (clamp(hit.x + off.x, -1.45, 1.45) - c.x) * Math.min(1, dt * 18); c.y += (clamp(hit.y + off.y, base, 1.5) - c.y) * Math.min(1, dt * 18); c.ry *= 0.9; }
      else { const y = support(i, c.x) + CUBE / 2; c.y += (y - c.y) * (reduced ? 1 : Math.min(1, dt * 11)); }
      const h = reduced ? 1 : fall < 0.72 ? (fall / 0.72) ** 2 : 1 - Math.sin(((fall - 0.72) / 0.28) * Math.PI) * 0.05, rise = i < 3 ? 0 : (1 - h) * 0.9;
      c.o.position.set(c.x, c.y + rise, c.held ? 0.18 : 0); c.o.rotation.set(0, c.ry + rise * 0.8, c.held ? Math.sin(c.x * 3) * 0.05 : 0); c.o.updateMatrix(); rig.bones[i + 1].copy(c.o.matrix);
    });
  });
}

export function createLighthouse(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { y0, y1, r0, r1 } = LIGHT;
  const rp: number[] = [], ri: number[] = []; for (let j = 0; j <= 8; j++) for (let i = 0; i <= 80; i++) rp.push(...rockPoint((i / 80) * TAU, j / 8)); for (let j = 0; j < 8; j++) for (let i = 0; i < 80; i++) { const q = j * 81 + i; ri.push(q, q + 81, q + 1, q + 1, q + 81, q + 82); }
  const rock = new THREE.BufferGeometry(); rock.setAttribute('position', new THREE.Float32BufferAttribute(rp, 3)); rock.setIndex(ri); rock.computeVertexNormals();
  kit.add(g, rock, kit.mat(S, { rough: 0.85, coat: 0, double: true })); kit.add(g, cyl(0.62, 0.55, 0.08, 40), kit.mat(P), { p: [0, y0 - 0.02, 0] });
  // Bandes alternées blanc / marine.
  for (let i = 0; i < 5; i++) { const a = i / 5, b = (i + 1) / 5, ra = r0 + (r1 - r0) * a, rb = r0 + (r1 - r0) * b, ya = y0 + (y1 - y0) * a, yb = y0 + (y1 - y0) * b; kit.add(g, lathe([[ra, ya], [rb, yb]], 56), kit.mat(i % 2 ? N : P)); }
  kit.add(g, cyl(0.44, 0.47, 0.07, 48), kit.mat(N), { p: [0, y1 + 0.02, 0] });
  const lampMat = kit.mat('#FFE9B0', { emissive: '#FFC24D', glow: 0, rough: 0.3 }); kit.add(g, cyl(0.2, 0.2, 0.42, 32), lampMat, { p: [0, y1 + 0.28, 0] });
  kit.add(g, lathe([[0.36, 0], [0.33, 0.05], [0.24, 0.2], [0.1, 0.29], [0, 0.31]], 40), kit.mat(I), { p: [0, y1 + 0.5, 0] }); kit.add(g, ball(0.05), kit.mat(N), { p: [0, y1 + 0.83, 0] });
  kit.add(g, slab(0.2, 0.36, 0.06, 0.09), kit.mat(I), { p: [0, y0 + 0.2, r0 - 0.03], r: [-0.1, 0, 0] });
  for (const h of [0.5, 1.02]) kit.add(g, cyl(0.055, 0.055, 0.05, 20), kit.mat(I), { p: [0, y0 + h, r0 + (r1 - r0) * (h / (y1 - y0)) - 0.005], r: [Math.PI / 2 - 0.1, 0, 0] });
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uOn: { value: 0 } },
    vertexShader: 'varying float vL; varying vec3 vN; varying vec3 vV; void main(){ vL = uv.y; vec4 w = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); gl_Position = projectionMatrix * w; }',
    fragmentShader: 'uniform float uOn; varying float vL; varying vec3 vN; varying vec3 vV; void main(){ float e = pow(abs(dot(vN, vV)), 1.3); gl_FragColor = vec4(vec3(1., .955, .78), uOn * e * pow(vL, 1.4) * .8); }',
  });
  const beams = new THREE.Group(); beams.position.y = y1 + 0.28; g.add(beams);
  const cone = new THREE.CylinderGeometry(0.1, 1.25, 7, 40, 1, true); cone.translate(0, -3.5, 0); for (const s of [1, -1]) { const b = new THREE.Mesh(cone, beamMat); b.rotation.z = (s * Math.PI) / 2; b.renderOrder = 3; beams.add(b); }
  const o = finish(kit, g, ({ g: k, t, m, reduced, lamp }) => { const on = smooth(ramp(k, 0.1, 0.45)) * m; beamMat.uniforms.uOn.value = on; lampMat.emissiveIntensity = on * 1.6; lamp('#FFD27A', on * 2.2, [0, y1 + 0.3, 0.5], 5); beams.rotation.y = reduced ? 0.35 : t * 0.55 + k * 1.5; });
  return { ...o, dispose: () => { kit.dispose(); beamMat.dispose(); cone.dispose(); } };
}

function leafGeo(o: V3, side: number, len: number, a: number, yaw: number) {
  const ring = leafOutline(o, side, len, a, yaw), n = 10, pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) { const p = ring[i], q = ring[20 - i], m = mixP(p, q, 0.5); m[2] += Math.sin((i / n) * Math.PI) * 0.035; pos.push(...p, ...m, ...q); }
  for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const v = i * 3 + j; idx.push(v, v + 3, v + 1, v + 1, v + 3, v + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function createPlant(mobile: boolean): SceneObject {
  const kit = new Kit(mobile), g = new THREE.Group(), { r0, r1, y0, y1 } = POT, a = spline(STEM.droop, 10), b = spline(STEM.tall, 10), at = (p: V3[], t: number) => p[Math.round(t * (p.length - 1))], morphs: THREE.Mesh[] = [];
  kit.add(g, lathe([[0, y0], [r0, y0], [r1 - 0.04, y1 - 0.14], [r1 + 0.03, y1 - 0.14], [r1 + 0.03, y1], [r1 - 0.04, y1], [r1 - 0.06, y1 - 0.07], [0, y1 - 0.06]], 56), kit.mat(P));
  kit.add(g, cyl(r1 - 0.06, r1 - 0.06, 0.02), kit.mat('#2B2450', { rough: 1, coat: 0 }), { p: [0, y1 - 0.055, 0] });
  morphs.push(kit.add(g, morph(tube(a, 0.026, 60, 8), tube(b, 0.026, 60, 8)), kit.mat(N)));
  LEAVES.forEach((l, i) => morphs.push(kit.add(g, morph(leafGeo(at(a, l.t), l.side, l.len, l.old, l.yaw), leafGeo(at(b, l.t), l.side, l.len, l.now, l.yaw)), kit.mat(i % 2 ? I : N, { double: true, rough: 0.4 }))));
  const bloom = new THREE.Group(); g.add(bloom);
  for (const [n, r, col, z] of [[6, 0.34, L, 0], [6, 0.25, P, 0.04]] as const) kit.add(bloom, extrude(outline(petals([0, 0, 0], r, n)), 0.05, 0.016, 3), kit.mat(col, { rough: 0.45 }), { p: [0, 0, z], r: [0, 0, z * 13] });
  kit.add(bloom, ball(0.09), kit.mat(I), { p: [0, 0, 0.07] });
  // L'arrosoir passe, verse, s'en va.
  const can = new THREE.Group(); g.add(can);
  kit.add(can, cyl(0.24, 0.21, 0.42, 36), kit.mat(N)); kit.add(can, tube([[-0.2, -0.1, 0], [-0.42, 0.06, 0], [-0.62, 0.26, 0]], 0.04, 20), kit.mat(N)); kit.add(can, cyl(0.045, 0.1, 0.07, 24), kit.mat(P), { p: [-0.65, 0.29, 0], r: [0, 0, 0.8] }); kit.add(can, new THREE.TorusGeometry(0.19, 0.025, 10, 30, Math.PI * 1.15), kit.mat(P), { p: [0.2, 0.06, 0], r: [0, 0, -1.7] });
  const drops = Array.from({ length: 9 }, () => kit.add(g, ball(0.022, 10), kit.mat(L)));
  return finish(kit, g, ({ g: k, rig, t, m, reduced }) => {
    const f = smoother(ramp(k, 0.3, 0.9)), sway = reduced ? 0 : Math.sin(t * 1.2) * 0.012; rig.g = f; morphs.forEach((q) => { q.morphTargetInfluences![0] = f; });
    const e = mixP(a[a.length - 1], b[b.length - 1], f); bloom.position.set(...e); bloom.scale.setScalar(0.38 + 0.68 * backOut(ramp(k, 0.55, 0.95))); bloom.rotation.set((1 - f) * 0.9, 0, (1 - f) * -0.8 + sway * 4);
    const inn = smoother(ramp(k, 0, 0.16)) * (1 - smoother(ramp(k, 0.62, 0.8))), pour = smooth(ramp(k, 0.12, 0.24)) * (1 - smooth(ramp(k, 0.56, 0.66)));
    can.visible = inn > 0.01 && m > 0.2; can.position.set(1.35 + (1 - inn) * 2, 0.55 + (1 - inn) * 0.6, 0.35); can.rotation.z = pour * 0.75;
    drops.forEach((q, i) => { const c = (k * 7 + i / 9) % 1; q.visible = pour > 0.5 && m > 0.5; q.position.set(0.62 - c * 0.34 + Math.sin(i * 4) * 0.05, 0.5 - c * c * 1.12, 0.32 - c * 0.1); });
  });
}
