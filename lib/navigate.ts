'use client';
import type Lenis from 'lenis';
import { rejoin, story } from '@/scene/lib/runtime';
import { settlePoint } from '@/scene/lib/story';
import { useStory } from '@/store/useStory';

/** Navigation directe : on va droit au but, la ligne se redessine jusqu'à la destination. */
export const nav: { lenis: Lenis | null; positions: Record<string, number> } = { lenis: null, positions: {} };

/** `clean` : arrivée derrière un écran blanc, sans rien garder de la vue quittée. */
export function goToY(y: number, focus?: string, clean = false) {
  const main = document.getElementById('contenu'), go = () => {
    if (clean) story.blend.k = 1; else if (story.look && !story.reduced && Math.abs(y - story.u) > 0.4 * story.vh) rejoin(1.25);
    if (nav.lenis) nav.lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
    story.target = y; story.u = y;
    if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
  };
  if (!main || clean || story.reduced || Math.abs(y - window.scrollY) < 40) return go();
  main.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, easing: 'ease-out' }).finished.then(() => { go(); main.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 620, easing: 'ease-out' }); }).catch(go);
}
export function goTo(id: string) {
  const y = nav.positions[id] ?? (() => { const el = document.getElementById(id); return el ? el.getBoundingClientRect().top + window.scrollY : 0; })();
  goToY(Math.max(0, y), id);
  if (location.hash !== `#${id}`) history.replaceState(null, '', id === 'hero' ? location.pathname + location.search : `#${id}`);
}
export function goToStation(id: string, focus?: string) { const s = story.stations.find((x) => x.id === id); if (s) goToY(settlePoint(s), focus); return !!s; }
/** Au doigt, la feuille de l'accueil ne se dessine pas : un geste y fait toujours défiler la page. Même condition dans globals.css. */
export const TOUCH = '(max-width: 900px), (max-aspect-ratio: 1/1), (hover: none) and (pointer: coarse)';
export const isMobile = () => useStory.getState().mobile;
