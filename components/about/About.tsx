'use client';
import type { SiteContent } from '@/config/content';
import { Stage } from '@/components/ui/Stage';
import { cues, spin } from '@/scene/lib/runtime';
import { useDrawing } from '@/store/useDrawing';

export default function About({ content }: { content: SiteContent }) {
  const mine = useDrawing((s) => s.mine);
  return (
    <section id="about" data-mark="about" className="about" tabIndex={-1} aria-labelledby="t-about">
      <div className="sticky-panel two">
        <div className="copy stack">
          <div data-panel="-0.5,0.46">
            <h2 id="t-about">Qui suis-je&nbsp;?</h2>
            <p className="lead">Ma soif d&apos;apprendre me pousse à explorer sans cesse de nouvelles technologies. Je ne code pas juste pour coder&nbsp;: je crée des solutions claires, où l&apos;expérience utilisateur est centrale.</p>
          </div>
          <div data-panel="0.5,1.4">
            <h3 className="h-mid">Trois passions me font avancer</h3>
            <ul className="passions">
              <li><h4>Développement de jeux vidéo</h4><p>Unity, C#</p><button type="button" className="tool only-3d" onClick={() => { cues.jump++; }}>Appuyer sur un bouton</button></li>
              <li><h4>Astronomie et aérospatiale</h4><p>Des planètes aux fusées</p><button type="button" className="tool only-3d" onClick={() => { cues.tilt++; spin.vy = 1.6; }}>Incliner la planète</button></li>
              <li><h4>Intelligence artificielle</h4><p>Ce petit réseau apprend à refaire {mine ? 'ton dessin' : 'l’ampoule'}</p></li>
            </ul>
          </div>
          <div data-panel="1.44,2.2">
            <h3 className="h-mid">Mon parcours</h3>
            <ol className="path" data-many={content.diplomas.length > 2 ? '1' : undefined}>
              {content.diplomas.map((d, i) => <li key={i}><strong>{d.year}</strong><div><p>{d.title}</p><p className="tech">{d.school}</p>{d.url ? <a className="link" href={d.url} target="_blank" rel="noopener noreferrer">Voir le diplôme<span className="sr"> de {d.year} (PDF, nouvel onglet)</span></a> : null}</div></li>)}
            </ol>
          </div>
        </div>
        <Stage zone="about" shape="passions" steps={[['teko', '-0.4,0.46'], ['passions', '0.5,1.4'], ['path', '1.44,2.2']]} content={content} />
        <div className="anchors" aria-hidden="true">{content.diplomas.map((d, i) => <span key={i} data-anchor={`path:${i}`} className="anchor anchor-year"><b>{d.year}</b></span>)}</div>
      </div>
    </section>
  );
}
