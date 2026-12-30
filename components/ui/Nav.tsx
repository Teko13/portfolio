'use client';
import gsap from 'gsap';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SiteContent } from '@/config/content';
import { estimate, hasAnyChoice, priceText } from '@/lib/estimate';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';
import { LineFigure } from './Stage';
import { LOGO_FRAME, LOGO_INK, LOGO_LETTERS } from './logo';
import { createThread } from './thread';

const LINKS = [['services', 'Services'], ['work', 'Projets'], ['about', 'Profil'], ['skills', 'Compétences'], ['contact', 'Contact']] as const;
/** Dans l'ordre de la page ; l'estimation a son bouton, toujours visible. */
const ORDER = ['hero', 'services', 'work', 'about', 'skills', 'budget', 'contact', 'orbit'];

/**
 * Le menu est le voyage en miniature : le logo, puis un fil qui passe par
 * chaque étape (thread.ts). Sur mobile, le même fil serpente dans un menu plein écran.
 */
export default function Nav({ content }: { content: SiteContent }) {
  const section = useStory((s) => s.section), [open, setOpen] = useState(false), root = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null), btn = useRef<HTMLButtonElement>(null), thread = useRef<ReturnType<typeof createThread>>(null);

  // La page d'abord : le fil se dessine au premier temps mort.
  useEffect(() => {
    const el = root.current!; let stop = () => {};
    const begin = () => {
      const t = createThread(canvas.current!, el); if (!t) return; thread.current = t; el.dataset.thread = ''; t.menu(el.dataset.open === '1'); const off = new AbortController(), on = { signal: off.signal, passive: true };
      const ro = new ResizeObserver(t.resize); [el, ...el.querySelectorAll('[data-stop], .burger')].forEach((x) => ro.observe(x)); document.fonts?.ready.then(t.resize); gsap.ticker.add(t.tick);
      const id = (e: Event) => (e.target as Element).closest?.<HTMLElement>('[data-stop]')?.dataset.stop ?? '', out = () => t.hover('');
      el.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') t.hover(id(e)); }, on); el.addEventListener('pointerleave', out, on); el.addEventListener('focusout', out, on);
      el.addEventListener('focusin', (e) => t.hover((e.target as Element).matches(':focus-visible') ? id(e) : ''), on);
      addEventListener('pointermove', (e) => t.point(e.clientY < 110 ? [e.clientX, e.clientY] : null), on);
      const lift = (e: PointerEvent) => { if (e.pointerType !== 'mouse') t.point(null); }; addEventListener('pointerup', lift, on); addEventListener('pointercancel', lift, on); addEventListener('resize', t.resize, on);
      stop = () => { gsap.ticker.remove(t.tick); ro.disconnect(); off.abort(); thread.current = null; };
    };
    const ric = typeof requestIdleCallback === 'function', wait = ric ? requestIdleCallback(begin, { timeout: 1500 }) : window.setTimeout(begin, 300);
    return () => { if (ric) cancelIdleCallback(wait as number); else clearTimeout(wait as number); stop(); };
  }, []);

  useEffect(() => {
    thread.current?.menu(open); if (!open) return; const el = root.current!, small = matchMedia('(max-width: 900px), (max-aspect-ratio: 1/1)');
    // Plein écran : Échap ferme, le clavier ne sort pas du menu sans le fermer, la page derrière ne défile pas.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } }, away = (e: FocusEvent) => { if (e.relatedTarget && !el.contains(e.relatedTarget as Node)) setOpen(false); }, hold = (e: Event) => { if (e.cancelable) e.preventDefault(); }, wide = () => { if (!small.matches) setOpen(false); };
    addEventListener('keydown', key); el.addEventListener('focusout', away); el.addEventListener('wheel', hold, { passive: false }); el.addEventListener('touchmove', hold, { passive: false }); small.addEventListener('change', wide);
    return () => { removeEventListener('keydown', key); el.removeEventListener('focusout', away); el.removeEventListener('wheel', hold); el.removeEventListener('touchmove', hold); small.removeEventListener('change', wide); };
  }, [open]);

  const shut = () => setOpen(false);
  return (
    <header ref={root} className="nav" data-open={open ? '1' : '0'}>
      <a href="#hero" className="brand" onClick={shut}><i aria-hidden="true"><svg viewBox="0 0 100 100"><path d={LOGO_FRAME} fill={LOGO_INK} /><path d={LOGO_LETTERS} fill="#fff" fillRule="evenodd" /></svg></i>Teko Fabrice</a>
      <nav id="menu" aria-label="Navigation principale">
        <Way open={open} section={section} content={content} />
        {LINKS.map(([id, label], i) => [
          id === 'contact' ? <Estimate key="budget" content={content} className="cta-in" current={section === 'budget'} /> : null,
          <a key={id} href={`#${id}`} data-stop={id} style={{ '--i': i } as React.CSSProperties} aria-current={section === id ? 'location' : undefined} onClick={shut}>{label}</a>,
        ])}
      </nav>
      <Estimate content={content} className="cta-out" onClick={shut} current={section === 'budget'} />
      <button ref={btn} type="button" className="burger" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>{open ? 'Fermer' : 'Menu'}</button>
      <canvas ref={canvas} className="thread" aria-hidden="true" />
    </header>
  );
}

/** Le bouton d'estimation : sur le fil, entre deux étapes, ou à côté de « Menu » sur petit écran. */
function Estimate({ content, className, current, onClick }: { content: SiteContent; className: string; current: boolean; onClick?: () => void }) {
  const sel = useEstimate((s) => s.sel), e = useMemo(() => estimate(sel), [sel]), chosen = hasAnyChoice(sel);
  return (
    <a href="#budget" data-stop="budget" className={`btn btn-main nav-cta ${className}`} data-chosen={chosen ? '1' : '0'} aria-current={current ? 'location' : undefined} onClick={onClick}>
      {chosen ? <><LineFigure shape="rocket" content={content} className="mini-rocket" /><span className="cta-long">{sel.type ? priceText(e) : 'Ma fusée'}</span><span className="cta-short">Mon projet</span><span className="sr">, voir mon estimation</span></> : <><span className="cta-long">Estimer mon projet</span><span className="cta-short">Estimer</span></>}
    </a>
  );
}

/** Menu plein écran : le fil souligne chaque mot, tourne, repart, et finit à la fusée. */
function Way({ open, section, content }: { open: boolean; section: string; content: SiteContent }) {
  const ref = useRef<SVGSVGElement>(null), [way, setWay] = useState<{ all: string; done: string; tip: [number, number]; w: number; h: number } | null>(null);
  useEffect(() => {
    if (!open) return; const svg = ref.current!, draw = () => {
      const box = svg.getBoundingClientRect(), rows = [...svg.parentElement!.querySelectorAll<HTMLElement>('a:not(.btn)')].map((a) => ({ id: a.dataset.stop!, l: a.offsetLeft, r: a.offsetLeft + a.offsetWidth, y: a.offsetTop + a.offsetHeight + 1 }));
      const brand = document.querySelector('.brand i')!.getBoundingClientRect(), n = (v: number) => v.toFixed(1), passed = ORDER.indexOf(section); let all = `M${n(brand.left + brand.width / 2 - box.left)} ${n(brand.bottom - box.top + 10)}`, x = brand.left + brand.width / 2 - box.left, y = brand.bottom - box.top + 10, done = '', tip: [number, number] = [x, y];
      rows.forEach((r, i) => {
        const right = i % 2 === 0, from = right ? r.l : r.r, to = right ? r.r : r.l, bend = right ? Math.min(x, from) - (i ? 24 : 14) : Math.max(x, from) + 46, sag = right ? 5 : -5;
        all += `C${n(Math.max(4, bend))} ${n(y)} ${n(Math.max(4, bend))} ${n(r.y + 3)} ${n(from)} ${n(r.y)}S${n((from + to) / 2 + sag * 4)} ${n(r.y + 1)} ${n(to)} ${n(r.y + 1)}`; x = to; y = r.y + 1;
        if (ORDER.indexOf(r.id) <= passed) { done = all; tip = [x, y]; }
      });
      const rocket = svg.parentElement!.querySelector('.way-rocket')!.getBoundingClientRect(), rx = rocket.left + rocket.width / 2 - box.left, ry = rocket.bottom - box.top; all += `C${n(x + 60)} ${n(y)} ${n(rx - 90)} ${n(ry + 4)} ${n(rx)} ${n(ry)}`;
      if (section === 'orbit') { done = all; tip = [rx, ry]; } setWay({ all, done, tip, w: box.width, h: box.height });
    };
    draw(); addEventListener('resize', draw); return () => removeEventListener('resize', draw);
  }, [open, section]);
  return (
    <>
      <svg ref={ref} className="way" viewBox={way ? `0 0 ${way.w} ${way.h}` : undefined} aria-hidden="true">{way ? <><path d={way.all} pathLength={1} />{way.done ? <path className="way-done" d={way.done} pathLength={1} /> : null}<circle cx={way.tip[0]} cy={way.tip[1]} r="5.5" /></> : null}</svg>
      <span className="way-rocket" aria-hidden="true">{open ? <LineFigure shape="rocket" content={content} /> : null}</span>
    </>
  );
}
