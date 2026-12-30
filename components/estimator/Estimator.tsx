'use client';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { PRICING } from '@/config/pricing';
import type { SiteContent } from '@/config/content';
import { estimate, euros, hasAnyChoice, percent, priceLabel, priceText, recap, weeksText } from '@/lib/estimate';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';
import { LineFigure, Stage } from '@/components/ui/Stage';
import { Money } from '@/components/ui/Money';

const M = PRICING.maintenance;
export default function Estimator({ content }: { content: SiteContent }) {
  const { sel, setType, setSize, setDesign, setDelay, toggleFeat, toggleExtra, remove, reset, attach } = useEstimate(), e = useMemo(() => estimate(sel), [sel]), lines = useMemo(() => recap(sel), [sel]), webgl = useStory((s) => s.webgl);
  // Annoncé une seule fois, quand le calcul est posé.
  const [spoken, setSpoken] = useState(''); useEffect(() => { const t = setTimeout(() => setSpoken(sel.type ? `Budget estimé : ${priceText(e)}. Délai : ${weeksText(e)}.${e.monthly ? ` Maintenance en plus : ${e.monthly.min} à ${e.monthly.max} euros par mois.` : ''}` : ''), 900); return () => clearTimeout(t); }, [e, sel.type]);
  const edit = (step: number) => { const el = document.getElementById(`etape-${step}`); el?.scrollIntoView({ block: 'center', behavior: 'smooth' }); el?.querySelector<HTMLInputElement>('input:checked, input')?.focus({ preventScroll: true }); };
  return (
    <section id="budget" data-mark="budget" className="budget" tabIndex={-1} aria-labelledby="t-budget">
      <div className="budget-grid">
        <div className="budget-form">
          <h2 id="t-budget">Combien coûte ton projet&nbsp;?</h2>
          <p className="lead">Assemble ton projet bloc par bloc. Le budget et le délai se mettent à jour à chaque choix.</p>
          <form onSubmit={(ev) => ev.preventDefault()}>
            <Step n={0} title="C'est quoi, ton projet ?">{PRICING.type.map((o) => <Choice key={o.id} type="radio" name="type" checked={sel.type === o.id} onChange={() => setType(o.id)} label={o.label} desc={o.desc} price={`dès ${euros(o.min)} €`} />)}</Step>
            <Step n={1} title="Quelle taille ?" hint="Une page = un écran différent : accueil, contact, fiche produit…">{PRICING.size.map((o) => <Choice key={o.id} type="radio" name="size" checked={sel.size === o.id} onChange={() => setSize(o.id)} label={o.label} desc={o.desc} price={priceLabel(o)} />)}</Step>
            <Step n={2} title="Qu'est-ce qu'il doit savoir faire ?" hint="Ajoute autant de blocs que tu veux.">{PRICING.feat.map((o) => <Choice key={o.id} type="checkbox" name="feat" checked={sel.feats.includes(o.id)} onChange={() => toggleFeat(o.id)} label={o.label} desc={o.desc} price={priceLabel(o)} />)}</Step>
            <Step n={3} title="Quel niveau de design ?">{PRICING.design.map((o) => <Choice key={o.id} type="radio" name="design" checked={sel.design === o.id} onChange={() => setDesign(o.id)} label={o.label} desc={o.desc} price={percent(o.factor)} />)}</Step>
            <Step n={4} title="Dernières options" hint="Facultatif.">
              {PRICING.extra.map((o) => <Choice key={o.id} type="checkbox" name="extra" checked={sel.extras.includes(o.id)} onChange={() => toggleExtra(o.id)} label={o.label} desc={o.desc} price={priceLabel(o)} />)}
              <Choice type="checkbox" name="extra" checked={sel.extras.includes('maint')} onChange={() => toggleExtra('maint')} label={M.label} desc={M.desc} price={`+ ${M.monthlyMin} à ${M.monthlyMax} € / mois`} />
            </Step>
            <Step n={5} title="C'est pour quand ?">{PRICING.delay.map((o) => <Choice key={o.id} type="radio" name="delay" checked={sel.delay === o.id} onChange={() => setDelay(o.id)} label={o.label} desc={o.desc} price={percent(o.factor)} />)}</Step>
          </form>
        </div>
        <div className="budget-bar" aria-hidden="true">{webgl === false ? <LineFigure shape="rocket" content={content} className="line-figure bar-figure" /> : null}<div><p className="k">Budget</p>{sel.type ? <Money min={e.min} max={e.max} className="big" /> : <p className="big">Choisis un projet</p>}</div>{sel.type ? <div><p className="k">Délai</p><p className="mid">{weeksText(e)}</p></div> : null}</div>
        <aside className="budget-side" aria-label="Ton estimation">
          <Stage zone="budget" shape="rocket" content={content} />
          <div className="card">
            <p className="sr" role="status">{spoken}</p>
            <div className="sum">
              <p className="k">Budget</p>
              {sel.type ? <><Money min={e.min} max={e.max} className="big" /><span className="sr">{priceText(e)}</span></> : <p className="big empty">Choisis un projet</p>}
              {e.monthly ? <p className="month">+ {e.monthly.min} à {e.monthly.max} € par mois, maintenance à part</p> : null}
              <p className="k">Délai</p><p className="mid">{sel.type ? weeksText(e) : 'À voir'}</p>
            </div>
            {lines.length ? <ul className="recap" data-lenis-prevent>{lines.map((l) => <li key={l.group + l.id}><button type="button" className="r-edit" onClick={() => edit(l.group === 'delay' ? 5 : l.step)} aria-label={`Modifier : ${l.label}`}><span>{l.label}</span><small>{l.price}</small></button><button type="button" className="r-del" aria-label={`Retirer : ${l.label}`} onClick={() => remove(l)}><svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></button></li>)}</ul> : null}
            <p className="fine">Fourchette indicative. Le prix exact dépend des détails, on en parle ensemble.</p>
            <div className="row"><a className="btn btn-main" href="#contact" onClick={() => attach(true)}>Recevoir un devis précis</a>{hasAnyChoice(sel) ? <button type="button" className="tool" onClick={reset}>Réinitialiser</button> : null}</div>
          </div>
        </aside>
      </div>
    </section>
  );
}
const Step = ({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) => <fieldset id={`etape-${n}`}><legend>{title}</legend>{hint ? <p className="hint">{hint}</p> : null}<div className="choices">{children}</div></fieldset>;
const Choice = ({ type, name, checked, onChange, label, desc, price }: { type: 'radio' | 'checkbox'; name: string; checked: boolean; onChange: () => void; label: string; desc: string; price: string }) => (
  <label className="choice"><input type={type} name={name} checked={checked} onChange={onChange} /><span className="c-in"><span className="c-l">{label}</span><span className="c-d">{desc}</span><span className="c-p">{price}</span></span></label>
);
