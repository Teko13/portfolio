import type { Sketch } from '@/scene/shapes/sketch';
import { SITE } from '@/config/content';

const W = 2000, H = 1500;
/** « Garder mon dessin » : une image nette du gribouillis en 3D, sur fond clair. */
export async function keepDrawing(sketch: Sketch, webgl: boolean) {
  const out = document.createElement('canvas'); out.width = W; out.height = H; const c = out.getContext('2d')!; c.fillStyle = '#FBFBFD'; c.fillRect(0, 0, W, H);
  let done = false;
  if (webgl) { try { c.drawImage(await render3D(sketch), 0, 0); done = true; } catch { /* on retombe sur le trait */ } }
  if (!done) { const s = 1000, y0 = H * 0.46; for (const [dx, dy, col] of [[16, 26, 'rgba(28,42,102,.13)'], [0, 0, '#0E1B3D']] as const) { c.strokeStyle = col; c.lineWidth = 22; c.lineCap = c.lineJoin = 'round'; sketch.strokes.forEach((k) => { c.beginPath(); k.forEach(([x, y], i) => (i ? c.lineTo(W / 2 + x * s + dx, y0 - y * s + dy) : c.moveTo(W / 2 + x * s + dx, y0 - y * s + dy))); c.stroke(); }); } }
  c.fillStyle = '#565D78'; c.font = `500 30px ${getComputedStyle(document.body).fontFamily}`; c.textAlign = 'center'; c.fillText(SITE.host, W / 2, H - 64);
  const blob = await new Promise<Blob | null>((r) => out.toBlob(r, 'image/png')); if (!blob) throw new Error('Image indisponible');
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mon-idee-en-orbite.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function render3D(k: Sketch): Promise<HTMLCanvasElement> {
  const [T, { strokesGeometry }, { placeSketch }] = await Promise.all([import('three'), import('@/scene/lib/matter'), import('@/scene/shapes/sketch')]);
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.shadowMap.enabled = true; r.toneMapping = T.NeutralToneMapping;
  const s = new T.Scene(), cam = new T.PerspectiveCamera(28, W / H, 0.1, 50); cam.position.set(0, 0.12, 9); cam.lookAt(0, 0.12, 0);
  const strokes = placeSketch(k, 2.9, 0, 0, 0, 0.05), geo = strokesGeometry(strokes, 2600, 16), mat = new T.MeshPhysicalMaterial({ color: '#0E1B3D', roughness: 0.35, clearcoat: 0.6 }), mesh = new T.Mesh(geo, mat); mesh.castShadow = true; mesh.rotation.set(-0.12, 0.3, 0.03); mesh.position.set(0, 0.2, 0.6); s.add(mesh);
  const last = strokes[strokes.length - 1].pts.at(-1)!, tip = new T.Mesh(new T.SphereGeometry(0.066, 32, 24), new T.MeshBasicMaterial({ color: '#5546C0' })); tip.position.set(...last); mesh.add(tip);
  const wall = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ color: '#1C2A66', opacity: 0.2 })); wall.receiveShadow = true; s.add(wall);
  const key = new T.DirectionalLight('#fff', 3); key.position.set(-3.4, 6.2, 7); key.castShadow = true; key.shadow.mapSize.setScalar(2048); key.shadow.radius = 8; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 0.5, far: 24 }); s.add(key, new T.HemisphereLight('#fff', '#CDD3EA', 1.6));
  r.render(s, cam); const copy = document.createElement('canvas'); copy.width = W; copy.height = H; copy.getContext('2d')!.drawImage(r.domElement, 0, 0); geo.dispose(); mat.dispose(); r.dispose(); r.forceContextLoss(); return copy;
}
