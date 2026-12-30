'use client';
import { useMemo, useRef, useState } from 'react';
import type { SiteContent } from '@/config/content';
import { skillPin } from '@/components/Experience';
import { Stage } from '@/components/ui/Stage';
import { goToStation } from '@/lib/navigate';
import { story } from '@/scene/lib/runtime';
import { useStory } from '@/store/useStory';

export default function Skills({ content }: { content: SiteContent }) {
  const now = useStory((s) => s.skill), dialog = useRef<HTMLDialogElement>(null), [star, setStar] = useState<string | null>(null), cur = content.skills[now] ?? content.skills[0];
  const pick = (i: number) => { skillPin.y = story.rawScroll; useStory.getState().set({ skill: i }); setStar(null); };
  const lit = useMemo(() => { const on = star ? cur.stars.find((s) => s.name === star)?.services ?? [] : cur.stars.flatMap((s) => s.services); return new Set(on); }, [star, cur]);
  return (
    <section id="skills" className="skills" tabIndex={-1} aria-labelledby="t-skills">
      <div data-mark="skills" className="track-skills">
        <div className="sticky-panel two" data-panel="-0.32,99">
          <div className="copy">
            <h2 id="t-skills">Mes compétences &amp; technos</h2>
            <ul className="sk-list">
              {content.skills.map((s, i) => (
                <li key={s.slug} data-active={i === now ? '1' : '0'}>
                  <h3><button type="button" aria-expanded={i === now} aria-controls={`sk-${s.slug}`} onClick={() => pick(i)}>{s.title}</button></h3>
                  <div id={`sk-${s.slug}`} className="svc-body"><div>
                    <p>{s.text}</p>
                    <ul className="stars" aria-label="Étoiles de la constellation">{s.stars.map((x) => <li key={x.name}><button type="button" tabIndex={i === now ? 0 : -1} aria-pressed={star === x.name && i === now} onMouseEnter={() => setStar(x.name)} onMouseLeave={() => setStar(null)} onFocus={() => setStar(x.name)} onBlur={() => setStar(null)} onClick={() => setStar((o) => (o === x.name ? null : x.name))}>{x.name}</button></li>)}</ul>
                  </div></div>
                </li>
              ))}
            </ul>
            <p className="note used">{lit.size ? (star ? <><b>{star}</b> sert à&nbsp;:</> : 'Utile pour :') : 'Mes services :'}</p>
            <ul className="lit">{content.services.map((s) => <li key={s.slug}><button type="button" data-lit={lit.has(s.slug) ? '1' : '0'} onClick={() => goToStation(`svc:${s.slug}`)}>{s.title}</button></li>)}</ul>
            <button type="button" className="btn btn-small" onClick={() => dialog.current?.showModal()}>Tout voir</button>
          </div>
          <Stage zone="skills" shape="skills" content={content} />
          <div className="anchors" aria-hidden="true">{content.skills.flatMap((s) => s.stars.map((x, j) => <span key={`${s.slug}:${x.name}`} data-anchor={`${s.slug}:${x.name}`} className="anchor anchor-star" data-hot={star === x.name && s === cur ? '1' : '0'} data-lead={!star && !j ? '1' : undefined} onMouseEnter={() => setStar(x.name)} onMouseLeave={() => setStar(null)}><b>{x.name}</b></span>))}</div>
        </div>
      </div>
      <dialog ref={dialog} className="all" aria-labelledby="t-all" onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <div className="all-in">
          <header><h2 id="t-all">Toutes mes compétences</h2><button type="button" className="btn btn-small" onClick={() => dialog.current?.close()}>Fermer</button></header>
          <dl>{content.skills.map((s) => <div key={s.slug}><dt>{s.title}</dt><dd><p>{s.text}</p><p className="tech">{s.stars.map((x) => x.name).join(', ')}</p></dd></div>)}</dl>
        </div>
      </dialog>
    </section>
  );
}
