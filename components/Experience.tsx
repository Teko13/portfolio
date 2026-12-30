'use client';
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { SiteContent } from '@/config/content';
import { frames } from '@/scene/lib/clock';
import { cues, anchors, input, launch, setStations, sheet, step, story, toneOf } from '@/scene/lib/runtime';
import { buildStations, type Box, type Marks } from '@/scene/lib/story';
import { nav, goTo, goToY, TOUCH } from '@/lib/navigate';
import { useDrawing } from '@/store/useDrawing';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';

const Scene = dynamic(() => import('@/scene/Scene'), { ssr: false });
/* Sans carte graphique (rendu logiciel), la 3D tournerait à quelques images par seconde : on sert les illustrations au trait. `?webgl=1` force la 3D, `?webgl=0` la coupe. */
const hasWebGL = () => { const q = new URLSearchParams(location.search), w = q.get('webgl'); if (w === '0') return false; try { const c = document.createElement('canvas').getContext('webgl2'), info = c?.getExtension('WEBGL_debug_renderer_info'), soft = info ? /swiftshader|llvmpipe|softpipe|basic render|software/i.test(String(c!.getParameter(info.UNMASKED_RENDERER_WEBGL))) : false; c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c && (!soft || w === '1' || q.has('mesure')); } catch { return false; } };

export default function Experience({ content }: { content: SiteContent }) {
  const layer = useRef<HTMLDivElement>(null), svh = useRef<HTMLDivElement>(null), [load, setLoad] = useState(false), webgl = useStory((s) => s.webgl), ready = useStory((s) => s.sceneReady);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger); const root = document.documentElement, set = useStory.getState().set;
    const mq = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)');
    let panels: { el: HTMLElement; a: number; b: number; on: boolean | null }[] = [], width = innerWidth, height = innerHeight, bg = '', tone = '', pinned = false, band = false, marks: Marks | null = null, words: { el: HTMLElement; x: number; y: number; left: number; top: number; reach: number; t: string }[] = [], worded = false; const labels = new Map<string, HTMLElement>();
    root.classList.add('is-live'); if (!matchMedia(TOUCH).matches) useDrawing.getState().restore(); useEstimate.getState().restore();

    const box = (el: Element): Box => { const r = el.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height }; };
    const measure = () => {
      width = innerWidth; height = innerHeight; story.reduced = mq.matches; const V = svh.current!.offsetHeight, one = (n: string) => box(document.querySelector(`[data-mark="${n}"]`)!);
      const mobile = small.matches; if (useStory.getState().mobile !== mobile || useStory.getState().reduced !== mq.matches) set({ mobile, reduced: mq.matches });
      const m0: Marks = { vh: V, hero: one('hero'), deploy: one('deploy'), services: one('services'), work: [...document.querySelectorAll('[data-mark="work"]')].map(box), about: one('about'), skills: one('skills'), budget: one('budget'), contact: one('contact'), orbit: one('orbit') };
      marks = m0; setStations(buildStations(m0, { services: content.services, projects: content.projects, skills: content.skills.length, mobile }), V);
      const S = (id: string) => story.stations.find((s) => s.id === id)!, first = content.projects[0];
      nav.positions = { hero: 0, head: box(document.querySelector('.work-head')!).top + V * (mobile ? 0.14 : -0.1), services: m0.services.top + V * 0.02, work: first ? S(`world:${first.slug}`).a + V * 0.06 : m0.about.top, about: m0.about.top + V * 0.02, skills: m0.skills.top + V * 0.02, budget: m0.budget.top, contact: m0.contact.top, orbit: m0.orbit.top + m0.orbit.h - V };
      // Un panneau n'est visible que pendant sa séquence : jamais deux textes l'un sur l'autre.
      panels = [...document.querySelectorAll<HTMLElement>('[data-panel]')].map((el) => { const [a, b] = el.dataset.panel!.split(',').map(Number), host = el.closest('[data-mark]')!, t = box(host).top; return { el, a: t + a * V, b: t + b * V, on: null }; });
      // Sur mobile, la liste des projets reste posée sous le cercle, puis s'efface quand on y plonge.
      if (mobile) panels.forEach((p) => { if (p.el.classList.contains('work-head')) { const h = box(p.el); p.b = h.top + (useStory.getState().webgl === false ? h.h : 0.33 * V); } });
      if (mobile) document.querySelectorAll<HTMLElement>('.sticky-panel').forEach((el) => {
        // Sur mobile, le texte qui s'en va passerait sur la ligne : il s'efface dès que la séquence se libère.
        const host = el.closest('[data-mark]')!, t = box(host), end = t.top + t.h - V + 0.07 * V, own = panels.find((p) => p.el === el), copy = el.querySelector<HTMLElement>(':scope > .copy');
        if (own) own.b = Math.min(own.b, end); else if (copy) panels.push({ el: copy, a: -Infinity, b: end, on: null });
      });
      // Sur grand écran, l'indication posée sous l'objet s'efface dès que la page repart : elle ne passe jamais devant lui.
      else document.querySelectorAll<HTMLElement>('.world .play').forEach((el) => { const t = box(el.closest('[data-mark]')!); panels.push({ el, a: -Infinity, b: t.top + t.h - V + 0.03 * V, on: null }); });
      words = [...document.querySelectorAll<HTMLElement>(mobile ? '.brand, .burger' : '.brand, .nav nav a:not(.btn)')].map((el) => { const r = el.getBoundingClientRect(); return { el, x: r.left + r.width / 2, y: r.top + r.height / 2, left: r.left, top: r.top, reach: Math.hypot(r.width, r.height) / 2, t: el.dataset.tone ?? '' }; });
      labels.clear(); document.querySelectorAll<HTMLElement>('[data-anchor]').forEach((el) => labels.set(el.dataset.anchor!, el));
      const zone = document.getElementById('feuille')?.getBoundingClientRect(), H = layer.current!.offsetHeight, W = innerWidth, perPx = (2 * 9 * Math.tan((14 * Math.PI) / 180)) / H;
      if (zone) { sheet.perPx = perPx; sheet.unit = Math.min(zone.width, zone.height) * perPx; sheet.cx = (zone.left + zone.width / 2 - W / 2) * perPx; sheet.cy = (H / 2 - (zone.top + scrollY + zone.height / 2)) * perPx; }
      story.target = story.rawScroll = scrollY; if (!story.look) story.u = scrollY;
    };

    const lenis = mq.matches ? null : new Lenis({ lerp: 0.12, smoothWheel: true, anchors: false, autoRaf: false, prevent: (n) => !!n.closest?.('[data-lenis-prevent], dialog') });
    nav.lenis = lenis; lenis?.on('scroll', ScrollTrigger.update);
    const trigger = ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (self) => { story.target = story.rawScroll = self.scroll(); }, onRefresh: (self) => { story.target = story.rawScroll = self.scroll(); } });

    const apply = () => {
      const look = story.look; if (!look) return;
      if (look.bg !== bg && launch.t < 0) { bg = look.bg; root.style.backgroundColor = bg; root.style.setProperty('--bg', bg); }
      if (launch.t < 0) { const t = toneOf(look); if (t !== tone) { tone = t; root.dataset.tone = t; document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg); } }
      // Pendant la plongée, la sphère passe derrière le menu : chaque mot prend la couleur qui se lit sur elle,
      // et change d'encre au milieu d'une lettre s'il le faut, exactement au bord.
      const d = launch.t < 0 ? story.disc : null;
      if (d || worded) { worded = !!d; for (const w of words) { const far = d ? Math.hypot(w.x - d.x, w.y - d.y) : 0, cut = !!d && d.dark !== (tone === 'night') && Math.abs(far - d.r) < w.reach; if (cut) { const ink = (n: boolean) => (n ? '#f3f4fc' : '#0e1b3d'); w.el.style.backgroundImage = `radial-gradient(circle at ${(d!.x - w.left).toFixed(1)}px ${(d!.y - w.top).toFixed(1)}px, ${ink(d!.dark)} ${d!.r.toFixed(1)}px, ${ink(!d!.dark)} ${(d!.r + 1).toFixed(1)}px)`; w.el.dataset.cut = ''; } else if (w.el.dataset.cut != null) { delete w.el.dataset.cut; w.el.style.backgroundImage = ''; }
        const t = !d ? '' : (far < d.r ? d.dark : tone === 'night') ? 'night' : 'day'; if (t !== w.t) { w.t = t; if (t) w.el.dataset.tone = t; else delete w.el.dataset.tone; } } }
      const y = story.rawScroll, st = useStory.getState();
      for (const p of panels) { const on = y >= p.a && y <= p.b; if (on !== p.on) { p.on = on; p.el.dataset.on = on ? '1' : '0'; } }
      const f = story.frame!, near = f.k > 0.5 ? f.to : f.from;
      let i = near.id.startsWith('svc:') ? content.services.findIndex((s) => `svc:${s.slug}` === near.id) : near.id.startsWith('gate') || near.world ? content.services.length - 1 : near.id === 'hero' ? 0 : st.service; if (i < 0) i = 0;
      const sk = story.stations.find((s) => s.id === 'skills')!, n = content.skills.length, q = y < sk.a || y > sk.b ? st.skill : Math.min(n - 1, Math.max(0, Math.floor(((y - nav.positions.skills) / (sk.b - 0.2 * story.vh - nav.positions.skills)) * n)));
      const P = nav.positions, pad = 0.4 * story.vh, sec = y >= P.contact - pad ? (y > P.contact + (P.orbit - P.contact) * 0.55 ? 'orbit' : 'contact') : y >= P.budget - pad ? 'budget' : y >= P.skills - pad ? 'skills' : y >= P.about - pad ? 'about' : y >= P.head ? 'work' : y >= P.services - pad ? 'services' : 'hero';
      if (i !== st.service || sec !== st.section || (q !== st.skill && !pinnedSkill(y))) st.set({ service: i, section: sec, skill: pinnedSkill(y) ? st.skill : q });
      const pin = st.mobile && y >= P.budget - 2 && y < P.contact; if (pin !== pinned) { pinned = pin; root.toggleAttribute('data-pinned', pin); }
      // Là où le texte défile librement, la navigation garde un fond uni.
      const V = story.vh, leaves = (t: Box) => y > t.top + t.h - V + 6 && y < t.top + t.h, dive = (f.gate?.dive ?? 0) > 0;
      const strip = !pin && !dive && !!marks && ((y > 8 && y < marks.hero.top + marks.hero.h) || [marks.deploy, marks.services, ...marks.work, marks.about, marks.skills].some(leaves) || (y > marks.budget.top - V * 0.1 && y < marks.orbit.top - V * 0.1));
      if (strip !== band) { band = strip; root.toggleAttribute('data-band', strip); }
      labels.forEach((el, k) => { const a = anchors.get(k); if (!a) return; const o = a.o > 0.02 ? a.o : 0; el.style.opacity = String(o); el.style.visibility = o ? 'visible' : 'hidden'; if (!o) return; const half = k.startsWith('path:') ? 0 : el.textContent!.length * 4 + 14, x = half ? Math.min(innerWidth - half, Math.max(half, a.x)) : a.x; el.style.transform = `translate3d(${x.toFixed(1)}px, ${a.y.toFixed(1)}px, 0)`; });
    };
    let last = 0;
    const tick = (time: number) => {
      const dt = Math.min(0.1, Math.max(0.001, time - last)); last = time; lenis?.raf(time * 1000);
      step(dt); apply(); if (frames.render && !document.hidden) frames.render(time * 1000, dt);
      if (process.env.NODE_ENV !== 'production' || location.search.includes('mesure')) (window as unknown as Record<string, unknown>).__teko = { story, launch, input, anchors, goTo, goToY, frames, step, cues };
    };
    gsap.ticker.lagSmoothing(0); measure(); gsap.ticker.add(tick);

    // La barre d'adresse mobile change la hauteur : on l'ignore, sinon tout sauterait.
    const onResize = () => { if (innerWidth === width && Math.abs(innerHeight - height) < 160 && small.matches) return; measure(); ScrollTrigger.refresh(); };
    let rt = 0; const ro = new ResizeObserver(() => { clearTimeout(rt); rt = window.setTimeout(() => { measure(); ScrollTrigger.refresh(); }, 120); }); ro.observe(document.getElementById('contenu')!);
    const onMove = (e: PointerEvent) => { input.x = (e.clientX / innerWidth) * 2 - 1; input.y = 1 - (e.clientY / innerHeight) * 2; if (e.pointerType === 'mouse') input.over = true; };
    const onHash = () => { const id = location.hash.slice(1); if (nav.positions[id] != null) goTo(id); };
    const onClick = (e: MouseEvent) => { const a = (e.target as Element).closest?.('a[href^="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return; const id = a.getAttribute('href')!.slice(1); if (nav.positions[id] == null) return; e.preventDefault(); goTo(id); };
    // Au clavier, un élément caché dans une autre séquence ramène à sa séquence.
    const onFocus = (e: FocusEvent) => { const p = (e.target as Element).closest?.<HTMLElement>('[data-panel]'); if (!p || p.dataset.on !== '0' || !(e.target as Element).matches(':focus-visible')) return; const q = panels.find((x) => x.el === p); if (q) goToY(q.a + (q.b - q.a) * 0.5); };
    addEventListener('resize', onResize); addEventListener('pointermove', onMove, { passive: true }); addEventListener('hashchange', onHash); document.addEventListener('click', onClick); document.addEventListener('focusin', onFocus); mq.addEventListener('change', measure);
    document.fonts?.ready.then(() => { measure(); if (location.hash.length > 1) onHash(); });

    const unsub = useStory.subscribe((s, p) => { if (s.webgl !== p.webgl && s.webgl === false) { document.documentElement.dataset.webgl = '0'; setTimeout(measure, 90); } }), gl = hasWebGL(); const mark = () => { document.documentElement.dataset.webgl = useStory.getState().webgl === false ? '0' : '1'; }; set({ webgl: gl }); mark();
    // Le texte d'abord. La scène se charge ensuite, au premier temps mort ou au premier geste.
    let started = false; const start = () => { if (started || !gl) return; started = true; setLoad(true); }; const ric = typeof window.requestIdleCallback === 'function'; const idle = ric ? requestIdleCallback(() => setTimeout(start, 200), { timeout: 2500 }) : window.setTimeout(start, 600); document.getElementById('feuille')?.addEventListener('pointerdown', start, { once: true });
    return () => { unsub(); gsap.ticker.remove(tick); trigger.kill(); lenis?.destroy(); nav.lenis = null; ro.disconnect(); clearTimeout(rt); if (ric) cancelIdleCallback(idle as number); else clearTimeout(idle as number); removeEventListener('resize', onResize); removeEventListener('pointermove', onMove); removeEventListener('hashchange', onHash); document.removeEventListener('click', onClick); document.removeEventListener('focusin', onFocus); mq.removeEventListener('change', measure); root.classList.remove('is-live'); };
  }, [content]);

  return (
    <>
      <div ref={svh} className="svh-probe" aria-hidden="true" />
      <div ref={layer} className="scene-layer" data-ready={ready ? '1' : '0'} aria-hidden="true">{load && webgl ? <Scene content={content} /> : null}</div>
    </>
  );
}
/** Une constellation choisie à la main reste devant tant qu'on ne défile pas franchement. */
export const skillPin = { y: -1 };
const pinnedSkill = (y: number) => { if (skillPin.y < 0) return false; if (Math.abs(y - skillPin.y) > story.vh * 0.12) { skillPin.y = -1; return false; } return true; };
