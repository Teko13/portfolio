'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Project, SiteContent } from '@/config/content';
import { Stage } from '@/components/ui/Stage';
import { goToStation, goToY, nav } from '@/lib/navigate';
import { cues } from '@/scene/lib/runtime';
import { useStory } from '@/store/useStory';

export default function Work({ content }: { content: SiteContent }) {
  return (
    <section id="work" className="work" tabIndex={-1} aria-labelledby="t-work">
      <header className="work-head" data-mark="head" data-panel="-2,0.06"><div><h2 id="t-work">Projets réalisés</h2><p className="lead">Chaque projet est un monde. Entre, touche, puis va voir le vrai site.</p>
        <nav aria-label="Aller à un projet"><ul className="jump">{content.projects.map((p) => <li key={p.slug}><Hop to={p}>{p.title}</Hop></li>)}</ul></nav></div></header>
      {content.projects.map((p, i, all) => (
        <article key={p.slug} id={`projet-${p.slug}`} tabIndex={-1} data-mark="work" className="world" aria-labelledby={`p-${p.slug}`} style={{ '--accent': p.world.accent } as React.CSSProperties}>
          <div className="sticky-panel two" data-panel="-0.12,0.8">
            <div className="copy">
              {p.items ? <Others project={p} items={p.items} /> : <>
              <Screen project={p} />
              <h3 id={`p-${p.slug}`}>{p.title}</h3>
              <p>{p.text}</p>
              {p.tags.length ? <p className="tech">{p.tags.join(', ')}</p> : null}
              <Links project={p} />
              </>}
              <p className="hop">{all[i + 1] ? <Hop to={all[i + 1]}>Projet suivant : {all[i + 1].title}</Hop> : null}<a href="#work" onClick={(e) => { e.preventDefault(); goToY(nav.positions.head ?? 0, 'work'); }}>Tous les projets</a></p>
            </div>
            <Stage zone="work" shape={`world:${p.slug}`} content={content}>
              <div className="play only-3d"><p>{p.play.hint}</p><button type="button" className="tool" onClick={() => { if (p.world.kind === 'centauri') cues.pulse++; else if (p.world.kind === 'mue' || p.world.kind === 'personne') cues.look[p.world.kind]++; else if (p.items) useStory.setState((s) => ({ other: (s.other + 1) % p.items!.length })); else cues.twirl++; }}>{p.play.button}</button></div>
            </Stage>
          </div>
        </article>
      ))}
    </section>
  );
}

/** Accès direct à un projet : la ligne se redessine jusqu'à lui. */
const Hop = ({ to, children }: { to: Project; children: React.ReactNode }) => <a href={`#projet-${to.slug}`} onClick={(e) => { if (goToStation(`world:${to.slug}`, `projet-${to.slug}`)) e.preventDefault(); }}>{children}</a>;

const Links = ({ project: p }: { project: Project }) => (
  <div className="row">
    {p.url ? <a className="btn btn-main" href={p.url} target="_blank" rel="noopener noreferrer">Voir le site<span className="sr"> {p.title} (nouvel onglet)</span></a> : null}
    {p.source ? <a className="btn" href={p.source} target="_blank" rel="noopener noreferrer">Voir le code<span className="sr"> de {p.title} (nouvel onglet)</span></a> : null}
  </div>
);

/** Le monde partagé : un même écran tracé par la ligne, et la liste des projets à y afficher. */
function Others({ project: p, items }: { project: Project; items: Project[] }) {
  const other = useStory((s) => s.other), now = items[Math.min(other, items.length - 1)];
  return (
    <>
      <Screen key={now.slug} project={now} id={p.slug} />
      <h3 id={`p-${p.slug}`}>{p.title}</h3>
      <ul className="others">
        {items.map((q, i) => (
          <li key={q.slug} data-active={i === other ? '1' : '0'}>
            <h4><button type="button" aria-pressed={i === other} onClick={() => useStory.getState().set({ other: i })}>{q.title}</button></h4>
            <div className="other"><p>{q.text}</p><Links project={q} /></div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** Le vrai site, sur l'écran tracé par la ligne. Un média absent laisse place à une illustration. */
function Screen({ project: p, id = p.slug }: { project: Project; id?: string }) {
  const ref = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null), [img, setImg] = useState(!!p.image), [vid, setVid] = useState<'off' | 'ready' | 'on' | 'failed'>('off'), [paused, setPaused] = useState(false), reduced = useStory((s) => s.reduced), started = vid !== 'off';
  useEffect(() => {
    // La vidéo n'est demandée qu'une fois l'écran bien en vue ; elle se lit dès que sa source est posée.
    const el = ref.current!; const io = new IntersectionObserver(([e]) => { const v = video.current; if (!v || !p.video) return; if (!e.isIntersecting || paused || reduced) v.pause(); else if (started) v.play().catch(() => {}); else setVid('ready'); }, { threshold: 0.6 }); io.observe(el); return () => io.disconnect();
  }, [p.video, paused, reduced, started]);
  return (
    <figure ref={ref} id={`ecran-${id}`} className="screen">
      {!img ? <Illustration title={p.title} accent={p.world.accent} dark={p.world.dark} /> : null}
      {img && p.image ? <Image src={p.image} alt={`Capture d'écran du site ${p.title}`} fill sizes="(max-width: 900px) 92vw, 42vw" onError={() => setImg(false)} /> : null}
      {p.video && vid !== 'failed' ? <video ref={video} src={vid === 'off' ? undefined : p.video} muted loop playsInline preload="none" data-on={vid === 'on' ? '1' : '0'} aria-label={`Démonstration du site ${p.title}`} onPlaying={() => setVid('on')} onError={() => { if (vid !== 'off') setVid('failed'); }} /> : null}
      {vid === 'on' ? <button type="button" className="pause" aria-label={paused ? 'Lire la démonstration' : 'Mettre la démonstration en pause'} onClick={() => { const v = video.current!; if (v.paused) { v.play(); setPaused(false); } else { v.pause(); setPaused(true); } }}>{paused ? 'Lire' : 'Pause'}</button> : null}
    </figure>
  );
}
const Illustration = ({ title, accent, dark }: { title: string; accent: string; dark: boolean }) => (
  <svg className="illus" viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" role="img" aria-label={`Illustration du site ${title}`}>
    <rect width="320" height="200" fill={dark ? '#0B1846' : '#FFFFFF'} /><g fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M0 26h320M14 13h.1M24 13h.1M34 13h.1M20 52h96M20 66h72M20 92h44v16H20zM176 46h124v92H176zM20 156h84v30H20zM118 156h84v30h-84zM216 156h84v30h-84z" /><path d="M190 126c14-34 26-40 36-22s22 18 30-6 18-24 30-4" strokeWidth="3" /></g>
    <text x="20" y="136" fontSize="15" fontWeight="500" fill={dark ? '#FFFFFF' : '#0E1B3D'}>{title}</text>
  </svg>
);
