'use client';
import type { SiteContent } from '@/config/content';
import { useDrawing } from '@/store/useDrawing';
import { Stage } from '@/components/ui/Stage';

export default function Deploy({ content }: { content: SiteContent }) {
  const mine = useDrawing((s) => s.mine);
  return (
    <section data-mark="deploy" className="deploy" aria-label="De l'idée au site">
      <div className="sticky-panel two">
        <div className="copy stack">
          <h2 data-panel="-0.42,0.27">Une idée, ça part dans tous les sens.</h2>
          <div data-panel="0.31,1.44"><h2>Mon travail, c&apos;est de la remettre au clair.</h2><p className="lead">Regarde {mine ? 'ton dessin : il' : 'l’ampoule : elle'} a trouvé sa place dans un site, puis dans une appli. Même idée, deux écrans.</p></div>
        </div>
        <Stage zone="deploy" shape="window" steps={[['loop', '-0.42,0.27'], ['window', '0.31,0.86'], ['app', '0.9,1.44']]} content={content} />
      </div>
    </section>
  );
}
