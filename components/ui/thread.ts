import { launch, story } from '@/scene/lib/runtime';
import { clamp, damp, lerp, smooth, type V2 } from '@/scene/lib/strokes';
import { nav } from '@/lib/navigate';
import { normalize, type Sketch } from '@/scene/shapes/sketch';
import { live, useDrawing } from '@/store/useDrawing';
import { useStory } from '@/store/useStory';

/**
 * Le fil du menu : le voyage de la ligne, en miniature.
 * Il part du dessin du visiteur, passe sous chaque étape dans l'ordre de la page et
 * entoure celle où l'on se trouve. La bille avance avec le défilement. Le fil est tendu :
 * il vibre quand on défile et quand on le touche.
 * Dessiné en 2D, hors de React, et seulement quand quelque chose bouge.
 */
export const STOPS = ['services', 'work', 'about', 'skills', 'budget', 'contact'] as const;
interface Stop { id: string; x: number; cy: number; rx: number; /** Demi-hauteur au-dessus du mot ; en dessous, la boucle descend jusqu'au fil. */ top: number; /** Forme de la boucle : 2 = ellipse, plus = rectangle arrondi. */ n: number; loop: boolean; dip: number; s: number; e: number }

/**
 * Où en est la bille. Chaque étape i occupe deux unités : [2i, 2i+1] le tour du mot,
 * [2i+1, 2i+2] le trajet vers la suivante. De -1 à 0 : le départ, depuis le dessin.
 */
export function progress(y: number, starts: number[], end: number): number {
  const n = starts.length; if (y <= starts[0]) return -1 + clamp(y / Math.max(1, starts[0]));
  for (let i = 0; i < n; i++) { const b = starts[i + 1] ?? end; if (y < b) { const f = (y - starts[i]) / Math.max(1, b - starts[i]); return 2 * i + (f < 0.92 ? f / 0.92 : 1 + (f - 0.92) / 0.08); } }
  return 2 * n;
}

const NODES = 96, STEP = 1 / 120, DAY = { ink: '14,27,61', act: '#5546C0' }, NIGHT = { ink: '243,244,252', act: '#B4A8F2' };
const bow = (v: number, n: number) => Math.sign(v) * Math.abs(v) ** (2 / n);

export function createThread(canvas: HTMLCanvasElement, header: HTMLElement) {
  const ctx = canvas.getContext('2d'); if (!ctx) return null;
  const h = new Float32Array(NODES), v = new Float32Array(NODES);
  let stops: Stop[] = [], W = 0, H = 0, dpr = 1, home = { x: 0, y: 0, size: 32 }, x0 = 0, x1 = 0, flatY = 0, u = -1, acc = 0, lastY = 0, hot = '', mine: Sketch | null = null, version = -1, reveal = 0, drawn = '', stamp = 0, open = false, pointer: V2 | null = null, awake = false;

  let dirty = true;
  const measure = () => {
    dirty = false;
    const box = header.getBoundingClientRect(), mark = header.querySelector('.brand i')!.getBoundingClientRect(); dpr = Math.min(2, devicePixelRatio || 1); W = box.width; H = canvas.offsetHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); home = { x: mark.left + mark.width / 2, y: mark.top + mark.height / 2, size: mark.width };
    const old = new Map(stops.map((s) => [s.id, s])), at = (id: string) => [...header.querySelectorAll<HTMLElement>(`[data-stop='${id}']`)].map((e) => ({ e, r: e.getBoundingClientRect() })).find((q) => q.r.width > 0), cta = at('budget'), small = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)').matches;
    flatY = home.y + (small ? 27 : 20); x0 = home.x + home.size / 2 + 4; x1 = W - parseFloat(getComputedStyle(header).paddingRight);
    stops = STOPS.map((id, i): Stop => {
      const q = at(id), was = old.get(id), keep = { s: was?.s ?? 0, e: was?.e ?? 0 };
      if (q && (id === 'budget' || !small)) { const button = id === 'budget'; return { id, x: q.r.left + q.r.width / 2, cy: q.r.top + q.r.height / 2, rx: q.r.width / 2 + (button ? 6 : 1), top: button ? q.r.height / 2 + 6 : 20, n: button ? 5 : 2.5, loop: true, dip: button && !small ? q.r.height / 2 + 6 - 20 : 0, ...keep }; }
      // Petit écran : les mots sont dans le menu, il reste leurs nœuds sur le fil.
      const left = x0 + 26, right = (cta?.r.left ?? W) - 16; return { id, x: id === 'contact' ? x1 - 24 : lerp(left, right, i / 3.4), cy: home.y, rx: 0, top: 0, n: 2, loop: false, dip: 0, s: 0, e: 0 };
    });
    stamp++;
  };

  /** Hauteur du fil au repos : il s'abaisse pour passer sous le bouton. */
  const rest = (x: number) => { let y = flatY + 0.8 * Math.sin(x * 0.019 + 1); for (const s of stops) if (s.dip) y += s.dip * smooth((s.rx + 26 - Math.abs(x - s.x)) / 24); return y; };
  const node = (x: number) => clamp((x - x0) / Math.max(1, x1 - x0)) * (NODES - 1);
  const wave = (x: number) => { const q = node(x), i = Math.min(NODES - 2, Math.floor(q)); return lerp(h[i], h[i + 1], q - i); };
  const yAt = (x: number) => rest(x) + wave(x);
  /** Tour du mot, tracé à la main : départ et arrivée au même point, sous le mot. */
  const round = (s: Stop, k: number): V2 => {
    const a = k * Math.PI * 2, foot = yAt(s.x), ry = Math.cos(a) < 0 ? s.top : rest(s.x) - s.cy, seed = s.x * 0.37, wob = s.n > 4 ? 0.2 : 1, up = (1 - Math.cos(a)) / 2;
    return [s.x + bow(Math.sin(a), s.n) * (s.rx + wob * 2 * Math.sin(a * 2 + seed) * up), s.cy + bow(Math.cos(a), s.n) * ry + wob * 1.5 * Math.sin(a + seed) * up + (foot - rest(s.x)) * (1 - up)];
  };
  const bead = (): V2 => {
    if (u < 0) { const x = lerp(x0, stops[0].x, clamp(u + 1)); return [x, yAt(x)]; }
    const i = Math.min(stops.length - 1, Math.floor(u / 2)), s = stops[i], next = stops[i + 1]?.x ?? x1, f = u - 2 * i;
    if (!s.loop) { const x = lerp(s.x, next, clamp(f / 2)); return [x, yAt(x)]; }
    if (f <= 1) return s.e > 0 && s.s === 0 ? round(s, Math.min(f, s.e)) : [s.x, yAt(s.x)];
    const x = lerp(s.x, next, clamp(f - 1)); return [x, yAt(x)];
  };

  const line = (pts: V2[]) => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
  const flat = (a: number, b: number): V2[] => { const out: V2[] = []; for (let x = a; x < b; x += 5) out.push([x, yAt(x)]); out.push([b, yAt(b)]); return out; };
  const arc = (s: Stop, a: number, b: number): V2[] => Array.from({ length: 65 }, (_, i) => round(s, lerp(a, b, i / 64)));

  const paint = (night: boolean) => {
    const c = night ? NIGHT : DAY, ink = (a: number) => `rgba(${c.ink},${a})`, k = mine ?? useDrawing.getState().sketch, tip = bead(), i = Math.floor(u / 2);
    ctx.lineCap = ctx.lineJoin = 'round';
    // Le dessin du visiteur, d'où part le fil.
    let len = 0; for (const s of k.strokes) for (let j = 1; j < s.length; j++) len += Math.hypot(s[j][0] - s[j - 1][0], s[j][1] - s[j - 1][1]);
    let left = len * smooth(reveal), last: V2 | null = null; ctx.strokeStyle = ink(1); ctx.lineWidth = 1.9 * Math.min(1, Math.sqrt(9 / Math.max(9, len)));
    for (const s of k.strokes) { const pts: V2[] = []; for (let j = 0; j < s.length && left > 0; j++) { if (j) left -= Math.hypot(s[j][0] - s[j - 1][0], s[j][1] - s[j - 1][1]); pts.push([home.x + s[j][0] * home.size, home.y - s[j][1] * home.size]); } if (pts.length) { line(pts); last = pts[pts.length - 1]; } }
    if (last && reveal >= 1) { ctx.lineWidth = 0.9; ctx.beginPath(); ctx.moveTo(last[0], last[1]); ctx.quadraticCurveTo(last[0], yAt(x0), x0, yAt(x0)); ctx.stroke(); }
    // Le chemin entier, léger, puis la part déjà parcourue.
    ctx.lineWidth = 1.25; ctx.strokeStyle = ink(0.32); line(flat(x0, x1));
    ctx.strokeStyle = ink(0.42); for (const s of stops) if (s.e > s.s) line(arc(s, s.s, s.e));
    if (hot) { const s = stops.find((q) => q.id === hot); if (s && s.e > s.s && stops[i]?.id !== hot) { ctx.strokeStyle = c.act; ctx.lineWidth = 1.9; line(arc(s, s.s, s.e)); } }
    const here = stops[i], inLoop = u >= 0 && here?.loop && u - 2 * i <= 1, xb = inLoop ? here.x : tip[0], path = flat(x0, Math.max(x0 + 0.01, xb)); if (inLoop && here.e > 0 && here.s === 0) path.push(...arc(here, 0, Math.min(u - 2 * i, here.e)));
    ctx.lineWidth = 2; ctx.strokeStyle = ink(1); line(path);
    for (const s of stops) if (s.e - s.s < 0.02) { ctx.beginPath(); ctx.arc(s.x, yAt(s.x), 2.6, 0, 7); ctx.fillStyle = s.x <= xb ? ink(1) : night ? '#5C658C' : '#A9AFC6'; ctx.fill(); }
    // La pointe, indigo comme celle de la grande ligne.
    let back = 0; const tail: V2[] = [tip]; for (let j = path.length - 1; j > 0 && back < 34; j--) { back += Math.hypot(path[j][0] - path[j - 1][0], path[j][1] - path[j - 1][1]); tail.push(path[j - 1]); }
    ctx.strokeStyle = c.act; ctx.lineWidth = 2.4; line(tail); ctx.beginPath(); ctx.arc(tip[0], tip[1], 4.6, 0, 7); ctx.fillStyle = c.act; ctx.fill();
  };

  const tick = (_: number, ms: number) => {
    const P = nav.positions; if (P.head == null || launch.t >= 0) return; if (dirty) measure();
    const dt = Math.min(0.05, ms / 1000), still = story.reduced, y = story.rawScroll, pad = 0.4 * story.vh, d = useDrawing.getState(), now = useStory.getState().section, orbit = P.contact + (P.orbit - P.contact) * 0.55;
    const goal = progress(y, [P.services - pad, P.head, P.about - pad, P.skills - pad, P.budget - pad, P.contact - pad], orbit); u = still || Math.abs(goal - u) < 0.0008 ? goal : damp(u, goal, 9, dt);
    // Les boucles : elles se ferment autour du mot actif ou survolé, puis se défont sans jamais couper le fil.
    let moving = false; for (const s of stops) {
      if (!s.loop) continue; const on = s.id === now || s.id === hot, r = still ? 1 : dt / 0.5;
      if (on) { if (s.s > 0) { s.s = Math.min(1, s.s + r); if (s.s >= 1) s.s = s.e = 0; moving = true; } else if (s.e < 1) { s.e = Math.min(1, s.e + r); moving = true; } }
      else if (s.e >= 1) { s.s = Math.min(1, s.s + r); if (s.s >= 1) s.s = s.e = 0; moving = true; } else if (s.e > 0) { s.e = Math.max(0, s.e - r * 1.4); moving = true; }
    }
    // Le dessin : en direct pendant le geste, retracé quand il change.
    if (live.stroke) { mine = normalize([...d.strokes, live.stroke]); reveal = 1; moving = true; }
    else if (d.version !== version) { reveal = mine ? 1 : 0; mine = null; version = d.version; moving = true; }
    if (reveal < 1) { reveal = still ? 1 : Math.min(1, reveal + dt / 0.9); moving = true; }
    // La corde.
    if (!still) {
      const push = clamp((y - lastY) * 1.5, -110, 110), at = Math.round(node(bead()[0])); if (Math.abs(push) > 2) { for (let j = -2; j <= 2; j++) if (v[at + j] !== undefined) v[at + j] += push * (1 - Math.abs(j) / 3) * 0.5; awake = true; }
      const grab = pointer && pointer[0] > x0 && pointer[0] < x1 && Math.abs(pointer[1] - rest(pointer[0])) < 9 ? pointer : null; if (grab) awake = true;
      if (awake) {
        acc = Math.min(0.05, acc + dt); while (acc >= STEP) {
          acc -= STEP; for (let j = 1; j < NODES - 1; j++) v[j] = (v[j] + (7000 * (h[j - 1] - 2 * h[j] + h[j + 1]) - 90 * h[j]) * STEP) * 0.976;
          for (let j = 1; j < NODES - 1; j++) h[j] = clamp(h[j] + v[j] * STEP, -5, 5);
          if (grab) { const q = node(grab[0]), p = grab[1] - rest(grab[0]); for (let j = 1; j < NODES - 1; j++) { const w = Math.exp(-(((j - q) / 3) ** 2)); if (w > 0.05) { h[j] = lerp(h[j], clamp(p, -5, 5), w * 0.3); v[j] *= 1 - w * 0.5; } } }
        }
        let e = 0; for (let j = 0; j < NODES; j++) e = Math.max(e, Math.abs(h[j]), Math.abs(v[j]) * 0.02); if (e < 0.03 && !grab) { h.fill(0); v.fill(0); awake = false; }
      }
    }
    lastY = y;
    const night = open || document.documentElement.dataset.tone === 'night', disc = open ? null : story.disc, key = `${stamp}|${night}|${u.toFixed(3)}|${hot}|${disc ? [disc.x, disc.y, disc.r].map(Math.round).join() : ''}`;
    if (!moving && !awake && key === drawn) return; drawn = key;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    if (!disc) return paint(night);
    // Quand la sphère d'une plongée passe derrière le menu, le fil change d'encre exactement à son bord.
    for (const inside of [true, false]) { ctx.save(); ctx.beginPath(); ctx.arc(disc.x, disc.y, Math.max(0, disc.r), 0, 7); if (!inside) ctx.rect(0, 0, W, H); ctx.clip('evenodd'); paint(inside ? disc.dark : night); ctx.restore(); }
  };
  return { tick, /** Remesuré à la prochaine image, une seule fois quel que soit le nombre de demandes. */ resize: () => { dirty = true; }, hover: (id: string) => { hot = id; }, point: (p: V2 | null) => { pointer = p; }, menu: (o: boolean) => { open = o; stamp++; } };
}
