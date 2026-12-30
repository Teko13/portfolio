'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SiteContent } from '@/config/content';
import { describeRocket } from '@/lib/rocket';
import { input } from '@/scene/lib/runtime';
import { toSvg } from '@/scene/lib/svg';
import type { V3 } from '@/scene/lib/strokes';
import { strokesOf } from '@/scene/shapes';
import { CUBE, CUBES, FLOOR } from '@/scene/shapes/services';
import { PAD_Y } from '@/scene/shapes/rocket';
import { skillSlot } from '@/scene/shapes/worlds';
import { useDrawing } from '@/store/useDrawing';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';

/** La même ligne, en illustration au trait, quand la 3D n'est pas disponible. */
export function LineFigure({ shape, content, className }: { shape: string; content: SiteContent; className?: string }) {
  const sketch = useDrawing((s) => s.sketch), version = useDrawing((s) => s.version), sel = useEstimate((s) => s.sel);
  const svg = useMemo(() => {
    const flat = ['teko', 'signature', 'path', 'skills', 'satellite', 'gate'].includes(shape), rocket = describeRocket(sel);
    const place = (b: number, p: V3): V3 => {
      if (shape === 'phones') return [p[0] + (b === 1 ? -0.64 : 0.64), p[1], p[2]];
      if (shape === 'cubes') { const c = CUBES[b - 1]; return c ? [p[0] + c.x, p[1] + FLOOR + CUBE / 2 + c.y * CUBE, p[2]] : p; }
      if (shape === 'passions') return b ? [p[0] + (b - 2) * 1.45, p[1] - 0.55, p[2]] : [p[0], p[1], p[2]];
      if (shape === 'skills') { const c = skillSlot(b - 1, false, content.skills.length); return [p[0] + c[0], p[1] + c[1], p[2]]; }
      if (shape === 'rocket') return [p[0] * rocket.scale, p[1] * rocket.scale + PAD_Y, p[2] * rocket.scale];
      return p;
    };
    const strokes = strokesOf(shape, { sketch, version, mobile: false, content, rocket, look: { mue: 0, personne: 0 } }).filter((s) => s.weight !== 0.6);
    return toSvg(strokes, { yaw: flat ? 0 : -0.4, pitch: flat ? 0 : 0.22, alt: !shape.startsWith('world:'), place });
    // Les mondes des projets ne dépendent ni du dessin ni de l'estimation : inutile de les recalculer.
  }, [shape, content, ...(shape.startsWith('world:') ? [0, 0, 0] : [sketch, version, sel])]);
  return <svg className={className ?? 'line-figure'} viewBox={svg.viewBox} aria-hidden="true">{svg.paths.map((p, i) => <path key={i} d={p.d} strokeWidth={p.w} />)}</svg>;
}

/**
 * Zone de scène : elle réserve la place de l'objet et capte les gestes pour le faire
 * tourner ou le manipuler, sans gêner le défilement au doigt.
 */
export function Stage({ zone, shape, steps, content, className = '', children }: { zone: string; shape: string; /** Sans 3D : une illustration par étape de la séquence. */ steps?: [shape: string, panel: string][]; content: SiteContent; className?: string; children?: ReactNode }) {
  const webgl = useStory((s) => s.webgl), ref = useRef<HTMLDivElement>(null), [near, setNear] = useState(false);
  // Sans 3D, une illustration n'est calculée qu'à l'approche : la page reste vive au chargement.
  useEffect(() => { if (webgl !== false) return; const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect(); } }, { rootMargin: '150% 0px' }); io.observe(ref.current!); return () => io.disconnect(); }, [webgl]);
  useEffect(() => {
    const el = ref.current!; let px = 0, py = 0, x0 = 0, y0 = 0;
    const at = (e: PointerEvent) => { input.x = (e.clientX / innerWidth) * 2 - 1; input.y = 1 - (e.clientY / innerHeight) * 2; };
    const down = (e: PointerEvent) => { if (e.button || (e.target as Element).closest('button, a')) return; at(e); px = x0 = e.clientX; py = y0 = e.clientY; Object.assign(input, { down: true, id: e.pointerId, zone, captured: false, over: true }); el.setPointerCapture(e.pointerId); };
    const move = (e: PointerEvent) => { at(e); input.zone = zone; if (!input.down || e.pointerId !== input.id) return; input.dx += (e.clientX - px) * 0.0085; if (e.pointerType === 'mouse') input.dy += (e.clientY - py) * 0.005; px = e.clientX; py = e.clientY; };
    const up = (e: PointerEvent) => { if (e.pointerId === input.id) { if (e.type === 'pointerup' && Math.hypot(e.clientX - x0, e.clientY - y0) < 9) input.tap++; input.down = false; input.id = -1; if (e.pointerType !== 'mouse') input.over = false; } };
    const hold = (e: TouchEvent) => { if (input.captured && e.cancelable) e.preventDefault(); }, leave = () => { if (!input.down) input.over = false; };
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', leave); el.addEventListener('touchmove', hold, { passive: false });
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('pointerleave', leave); el.removeEventListener('touchmove', hold); };
  }, [zone]);
  return <div ref={ref} className={`stage ${className}`}>{webgl !== false || !near ? null : steps ? steps.map(([id, panel]) => <div key={id} data-panel={panel}><LineFigure shape={id} content={content} /></div>) : <LineFigure shape={shape} content={content} />}{children}</div>;
}
