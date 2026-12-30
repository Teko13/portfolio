'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { SiteContent } from '@/config/content';
import { estimate, hasAnyChoice, priceText } from '@/lib/estimate';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';
import { LineFigure } from './Stage';

const LINKS = [['services', 'Services'], ['work', 'Projets'], ['about', 'Profil'], ['skills', 'Compétences'], ['contact', 'Contact']] as const;
export default function Nav({ content }: { content: SiteContent }) {
  const section = useStory((s) => s.section), sel = useEstimate((s) => s.sel), [open, setOpen] = useState(false), btn = useRef<HTMLButtonElement>(null), e = useMemo(() => estimate(sel), [sel]), chosen = hasAnyChoice(sel);
  useEffect(() => { if (!open) return; const k = (ev: KeyboardEvent) => { if (ev.key === 'Escape') { setOpen(false); btn.current?.focus(); } }; const c = (ev: PointerEvent) => { if (!(ev.target as Element).closest('.nav')) setOpen(false); }; addEventListener('keydown', k); addEventListener('pointerdown', c); return () => { removeEventListener('keydown', k); removeEventListener('pointerdown', c); }; }, [open]);
  return (
    <header className="nav" data-open={open ? '1' : '0'}>
      <a href="#hero" className="brand" onClick={() => setOpen(false)}>Teko Fabrice</a>
      <nav id="menu" aria-label="Navigation principale">{LINKS.map(([id, label]) => <a key={id} href={`#${id}`} aria-current={section === id ? 'location' : undefined} onClick={() => setOpen(false)}>{label}</a>)}</nav>
      <a href="#budget" className="btn btn-main nav-cta" data-chosen={chosen ? '1' : '0'} onClick={() => setOpen(false)}>
        {chosen ? <><LineFigure shape="rocket" content={content} className="mini-rocket" /><span className="cta-long">{sel.type ? priceText(e) : 'Ma fusée'}</span><span className="cta-short">Mon projet</span><span className="sr">, voir mon estimation</span></> : <><span className="cta-long">Estimer mon projet</span><span className="cta-short">Estimer</span></>}
      </a>
      <button ref={btn} type="button" className="burger" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>{open ? 'Fermer' : 'Menu'}</button>
    </header>
  );
}
