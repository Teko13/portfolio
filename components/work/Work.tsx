'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import type { Project, SiteContent } from '@/config/content';
import { Stage } from '@/components/ui/Stage';
import { goToStation, goToY, nav } from '@/lib/navigate';
import { cues } from '@/scene/lib/runtime';
import { useStory } from '@/store/useStory';

/** Où en sont les données : à jour, demandées à l'instant, ou introuvables (la copie de secours reste). */
export type Sync = 'ok' | 'wait' | 'old';

export default function Work({ content, sync = 'ok' }: { content: SiteContent; sync?: Sync }) {
  return (
    <section id="work" className="work" tabIndex={-1} aria-labelledby="t-work">
      <header className="work-head" data-mark="head" data-panel="-2,0.06"><div><h2 id="t-work">Projets réalisés</h2><p className="lead">Chaque projet est un monde. Entre, touche, puis va voir le vrai site.</p>
        <nav aria-label="Aller à un projet"><ul className="jump">{content.projects.map((p) => <li key={p.slug}><Hop to={p}>{p.title}</Hop></li>)}</ul></nav>
        <p className="sync" role="status">{sync === 'wait' ? <><Drawing />Je vais chercher mes derniers projets.</> : sync === 'old' ? 'Mes projets les plus récents n’ont pas pu être chargés. En voici déjà quelques-uns.' : null}</p></div></header>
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
  const ref = useRef<HTMLElement>(null), video = useRef<HTMLVideoElement>(null), [img, setImg] = useState(!!p.image), [seen, setSeen] = useState(false), [vid, setVid] = useState<'off' | 'ready' | 'on' | 'failed'>('off'), [paused, setPaused] = useState(false), reduced = useStory((s) => s.reduced), started = vid !== 'off';
  useEffect(() => {
    // La vidéo n'est demandée qu'une fois l'écran bien en vue ; elle se lit dès que sa source est posée.
    const el = ref.current!; const io = new IntersectionObserver(([e]) => { const v = video.current; if (!v || !p.video) return; if (!e.isIntersecting || paused || reduced) v.pause(); else if (started) v.play().catch(() => {}); else setVid('ready'); }, { threshold: 0.6 }); io.observe(el); return () => io.disconnect();
  }, [p.video, paused, reduced, started]);
  return (
    <figure ref={ref} id={`ecran-${id}`} className="screen">
      {img && !seen ? <Illustration accent={p.world.accent} dark={p.world.dark} drawing /> : null}
      {!img ? <Illustration title={p.title} accent={p.world.accent} dark={p.world.dark} /> : null}
      {img && p.image ? <Image src={p.image} alt={`Capture d'écran du site ${p.title}`} fill sizes="(max-width: 900px) 92vw, 42vw" ref={(el) => { if (el?.complete && el.naturalWidth) setSeen(true); }} onLoad={() => setSeen(true)} onError={() => setImg(false)} /> : null}
      {p.video && vid !== 'failed' ? <video ref={video} src={vid === 'off' ? undefined : p.video} muted loop playsInline preload="none" data-on={vid === 'on' ? '1' : '0'} aria-label={`Démonstration du site ${p.title}`} onPlaying={() => setVid('on')} onError={() => { if (vid !== 'off') setVid('failed'); }} /> : null}
      {vid === 'on' ? <button type="button" className="pause" aria-label={paused ? 'Lire la démonstration' : 'Mettre la démonstration en pause'} onClick={() => { const v = video.current!; if (v.paused) { v.play(); setPaused(false); } else { v.pause(); setPaused(true); } }}>{paused ? 'Lire' : 'Pause'}</button> : null}
    </figure>
  );
}
/**
 * Un petit site dessiné à la ligne. Il remplace une image absente ; pendant qu'une image
 * arrive, il se trace et se retrace : c'est le loader du site.
 */
const Illustration = ({ title, accent, dark, drawing }: { title?: string; accent: string; dark: boolean; drawing?: boolean }) => (
  <svg className="illus" data-drawing={drawing ? '1' : undefined} viewBox="0 0 320 200" preserveAspectRatio="xMidYMid slice" {...(title ? { role: 'img', 'aria-label': `Illustration du site ${title}` } : { 'aria-hidden': true })}>
    <rect width="320" height="200" fill={dark ? '#0B1846' : '#FFFFFF'} />
    <g fill="none" stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{SITE_LINES.map((d) => <path key={d} pathLength={1} d={d} />)}</g>
    {drawing ? <path d={SITE_LINES.join('')} fill="none" stroke={accent} strokeOpacity=".22" strokeWidth="2" strokeLinecap="round" /> : null}
    {title ? <text x="20" y="136" fontSize="15" fontWeight="500" fill={dark ? '#FFFFFF' : '#0E1B3D'}>{title}</text> : null}
  </svg>
);
const SITE_LINES = ['M0 26h320M14 13h.1M24 13h.1M34 13h.1', 'M20 52h96M20 66h72M20 92h44v16H20z', 'M176 46h124v92H176zM190 126c14-34 26-40 36-22s22 18 30-6 18-24 30-4', 'M20 156h84v30H20zM118 156h84v30h-84zM216 156h84v30h-84z'];
const SEARCH = 'M2 14c5-14 11-14 12-4s7 10 10 0 9-9 9 0 5 5 9-4';
/** La ligne qui cherche, à côté d'un court message d'attente. */
const Drawing = () => <svg className="drawing" viewBox="0 0 44 20" aria-hidden="true"><path d={SEARCH} strokeOpacity=".22" /><path pathLength={1} d={SEARCH} /></svg>;
