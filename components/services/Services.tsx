'use client';
import type { SiteContent } from '@/config/content';
import { Stage } from '@/components/ui/Stage';
import { goTo, goToStation } from '@/lib/navigate';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';

export default function Services({ content }: { content: SiteContent }) {
  const now = useStory((s) => s.service), list = content.services, cur = list[now] ?? list[0];
  const go = (i: number) => goToStation(`svc:${list[Math.max(0, Math.min(list.length - 1, i))].slug}`);
  return (
    <section id="services" className="services" tabIndex={-1} aria-labelledby="t-services">
      <div data-mark="services" className="track" style={{ '--n': list.length } as React.CSSProperties}>
        <div className="sticky-panel two" data-panel="-0.55,99">
          <div className="copy">
            <h2 id="t-services">Ce que je peux faire pour toi</h2>
            <p className="note">Chaque service est expliqué simplement. Les technos sont en dessous, pour ceux que ça intéresse.</p>
            <ol className="svc-list" data-many={list.length > 8 ? '1' : undefined}>
              {list.map((s, i) => (
                <li key={s.slug} data-active={i === now ? '1' : '0'}>
                  <h3><button type="button" aria-expanded={i === now} aria-controls={`svc-${s.slug}`} onClick={() => go(i)}>{s.title}</button></h3>
                  <div id={`svc-${s.slug}`} className="svc-body"><div>
                    <p>{s.text}</p>
                    {s.tags.length ? <p className="tech">{s.tags.join(', ')}</p> : null}
                    <a className="btn btn-small" tabIndex={i === now ? 0 : -1} href={s.estimate ? '#budget' : '#contact'} onClick={() => { if (s.estimate) useEstimate.getState().setType(s.estimate); }}>{s.estimate ? 'Estimer ce projet' : 'En parler'}</a>
                  </div></div>
                </li>
              ))}
            </ol>
            <div className="steps" role="group" aria-label="Parcourir les services">
              <button type="button" className="round" aria-label="Service précédent" disabled={now === 0} onClick={() => go(now - 1)}><Arrow flip /></button>
              <span aria-live="polite">{now + 1} sur {list.length}</span>
              <button type="button" className="round" aria-label="Service suivant" onClick={() => (now === list.length - 1 ? goTo('work') : go(now + 1))}><Arrow /></button>
            </div>
          </div>
          <Stage zone="services" shape={cur.object} content={content}>{cur.object === 'cubes' ? <p className="stage-hint only-3d">Vas-y, déplace les cubes.</p> : null}</Stage>
        </div>
      </div>
    </section>
  );
}
export const Arrow = ({ flip }: { flip?: boolean }) => <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" style={flip ? { transform: 'scaleX(-1)' } : undefined}><path d="M3 10h13M11 5l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
