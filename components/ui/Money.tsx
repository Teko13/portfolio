'use client';
import { useEffect, useRef } from 'react';
import { euros, tweenValue } from '@/lib/estimate';
import { useStory } from '@/store/useStory';

/**
 * Montants animés. La valeur affichée reste toujours entre l'ancienne et la nouvelle
 * (tweenValue borne la progression), même si l'appareil saute des images.
 */
export function Money({ min, max, className }: { min: number; max: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null), shown = useRef({ min, max }), reduced = useStory((s) => s.reduced);
  useEffect(() => {
    const el = ref.current!, from = { ...shown.current }; let id = 0, t0 = -1;
    const draw = (e: number) => { shown.current = { min: tweenValue(from.min, min, e, 600), max: tweenValue(from.max, max, e, 600) }; el.textContent = `${euros(shown.current.min)} à ${euros(shown.current.max)} €`; };
    if (reduced || (from.min === min && from.max === max)) { draw(600); return; }
    // Le départ est l'horodatage de la première image, jamais une autre horloge.
    const tick = (now: number) => { if (t0 < 0) t0 = now; draw(now - t0); if (now - t0 < 600) id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id);
  }, [min, max, reduced]);
  return <span ref={ref} className={className} aria-hidden="true">{`${euros(min)} à ${euros(max)} €`}</span>;
}
