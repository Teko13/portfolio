'use client';
import { useThree, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { SiteContent } from '@/config/content';
import { nav } from '@/lib/navigate';
import { describeRocket } from '@/lib/rocket';
import { DEFAULT_STROKES, live, useDrawing } from '@/store/useDrawing';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';
import { Line, rig, type Rig } from './lib/line';
import { flowTime, type Ctx, type SceneObject } from './lib/matter';
import { anchors, cues, input, launch, sheet, spin, story } from './lib/runtime';
import { isDark, mixCam, mixLook, type Cam, type Look } from './lib/story';
import { bake, clamp, damp, lerp, ramp, smooth, smoother, type Baked, type V2, type V3 } from './lib/strokes';
import { createApp, createBag, createBench, createChair, createCubes, createLighthouse, createPhones, createPlant, createShop, createWindow } from './objects/services';
import { createAero, createAplomb, createCertiscan, createMinaude, createMue, createPersonne, createSillage } from './objects/projects';
import { createCentauri, createGeneric, createPassions, createPath, createSatellite, createSkills } from './objects/worlds';
import { createRocket } from './objects/rocket';
import { createGate, createSky } from './objects/sky';
import { shapeOf, signatureWidth, type ShapeCtx } from './shapes';
import { trailInto, PAD_Y } from './shapes/rocket';
import { pathNodes } from './shapes/worlds';
import { writeSignature } from './shapes/writing';

const v = new THREE.Vector3(), quat = new THREE.Quaternion(), euler = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), box = new THREE.Vector3(), inv = new THREE.Matrix4();
export const ORBIT_LOOK: Look = { bg: '#070D20', ink: '#E8EAF8', tip: '#A79BEA', env: 0.75, key: 1.3, wallZ: -1.1, wall: 0, floor: 0, stars: 1, alt: 1 };
/** Altitude de la fusée, en fonction du seul temps de vol. */
export const altitude = (t: number, ignition: number) => { const k = t - ignition - 1; return k <= 0 ? 0 : 0.62 * k ** 2.15; };
export const FLIGHT = { release: 6.3, done: 9.2 };

/** Le chef d'orchestre : une image = un état du récit, appliqué dans l'ordre. */
export function Director({ content }: { content: SiteContent }) {
  const { gl, scene, camera: cam0, size } = useThree(), camera = cam0 as THREE.PerspectiveCamera;
  const mobile = useStory((s) => s.mobile);

  const world = useMemo(() => {
    const line = new Line(mobile ? 512 : 1024, mobile ? 6 : 9), sky = createSky(mobile), gate = createGate(), root = new THREE.Group();
    const key = new THREE.DirectionalLight('#FFFFFF', 1.6); key.position.set(-3.4, 6.2, 7); key.castShadow = true; key.shadow.mapSize.setScalar(mobile ? 1024 : 2048); key.shadow.radius = mobile ? 5 : 7; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.018;
    const sc = key.shadow.camera; sc.left = -5; sc.right = 5; sc.top = 4.6; sc.bottom = -4.6; sc.near = 0.5; sc.far = 24;
    const hemi = new THREE.HemisphereLight('#FFFFFF', '#E3E5EF', 0.5), lamp = new THREE.PointLight('#FFFFFF', 0, 5, 1.5);
    // Le papier n'est jamais dessiné : on n'en voit que les ombres, donc il se fond exactement dans la page.
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ color: '#1C2A66', opacity: 0.2 })), floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ color: '#1C2A66', opacity: 0.2 }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -1.255; wall.receiveShadow = floor.receiveShadow = true; wall.renderOrder = floor.renderOrder = -4;
    root.add(line.mesh, line.tip, sky.group, gate.mesh, key, key.target, hemi, lamp, wall, floor);
    return { line, sky, gate, root, key, hemi, lamp, wall, floor, objects: new Map<string, SceneObject>(), shown: new Map<string, { m: number; g: number }>() };
  }, [mobile]);

  useEffect(() => { scene.add(world.root); return () => { scene.remove(world.root); world.objects.forEach((o) => o.dispose?.()); world.objects.clear(); world.line.dispose(); world.sky.dispose(); world.gate.dispose(); [world.wall, world.floor].forEach((m) => { m.geometry.dispose(); (m.material as THREE.Material).dispose(); }); }; }, [scene, world]);

  const px = useMemo(() => (p: THREE.Vector3) => { box.copy(p).project(camera); return { x: (box.x * 0.5 + 0.5) * size.width, y: (-box.y * 0.5 + 0.5) * size.height }; }, [camera, size]);
  const state = useMemo(() => ({ spec: describeRocket(useEstimate.getState().sel), selRef: useEstimate.getState().sel, seenBlend: 0, keys: new Map<string, string>(), lift: 0, reveal: 0, idle: 0, heroMode: '', heroVersion: -1, heroStrokes: null as V2[][] | null, heroBake: null as Baked | null, heroKey: '', extent: 0, turn: 0, turnV: 0, turnX: 0, queue: [] as string[], lastFar: 0, flight: '', drift: 0, tilt: 0 }), []);
  const ctx: Ctx = useMemo(() => ({ m: 0, g: 0, t: 0, dt: 0, rig: rig(''), reduced: false, mobile, camera, ray: new THREE.Ray(), lamp: () => {} }), [mobile, camera]);

  const make = (id: string): SceneObject | null => {
    const k = () => { const d = useDrawing.getState(); return { k: d.sketch, v: d.version }; };
    if (id.startsWith('world:')) { const p = content.projects.find((q) => q.slug === id.slice(6)); return !p ? null : p.world.kind === 'generic' ? createGeneric(mobile, p, () => useStory.getState().other) : WORLDS[p.world.kind](mobile); }
    switch (id) {
      case 'window': return createWindow(mobile); case 'app': return createApp(mobile); case 'shop': return createShop(mobile); case 'bag': return createBag(mobile); case 'bench': return createBench(mobile); case 'phones': return createPhones(mobile);
      case 'chair': return createChair(mobile); case 'cubes': return createCubes(mobile); case 'lighthouse': return createLighthouse(mobile); case 'plant': return createPlant(mobile);
      case 'passions': return createPassions(mobile, k); case 'path': return createPath(mobile, pathNodes(content.diplomas.length), content.diplomas.map((_, i) => `path:${i}`), px); case 'satellite': return createSatellite(mobile, k);
      case 'skills': return createSkills(mobile, content.skills, () => useStory.getState().skill, px); case 'rocket': return createRocket(mobile, () => state.spec, k); default: return null;
    }
  };
  // De nouvelles données : les objets qui en dépendent seront refaits à leur prochaine apparition.
  const fed = useRef(content); useEffect(() => { if (fed.current === content) return; fed.current = content; world.objects.forEach((o, id) => { if (id !== 'skills' && id !== 'path' && !id.startsWith('world:')) return; world.root.remove(o.group); o.dispose?.(); world.objects.delete(id); world.shown.delete(id); }); }, [content, world]);
  const ensure = (id: string) => {
    let o = world.objects.get(id); if (o) return o; const made = make(id); if (!made) return null; o = made;
    o.group.matrixAutoUpdate = false; o.group.visible = false; world.objects.set(id, o); world.root.add(o.group); return o;
  };

  /** Page d'accueil : le tracé vit en « unités de feuille », puis se décolle du papier. */
  const hero = (dt: number, t: number, reduced: boolean): { baked: Baked; r: Rig } => {
    const d = useDrawing.getState(), s = state, r = rig('hero'), away = story.u > 0.03 * story.vh;
    if (d.mode === 'idle' && !d.mine) {
      if (d.strokes !== s.heroStrokes) s.idle = 0;
      // On laisse le temps de prendre le crayon ; sur mobile, où l'on ne dessine pas, l'ampoule commence tout de suite.
      const wait = mobile ? 0.4 : 3; s.idle += dt; const c = reduced ? 3 : s.idle < wait ? -1 : (s.idle - wait) % 10.2;
      const want = away ? 1 : c < 0 ? 0 : c < 2.8 ? smooth(c / 2.8) * 0.4 + (c / 2.8) * 0.6 : c < 7.6 ? 1 : 1 - smoother((c - 7.6) / 1.5);
      s.reveal = away ? damp(s.reveal, 1, 5, dt) : reduced ? 1 : want; s.lift = damp(s.lift, away || (c > 3 && c < 7) ? 1 : 0, 3.2, dt);
    } else { s.reveal = 1; s.lift = d.mode === 'drawing' ? damp(s.lift, 0, 16, dt) : damp(s.lift, 1, reduced ? 60 : 3.4, dt); }
    const key = `${d.version}|${d.mode}|${live.stroke?.length ?? 0}`;
    if (d.strokes !== s.heroStrokes || key !== s.heroKey) {
      // Tout recommencer ou choisir un dessin tout prêt : la ligne se redessine, elle ne saute pas.
      if (s.heroStrokes && d.mode !== 'drawing' && (d.version !== s.heroVersion) && (d.strokes.length !== s.heroStrokes.length + 1 || !d.mine)) world.line.freeze(0.9);
      if (d.mode === 'drawing' && s.heroMode !== 'drawing' && !s.heroStrokes?.length === false && s.heroStrokes === DEFAULT_STROKES) world.line.freeze(0.28);
      s.heroStrokes = d.strokes; s.heroKey = key; s.heroVersion = d.version; s.heroMode = d.mode;
      const all = live.stroke ? [...d.strokes, live.stroke] : d.strokes, u = sheet.unit; s.extent = 0; all.forEach((p) => p.forEach(([, y]) => { s.extent = Math.max(s.extent, Math.abs(y)); })); s.heroBake = bake(all.map((p) => ({ pts: p.map(([x, y]): V3 => [x * u, y * u, 0]), r: mobile ? 0.032 : 0.026 })), world.line.n);
    }
    // Le papier défile avec la page tant que le dessin n'est pas reparti.
    const scroll = Math.min(story.rawScroll, story.vh * 0.35) * sheet.perPx, L = s.lift, breathe = reduced ? 0 : Math.sin(t * 0.9) * 0.02 * L;
    if (d.tool === 'turn' && input.zone === 'hero' && input.down) { s.turnV = input.x - s.turnX; s.turn += s.turnV * 3.4; } else { s.turnV *= Math.exp(-3 * dt); s.turn += s.turnV * 3.4; if (d.tool !== 'turn' || away) s.turn = damp(s.turn, Math.round(s.turn / (Math.PI * 2)) * Math.PI * 2, 3, dt); } s.turnX = input.x;
    euler.set(-0.1 * L + breathe, (0.26 + 0.1 * (reduced ? 0 : Math.sin(t * 0.55))) * L + s.turn, 0.03 * L); quat.setFromEuler(euler);
    r.root.compose(v.set(sheet.cx, sheet.cy + scroll + breathe, 0.004 + 0.44 * L), quat, box.setScalar(1 - L * (1 - Math.min(1, 0.4 / Math.max(0.01, s.extent))))); r.rs = 1 + 0.18 * L;
    return { baked: s.heroBake!, r };
  };

  useFrame(() => {
    const f = story.frame; if (!f || !story.look || !story.cam) return;
    const { line, objects, shown } = world, dt = story.dt, t = story.time, reduced = story.reduced, s = state; flowTime.value = reduced ? 0 : t;
    const est = useEstimate.getState().sel; if (est !== s.selRef) { s.selRef = est; s.spec = describeRocket(est); }
    const drawing = useDrawing.getState(), sc: ShapeCtx = { sketch: drawing.sketch, version: drawing.version, mobile, content, rocket: s.spec, look: cues.look };

    /* 1. Vol : le décollage prend la main sur le défilement. */
    let look: Look = story.look, cam: Cam = story.cam; const past = story.rawScroll - (nav.positions.contact ?? 1e9);
    // Sur mobile, la fusée remonte avec la page pour laisser toute la place au formulaire.
    if (mobile && past > 0) { const w = f.from.id === 'contact' ? 1 - smoother(f.k) : f.to.id === 'contact' ? 1 : 0; if (w) cam = { ...cam, sy: cam.sy + (past / story.vh) * 2 * w }; } const flying = launch.t >= 0; let k0 = 0, released = 0;
    if (flying) {
      launch.t += dt; launch.height = altitude(launch.t, launch.hold); k0 = launch.t - launch.hold; released = k0 >= FLIGHT.release ? smoother(ramp(k0, FLIGHT.release, FLIGHT.release + 1.8)) : 0;
      const up = smooth(ramp(k0, 1.6, 5.4)), center = smoother(ramp(launch.t, 0.1, 1.6)); look = mixLook(look, ORBIT_LOOK, up);
      const wide: Cam = { p: [0, 0.35, mobile ? 17 : 10.4], t: [0, 0.4, 0], fov: 28, sx: 0, sy: 0.02 }, final: Cam = { p: [0, 0.1, mobile ? 15 : 9], t: [0, 0, 0], fov: 28, sx: 0, sy: 0.08 }; cam = mixCam(mixCam(cam, wide, center), final, released);
    } else if (launch.height !== 0) launch.height = 0;

    /* 2. Caméra. Un décalage optique place l'objet à côté du texte sans le déformer. */
    const aspect = size.width / size.height, half = Math.tan((cam.fov * Math.PI) / 360), dist = Math.hypot(cam.p[0] - cam.t[0], cam.p[1] - cam.t[1], cam.p[2] - cam.t[2]);
    const homey = f.from.shape === 'hero' ? 1 - f.k : 0, need = mobile ? 1.36 : 1.72, room = half * dist * aspect * (1 - Math.abs(cam.sx)), fit = flying ? 1 : lerp(Math.max(1, need / Math.max(0.2, room)), 1, homey);
    const sway = reduced || mobile ? 0 : (1 - homey) * 0.16; camera.position.set(cam.t[0] + (cam.p[0] - cam.t[0]) * fit + input.x * sway, cam.t[1] + (cam.p[1] - cam.t[1]) * fit + input.y * sway * 0.5, cam.t[2] + (cam.p[2] - cam.t[2]) * fit);
    camera.lookAt(cam.t[0], cam.t[1], cam.t[2]); camera.fov = cam.fov; camera.aspect = aspect; camera.near = 0.1; camera.far = 90; camera.updateProjectionMatrix(); camera.projectionMatrix.elements[8] = -cam.sx; camera.projectionMatrix.elements[9] = -cam.sy; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert(); camera.updateMatrixWorld();
    v.set(input.x, input.y, 0.5).unproject(camera); ctx.ray.origin.copy(camera.position); ctx.ray.direction.copy(v).sub(camera.position).normalize();

    /* 3. Pose de chaque tracé, puis volumes : les pièces mobiles sont à jour avant la ligne. */
    const pose = (id: string) => {
      const st = f.from.shape === id ? f.from : f.to.shape === id ? f.to : null, r = rig(id); if (id === 'hero') return;
      const still = reduced || flying, idle = still || id === 'loop' ? 0 : Math.sin(t * 0.5) * 0.05, free = id === 'teko' || id === 'gate' || id === 'signature' || id === 'path' ? 0 : 1, sky = id === 'skills' || id === 'passions' || id === 'satellite';
      let yaw = (st?.yaw ?? 0) + idle * free + (sky ? 0 : spin.yaw * free), y = 0, z = 0, x = 0, sca = 1; const pitch = sky ? 0 : spin.pitch * free;
      if (id === 'satellite') {
        // Un dessin très large rétrécit un peu pour tenir en entier sur un écran étroit.
        const fits = mobile ? Math.min(0.92, 3.05 / (2 * (Math.max(0.3, drawing.sketch.w * 0.625 + 0.12) + 1.02))) : 1;
        const g = flying ? 0 : f.from.id === 'signature' ? 1 : f.to.id === 'signature' ? smoother(f.k) : 0; yaw = -0.3 + (reduced ? 0 : t * 0.16);
        // En vol, le dessin sort de la coiffe et se déplie ; au pied de page, il passe lentement.
        if (flying) { sca = fits * (0.16 + 0.84 * released); y = lerp(PAD_Y + (s.spec.flankY + s.spec.flankH + 0.28) * s.spec.scale, 0.12, released); } else { const p = reduced ? 0.72 : (t * 0.018 + 0.62) % 1.3; x = g * (p * 2 - 1.15) * (mobile ? 1.9 : 3.5); y = 0.12 + g * (mobile ? 2.1 : 1.28) + g * Math.sin(p * 3) * 0.12; z = -g * 1.6; sca = fits * (1 - g * 0.5); }
      }
      if (id === 'rocket') { y = flying && released > 0 ? -((Math.max(0, k0 - FLIGHT.release) * 1.35) ** 2) : -(1 - (1 - look.alt) ** 2) * 11 * (flying ? 0 : 1); if (flying) yaw = lerp(yaw, 0, smoother(ramp(launch.t, 0, 1))); }
      if (id === 'signature') { y = mobile ? 0.15 : 0; const over = !reduced && input.over && input.zone === 'footer' && input.y > -0.45; s.tilt = damp(s.tilt, over ? 1 : 0, 4, dt); yaw = input.x * 0.42 * s.tilt; z = 0.35 * s.tilt; }
      r.root.compose(v.set(x, y, z), quat.setFromEuler(euler.set(pitch + (id === 'signature' ? -0.02 - input.y * 0.3 * s.tilt : 0), yaw, 0)), box.setScalar(sca)); r.rs = id === 'satellite' ? sca : r.rs;
      if (id === 'signature') { const { dot } = signature(mobile); anchors.set('dot', { ...px(v.set(...dot).applyMatrix4(r.root)), o: f.to.id === 'signature' && f.k === 0 ? smooth(ramp(story.u, f.to.a - story.vh * 0.02, f.to.a + story.vh * 0.02)) : 0 }); }
    };
    world.lamp.intensity = 0;
    const wanted = new Map(Object.entries(f.levels)); if (flying) { wanted.set('rocket', { m: 1, g: 1 }); if (released > 0) wanted.set('satellite', { m: released, g: 1 }); }
    wanted.forEach((_, id) => { pose(id); ensure(id); }); shown.forEach((_, id) => { if (!wanted.has(id)) pose(id); });
    // Repère de l'écran du projet : les coins réels de l'élément HTML, ramenés dans la scène.
    const project = [f.from, f.to].find((x) => x.world);
    if (project?.world) {
      const el = document.getElementById(`ecran-${project.world}`), r = rig(`world:${project.world}`).bones[1];
      // Sur mobile, le cadre reste sous l'objet quand la page repart : il ne remonte pas devant lui.
      if (el) { const b = el.getBoundingClientRect(), up = mobile ? Math.max(0, -(el.closest('.sticky-panel')?.getBoundingClientRect().top ?? 0)) : 0, d = Math.min(7, dist * fit * 0.8), hh = half * d, x = ((b.left + b.width / 2) / size.width) * 2 - 1, y = 1 - ((b.top + up + b.height / 2) / size.height) * 2; v.set((x - cam.sx) * hh * aspect, (y - cam.sy) * hh, -d).applyMatrix4(camera.matrixWorld); r.compose(v, camera.quaternion, box.set(((b.width + 8) / size.width) * 2 * hh * aspect, ((b.height + 8) / size.height) * 2 * hh, 1)).premultiply(inv.copy(rig(`world:${project.world}`).root).invert()); }
    }
    objects.forEach((o, id) => {
      const w = wanted.get(id) ?? { m: 0, g: 0 }, cur = shown.get(id) ?? { m: 0, g: 0 };
      // La matière suit le défilement ; le geste, lui, se joue toujours assez lentement pour être compris.
      cur.m = reduced ? w.m : damp(cur.m, w.m, w.m < cur.m ? 11 : 9, dt); if (Math.abs(cur.m - w.m) < 0.004) cur.m = w.m;
      const step = reduced ? 1 : dt / 2.1; cur.g = w.m === 0 && cur.m < 0.02 ? 0 : reduced ? 1 : cur.g + clamp(w.g - cur.g, -step * 1.6, step); if (story.blend.k < 0.6 && !reduced) cur.g = Math.min(cur.g, 0.02);
      const was = o.group.visible; o.group.visible = cur.m > 0.002; if (!o.group.visible && !was) { shown.delete(id); if (id === 'cubes' || id.startsWith('world:')) { ctx.m = 0; ctx.g = 0; ctx.rig = rig(id); ctx.t = t; ctx.dt = dt; o.update(ctx); } return; }
      shown.set(id, cur); const r = rig(id); Object.assign(ctx, { m: cur.m, g: cur.g, t, dt, rig: r, reduced });
      ctx.lamp = (color, power, at, reach = 5) => { world.lamp.color.set(color); world.lamp.intensity = power; world.lamp.distance = reach; world.lamp.position.set(...at).applyMatrix4(r.root); };
      o.update(ctx); o.group.matrix.copy(r.root); o.group.matrixWorldNeedsUpdate = true;
    });

    /* 4. La ligne. */
    if (story.blend.id !== s.seenBlend) { s.seenBlend = story.blend.id; if (!flying) line.freeze(story.blend.dur); }
    const stage = !flying ? '' : k0 < 0.75 ? 'rocket' : k0 < FLIGHT.release ? 'trail' : 'satellite'; if (stage !== s.flight) { if (s.flight || stage) { if (stage !== 'rocket') line.freeze(stage === 'trail' ? 0.75 : 1.5); } s.flight = stage; }
    const get = (id: string) => { if (id === 'hero') { const h = hero(dt, t, reduced); return { baked: h.baked, r: h.r, key: '' }; } const q = shapeOf(id, sc, line.n); return { baked: q.baked, r: rig(id), key: q.key }; };
    if (stage === 'trail') line.raw((p, r, n) => trailInto(p, r, n, Math.min(launch.height, 14) + 0.02, t, PAD_Y + 0.03 - Math.min(launch.height, 14)), dt);
    else {
      const A = get(stage || f.from.shape), moving = !stage && f.k > 0 && f.to !== f.from, B = moving && f.to.shape !== f.from.shape ? get(f.to.shape) : null;
      // Le contenu d'un tracé a changé (dessin, choix de l'estimateur) : la ligne rejoint sa nouvelle forme.
      for (const [id, q] of [[stage || f.from.shape, A], [f.to.shape, B]] as const) if (q?.key) { const old = s.keys.get(id); if (old && old !== q.key && !reduced && line.freezeK >= 0.5) line.freeze(0.8); s.keys.set(id, q.key); }
      if (reduced) line.freezeK = 1;
      const lead = B && f.k > 0.5 ? B : A; line.uniforms.uCut.value = (B && f.k > 0.5 ? f.to : f.from).world ? frameEnd(lead.baked) : 0;
      line.compose(A.baked, A.r, B?.baked ?? null, B?.r ?? null, f.k, dt, f.i * 1.7);
      if (f.from.shape === 'hero' && !B && s.reveal < 0.9999) reveal(line, s.reveal);
    }
    const glow = flying ? 0.55 * ramp(k0, 0, 1) : look.bg === '#0E1B3D' || look.alt > 0.5 || look.stars > 0.7 ? 0.35 : 0;
    line.uniforms.uGlow.value = damp(line.uniforms.uGlow.value, glow, 4, dt); const beat = (t * 0.16) % 1.6; line.uniforms.uSpark.value = reduced || f.from.shape === 'hero' ? -1 : beat; line.upload(look.ink, look.tip, look.bg, reduced ? 0 : t, f.from.shape === 'hero' && !f.k ? 1.55 : 1.15);

    /* 5. Lumière, papier, ciel, passage entre deux mondes. */
    scene.environmentIntensity = look.env; world.key.intensity = look.key * 1.75; world.hemi.intensity = 0.3 + look.env * 0.5;
    const night = look.stars > 0.4; const wm = world.wall.material as THREE.ShadowMaterial, fm = world.floor.material as THREE.ShadowMaterial; wm.opacity = look.wall * 0.2; fm.opacity = look.floor * (night ? 0.42 : 0.17); fm.color.set(night ? '#02040C' : '#1C2A66'); world.wall.visible = wm.opacity > 0.003; world.floor.visible = fm.opacity > 0.003 && launch.height < 0.5 && look.alt < 0.02; world.wall.position.z = look.wallZ;
    if (flying) s.drift += dt * Math.min(9, launch.height); world.sky.update(look.stars, look.alt, t, gl.getPixelRatio(), s.drift + look.alt * 5); world.sky.group.position.set(camera.position.x * 0.9, 0, 0);
    const gate = world.gate; if (f.gate && !flying && story.blend.k > 0.85) { const c = f.gate.color, u = (gate.mesh.material as THREE.ShaderMaterial).uniforms; u.uC.value.setRGB(...([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255) as V3), THREE.LinearSRGBColorSpace); u.uF.value = 1 - smooth(ramp(f.gate.dive, 0.2, 0.8)); const D = camera.position.length(); gate.mesh.scale.setScalar(Math.max(0.0001, lerp(smoother(f.gate.grow), D * 0.985, f.gate.dive))); gate.mesh.visible = f.gate.grow > 0.01;
      const at = DISC.set(0, 0, 0).project(camera), H = size.height, sin = Math.min(0.9999, gate.mesh.scale.x / D);
      story.disc = { x: ((at.x + 1) / 2) * size.width, y: ((1 - at.y) / 2) * H, r: (Math.tan(Math.asin(sin)) / Math.tan((camera.fov * Math.PI) / 360)) * (H / 2), dark: isDark(c) };
    } else { gate.mesh.visible = false; story.disc = null; }

    /* 6. Préparer la suite par petites tranches, libérer ce qui est loin. */
    if (t - s.lastFar > 0.35 && !flying && story.blend.k >= 1) {
      s.lastFar = t; const S = story.stations, near = new Set<string>(); for (let i = Math.max(0, f.i - 1); i <= Math.min(S.length - 1, f.i + 3); i++) near.add(S[i].shape); S[f.i].with?.forEach((x) => near.add(x)); if (S[f.i].shape === 'rocket') near.add('satellite');
      const next = [...near].find((id) => id !== 'hero' && !objects.has(id) && make !== null && BUILDABLE(id)); if (next) { const o = ensure(next); if (o) { o.group.visible = true; gl.compile(o.group, camera, scene); o.group.visible = false; } shapeOf(next, sc, line.n); }
      objects.forEach((o, id) => { if (!near.has(id) && !shown.has(id) && id !== 'rocket') { o.dispose?.(); world.root.remove(o.group); objects.delete(id); } });
    }
  });
  return null;
}
const WORLDS = { centauri: createCentauri, aero: createAero, mue: createMue, minaude: createMinaude, sillage: createSillage, personne: createPersonne, aplomb: createAplomb, certiscan: createCertiscan };
const DISC = new THREE.Vector3();
const BUILDABLE = (id: string) => !['loop', 'gate', 'teko', 'signature'].includes(id);
const sigs = new Map<boolean, ReturnType<typeof writeSignature>>();
const signature = (mobile: boolean) => { let q = sigs.get(mobile); if (!q) sigs.set(mobile, (q = writeSignature(signatureWidth(mobile), 0.024, mobile))); return q; };

/** Part de la ligne occupée par le cadre de l'écran, au début du tracé d'un monde. */
const ends = new WeakMap<Baked, number>();
function frameEnd(b: Baked) { let e = ends.get(b); if (e === undefined) { let i = 0; while (i < b.n && b.boneA[i] === 1) i++; ends.set(b, (e = i / b.n)); } return e; }

/** N'affiche que le début du tracé : la ligne se dessine, sa pointe en tête. */
function reveal(line: Line, k: number) {
  const { pos, rad, n } = line, e = Math.max(0.0015, k) * (n - 1), p = pos.slice(), r = rad.slice(), dot = clamp(1 - k * 60);
  for (let i = 0; i < n; i++) { const q = (i / (n - 1)) * e, a = Math.floor(q), b = Math.min(n - 1, a + 1), f = q - a; for (let c = 0; c < 3; c++) pos[i * 3 + c] = p[a * 3 + c] + (p[b * 3 + c] - p[a * 3 + c]) * f; rad[i] = Math.max(r[a] + (r[b] - r[a]) * f, dot * r[Math.floor(n / 2)] * 0.6); }
}
