'use client';
import { useEffect, useRef, useState } from 'react';
import { input, launch } from '@/scene/lib/runtime';
import type { V2 } from '@/scene/lib/strokes';
import { live, useDrawing } from '@/store/useDrawing';
import { useStory } from '@/store/useStory';
import { goTo, goToY, TOUCH } from '@/lib/navigate';
import { story } from '@/scene/lib/runtime';

const toPath = (s: V2[]) => (s.length === 1 ? `M${s[0][0]} ${-s[0][1]}h.002` : `M${s.map(([x, y]) => `${x.toFixed(4)} ${(-y).toFixed(4)}`).join('L')}`);

export default function Hero({ available }: { available: boolean }) {
  return (
    <section id="hero" data-mark="hero" className="hero" tabIndex={-1} aria-labelledby="titre">
      <div className="hero-copy" data-panel="-1,0.34">
        <h1 id="titre">Ton site ou ton appli, <span>de l&apos;idée à la mise en ligne.</span></h1>
        <div className="hero-text">
          {available ? <p className="chip"><i aria-hidden="true" />Disponible pour freelance</p> : null}
          <p className="lead">Je suis Teko Fabrice, développeur web et mobile freelance. Je conçois, développe et mets en ligne ton projet, que tu sois un particulier, une association ou une entreprise.</p>
          <div className="row"><a className="btn btn-main" href="#budget">Estimer mon projet</a><a className="btn" href="#work">Voir mes projets</a></div>
        </div>
      </div>
      <Sheet />
    </section>
  );
}

function Sheet() {
  const ref = useRef<HTMLDivElement>(null), path = useRef<SVGPathElement>(null), { strokes, mode, tool, mine, label } = useDrawing(), ready = useStory((s) => s.sceneReady), [box, setBox] = useState({ w: 1, h: 1 }), [said, setSaid] = useState(''), [touch, setTouch] = useState(false);

  useEffect(() => { const q = matchMedia(TOUCH), f = () => setTouch(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  useEffect(() => {
    const el = ref.current!; const size = () => { const r = el.getBoundingClientRect(), m = Math.min(r.width, r.height) || 1; setBox({ w: r.width / m, h: r.height / m }); }; size(); const ro = new ResizeObserver(size); ro.observe(el);
    let id = -1, last: V2 = [0, 0]; const d = () => useDrawing.getState();
    const point = (e: PointerEvent): V2 => { const r = el.getBoundingClientRect(), m = Math.min(r.width, r.height), k = 0.012; const lim = (v: number, a: number) => Math.max(-a + k, Math.min(a - k, v)); return [lim((e.clientX - r.left - r.width / 2) / m, r.width / m / 2), lim(-(e.clientY - r.top - r.height / 2) / m, r.height / m / 2)]; };
    // Lissage léger au fil du geste : il suit la main tout en gommant les tremblements.
    const add = (p: V2, soft: number) => { const q: V2 = [last[0] + (p[0] - last[0]) * soft, last[1] + (p[1] - last[1]) * soft]; if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.0016) return; last = q; live.stroke!.push(q); };
    const paint = () => { if (path.current && live.stroke) path.current.setAttribute('d', toPath(live.stroke)); };
    const down = (e: PointerEvent) => {
      if (e.button || id >= 0 || matchMedia(TOUCH).matches || launch.t >= 0 || (e.target as Element).closest('button')) return; e.preventDefault(); id = e.pointerId; el.setPointerCapture(id); Object.assign(input, { zone: 'hero', x: (e.clientX / innerWidth) * 2 - 1 });
      if (d().tool === 'turn') { input.down = true; input.captured = true; return; }
      last = point(e); live.stroke = [last]; d().begin(); paint(); setSaid('');
    };
    const move = (e: PointerEvent) => { if (e.pointerId !== id || !live.stroke) return; const list = e.getCoalescedEvents?.() ?? []; (list.length ? list : [e]).forEach((c) => add(point(c), 0.62)); paint(); };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== id) return; id = -1; input.down = false; input.captured = false; if (!live.stroke) return;
      if (e.type !== 'pointercancel') { const p = point(e); add(p, 1); } const s = live.stroke; live.stroke = null; path.current?.setAttribute('d', ''); d().end(s); setSaid('Joli. On en fait quelque chose ?');
    };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    return () => { ro.disconnect(); el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
  }, []);

  return (
    <div className="sheet-wrap" data-panel="-1,0.34">
      <div ref={ref} id="feuille" className="sheet" data-tool={tool} data-mode={mode} role="img" aria-label={touch ? 'Une ampoule se dessine d’un seul trait.' : mine ? `Zone de dessin : ${label}` : 'Zone de dessin. Le bouton « Dessiner pour moi » trace un gribouillis à ta place.'}>
        {/* Même geste, même dessin, avant l'arrivée de la 3D ou si elle est indisponible. */}
        {!ready ? <svg viewBox={`${-box.w / 2} ${-box.h / 2} ${box.w} ${box.h}`} aria-hidden="true">{(mine ? strokes : []).map((s, i) => <path key={i} d={toPath(s)} />)}{!mine ? <g className="autodraw">{strokes.map((s, i) => <path key={i} d={toPath(s)} pathLength={1} />)}</g> : null}<path ref={path} /></svg> : null}
      </div>
      <div className="sheet-bar">
        <p aria-live="polite">{said || (mine ? 'Joli. On en fait quelque chose ?' : <>Vas-y, gribouille une idée.</>)}</p>
        <div className="row">
          {mine ? <button type="button" className="tool" onClick={() => { useDrawing.getState().reset(); setSaid(''); }}>Recommencer</button> : null}
          {mine ? <button type="button" className="tool only-3d" aria-pressed={tool === 'turn'} onClick={() => useDrawing.getState().setTool(tool === 'turn' ? 'draw' : 'turn')}>{tool === 'turn' ? 'Continuer le dessin' : 'Faire tourner'}</button> : null}
          <button type="button" className="tool" onClick={() => { useDrawing.getState().preset(); setSaid(`Voilà ${useDrawing.getState().label}. On en fait quelque chose ?`); }}>Dessiner pour moi</button>
          {mine ? <button type="button" className="tool tool-go" onClick={() => { const s = story.stations.find((x) => x.id === 'window'); if (s) { if (story.reduced) goToY(s.b); else import('@/lib/navigate').then(({ nav }) => nav.lenis?.scrollTo(s.a + (s.b - s.a) * 0.6, { duration: 3.4 })); } else goTo('services'); }}>Allez, on y va</button> : null}
        </div>
      </div>
    </div>
  );
}
