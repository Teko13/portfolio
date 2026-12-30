import { useStory } from '@/store/useStory';
import { clamp, damp, smooth } from './strokes';
import { evaluate, isDark, mixCam, mixLook, type Cam, type Frame, type Look, type Station } from './story';

/**
 * Horloge unique du site. ScrollTrigger écrit `target`, tout le reste en découle.
 * Valeurs mutables, hors de React : aucun setState par image.
 */
export const input = { x: 0, y: 0, down: false, id: -1, captured: false, dx: 0, dy: 0, zone: '', tap: 0, over: false };
export const spin = { yaw: 0, pitch: 0, vy: 0, vp: 0 };
/** Gestes déclenchés par de vrais boutons (équivalents clavier des manipulations). */
export const cues = { pulse: 0, twirl: 0, jump: 0, tilt: 0, look: { mue: 0, personne: 0 } };
export const launch = { t: -1, height: 0, hold: 0 };

/** Points 3D suivis par des étiquettes HTML : x, y en pixels, o = opacité. */
export const anchors = new Map<string, { x: number; y: number; o: number }>();
/** Zone de dessin, en unités monde de la caméra d'accueil. */
export const sheet = { cx: 0, cy: 0, unit: 1, perPx: 0.005 };

export const story = {
  /** La sphère de la plongée, en pixels : le menu adapte sa couleur mot par mot quand elle passe derrière. */
  disc: null as { x: number; y: number; r: number; dark: boolean } | null,
  stations: [] as Station[], vh: 1, target: 0, u: 0, rawScroll: 0, dt: 0.016, time: 0, reduced: false, frame: null as Frame | null, look: null as Look | null, cam: null as Cam | null,
  /** Fondu entre deux états éloignés : ancre, défilement très rapide, sélection directe. */
  blend: { k: 1, dur: 1.15, cam: null as Cam | null, look: null as Look | null, id: 0 },
};

export function setStations(s: Station[], vh: number) { story.stations = s; story.vh = vh; }

/** Repart de l'état affiché et rejoint l'état visé, sans jamais téléporter la ligne. */
export function rejoin(dur = 1.15) { story.blend = { k: 0, dur: useStory.getState().webgl === false ? 0.3 : dur, cam: story.cam, look: story.look, id: story.blend.id + 1 }; }

export function step(dt: number) {
  const s = story; if (!s.stations.length) return;
  s.dt = dt; s.time += dt;
  if (s.reduced) {
    // Mouvement réduit : on se pose toujours sur une étape terminée.
    const near = s.stations.filter((x) => !x.gate).reduce((b, st) => { const d = (x: Station) => (s.target < x.a ? x.a - s.target : s.target > x.b ? s.target - x.b : 0); return d(st) < d(b) ? st : b; });
    s.u = near.a + (near.b - near.a) * 0.9; s.blend.k = 1;
  } else {
    if (Math.abs(s.target - s.u) > 1.25 * s.vh) { if (s.look && (s.blend.k >= 1 || s.blend.k > 0.55)) rejoin(); s.u = s.target; } else s.u = damp(s.u, s.target, 7.5, dt);
    if (Math.abs(s.target - s.u) < 0.05) s.u = s.target;
    s.blend.k = clamp(s.blend.k + dt / s.blend.dur);
  }
  const f = evaluate(s.stations, s.u, s.vh), k = smooth(s.blend.k); s.frame = f;
  s.look = s.blend.k < 1 && s.blend.look ? mixLook(s.blend.look, f.look, k) : f.look;
  s.cam = s.blend.k < 1 && s.blend.cam ? mixCam(s.blend.cam, f.cam, k) : f.cam;
  // Rotation à la main : élan, puis retour en douceur à la pose choisie.
  if (input.down && !input.captured) { spin.vy = damp(spin.vy, input.dx / Math.max(dt, 0.008), 30, dt); spin.vp = damp(spin.vp, input.dy / Math.max(dt, 0.008), 30, dt); spin.yaw += input.dx; spin.pitch = clamp(spin.pitch + input.dy * 0.5, -0.5, 0.6); }
  else { spin.yaw += spin.vy * dt; spin.vy = damp(spin.vy, 0, 2.4, dt); spin.yaw = damp(spin.yaw, Math.round(spin.yaw / (Math.PI * 2)) * Math.PI * 2, Math.abs(spin.vy) < 0.4 ? 1.1 : 0, dt); spin.pitch = damp(spin.pitch, 0, 1.6, dt); }
  input.dx = 0; input.dy = 0;
}
export const toneOf = (l: Look) => (isDark(l.bg) ? 'night' : 'day');
