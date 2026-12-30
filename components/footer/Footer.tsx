'use client';
import { useRef, useState } from 'react';
import type { SiteContent } from '@/config/content';
import { LineFigure, Stage } from '@/components/ui/Stage';
import { goToY } from '@/lib/navigate';
import { story } from '@/scene/lib/runtime';
import { useDrawing } from '@/store/useDrawing';
import { useStory } from '@/store/useStory';

export default function Footer({ content, year }: { content: SiteContent; year: number }) {
  const webgl = useStory((s) => s.webgl), mine = useDrawing((s) => s.mine), drop = useRef<HTMLDivElement>(null), [state, setState] = useState(''), busy = useRef(false);
  const restart = async (e: React.MouseEvent) => {
    if (busy.current) return; busy.current = true; const back = () => { useDrawing.getState().reset(); goToY(0, undefined, true); history.replaceState(null, '', location.pathname + location.search); document.getElementById('hero')?.focus({ preventScroll: true }); };
    const el = drop.current!, r = (e.currentTarget as HTMLElement).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    if (story.reduced) { back(); busy.current = false; return; }
    // Le point tombe comme une goutte d'encre, s'étale, et la page redevient blanche.
    el.style.cssText = `display:block;left:${x}px;top:${y}px`; const fall = innerHeight - y - 8, big = Math.hypot(innerWidth, innerHeight) * 2.2 / 14;
    try {
      await el.animate([{ transform: 'translate(-50%,-50%) scale(1)' }, { transform: `translate(-50%, calc(-50% + ${fall}px)) scale(.8,1.5)`, offset: 0.98 }, { transform: `translate(-50%, calc(-50% + ${fall}px)) scale(2.2,.5)` }], { duration: 620, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' }).finished;
      await el.animate([{ transform: `translate(-50%, calc(-50% + ${fall}px)) scale(2)`, background: '#A79BEA' }, { transform: `translate(-50%, calc(-50% + ${fall}px)) scale(${big})`, background: '#FBFBFD' }], { duration: 560, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }).finished;
      back(); await new Promise((f) => setTimeout(f, 380)); await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'forwards' }).finished;
    } finally { el.getAnimations().forEach((a) => a.cancel()); el.style.cssText = ''; busy.current = false; }
  };
  const keep = async () => { setState('Je prépare ton image…'); try { const { keepDrawing } = await import('@/lib/keepsake'); await keepDrawing(useDrawing.getState().sketch, webgl !== false); setState('Image téléchargée.'); } catch { setState("L'image n'a pas pu être créée. Réessaie."); } setTimeout(() => setState(''), 4000); };
  return (
    <footer id="orbit" data-mark="orbit" className="orbit" tabIndex={-1}>
      <div className="sticky-panel">
        <Stage zone="footer" shape="satellite" steps={[['satellite', '-0.3,0.34']]} content={content} className="stage-full" />
        <h2 className="sr">Teko Fabrice</h2>
        <p className="orbit-t" data-panel="-0.3,0.3">Ton idée, vue d&apos;en haut.</p>
        {webgl === false ? <div data-panel="0.38,99"><LineFigure shape="signature" content={content} className="line-figure sig-figure" /><button type="button" className="btn back" onClick={restart}>Retour au début</button></div> : <button type="button" className="dot" data-anchor="dot" onClick={restart}><span>Retour au début</span></button>}
        <div className="orbit-foot" data-panel="0.42,99">
          <p>Conçu, dessiné et développé par Teko Fabrice Folly. {year}</p>
          <div className="row"><button type="button" className="btn btn-small" onClick={keep}>{mine ? 'Garder mon dessin' : 'Garder un souvenir'}</button><a className="link" href="/confidentialite">Confidentialité</a><span aria-live="polite">{state}</span></div>
        </div>
      </div>
      <div ref={drop} className="ink-drop" aria-hidden="true" />
    </footer>
  );
}
