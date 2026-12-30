'use client';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { SITE, type SiteContent } from '@/config/content';
import { validate, type FieldErrors } from '@/lib/contact';
import { estimate, priceText, weeksText } from '@/lib/estimate';
import { goToY, nav } from '@/lib/navigate';
import { launch, rejoin, story } from '@/scene/lib/runtime';
import { useDrawing } from '@/store/useDrawing';
import { useEstimate } from '@/store/useEstimate';
import { useStory } from '@/store/useStory';
import { LineFigure, Stage } from '@/components/ui/Stage';

const FLIGHT_DONE = 9.2;
type Sent = { demo: boolean } | null;
export default function Contact({ content, demo: built }: { content: SiteContent; demo: boolean }) {
  const form = useRef<HTMLFormElement>(null), [errors, setErrors] = useState<FieldErrors>({}), [fail, setFail] = useState(''), [sent, setSent] = useState<Sent>(null), phase = useStory((s) => s.launch), webgl = useStory((s) => s.webgl), set = useStory((s) => s.set);
  const { sel, attached, attach } = useEstimate(), mine = useDrawing((s) => s.mine), est = useMemo(() => estimate(sel), [sel]), joined = attached && !!sel.type, busy = phase === 'arming', timer = useRef(0), alive = useRef(true), [demo, setDemo] = useState(built);
  useEffect(() => { alive.current = true; return () => { alive.current = false; clearInterval(timer.current); }; }, []);

  // La page est mise en cache : c'est le serveur qui dit, en direct, si l'envoi est configuré.
  useEffect(() => { const c = new AbortController(); fetch('/api/contact', { signal: c.signal }).then((r) => r.json()).then((j) => setDemo(!!j.demo)).catch(() => {}); return () => c.abort(); }, []);

  const lock = (on: boolean) => { document.documentElement.toggleAttribute('data-launch', on); if (on) nav.lenis?.stop(); else nav.lenis?.start(); };
  const finish = () => { clearInterval(timer.current); set({ launch: 'done' }); if (launch.t < launch.hold + FLIGHT_DONE) { launch.t = launch.hold + FLIGHT_DONE; } };
  const submit = async (e: FormEvent) => {
    e.preventDefault(); if (busy) return; const f = new FormData(form.current!), payload = { name: String(f.get('name') ?? ''), email: String(f.get('email') ?? ''), message: String(f.get('message') ?? ''), hp: String(f.get('site-web') ?? ''), selection: joined ? sel : null, drawing: f.get('drawing') ? useDrawing.getState().strokes : null };
    const v = validate(payload); setFail(''); setErrors(v.ok ? {} : v.errors); if (!v.ok) { form.current!.querySelector<HTMLElement>(`[name="${Object.keys(v.errors)[0]}"]`)?.focus(); return; }
    const can3D = useStory.getState().sceneReady && !story.reduced; set({ launch: 'arming' });
    // Les bras s'écartent pendant que la demande part réellement.
    if (can3D) { launch.hold = Infinity; launch.t = 0; }
    let ok = false, isDemo = false, message = "Ton message n'est pas parti : la connexion semble coupée. Vérifie ton réseau et réessaie, ou écris-moi par e-mail.";
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(20000) }), j = await r.json().catch(() => null);
      ok = r.ok && j?.ok === true; isDemo = j?.demo === true; if (!ok && j?.error) message = j.error; if (j?.errors) setErrors(j.errors);
    } catch { /* message réseau par défaut */ }
    if (!alive.current) return;
    if (!ok) { if (can3D) { rejoin(0.9); launch.t = -1; } set({ launch: 'idle' }); setFail(message); return; }
    setSent({ demo: isDemo });
    if (!can3D) { set({ launch: 'idle' }); requestAnimationFrame(() => document.getElementById('envoye')?.focus()); return; }
    // L'envoi a réussi, et seulement maintenant : allumage.
    launch.hold = Math.max(launch.t, 1.15) + 0.15; lock(true); set({ launch: 'flying' });
    timer.current = window.setInterval(() => { if (launch.t >= launch.hold + FLIGHT_DONE) finish(); }, 120);
  };
  const land = () => { const s = story.stations.find((x) => x.id === 'satellite'); lock(false); launch.t = -1; launch.hold = 0; launch.height = 0; set({ launch: 'idle' }); if (s) goToY((s.a + s.b) / 2); };

  return (
    <>
      <section id="contact" data-mark="contact" className="contact" tabIndex={-1} aria-labelledby="t-contact">
        <div className="contact-grid">
          {webgl === false ? <LineFigure shape="rocket" content={content} className="line-figure contact-figure" /> : null}
          <div className="contact-form">
            <h2 id="t-contact">Prêt à lancer un projet&nbsp;?</h2>
            {sent ? (
              <div id="envoye" className="sent" tabIndex={-1} role="status">
                <p className="h-mid">{sent.demo ? 'Mode démonstration' : 'Ton idée est en orbite. Je te réponds vite.'}</p>
                <p>{sent.demo ? <>Rien n&apos;a été envoyé : l&apos;envoi n&apos;est pas encore configuré sur ce site. Pour me joindre, écris à <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</> : 'Ton message est bien arrivé. Je te réponds par e-mail.'}</p>
                <button type="button" className="tool" onClick={() => setSent(null)}>Écrire un autre message</button>
              </div>
            ) : (
              <form ref={form} onSubmit={submit} noValidate>
                {demo ? <p className="demo">Mode démonstration : l&apos;envoi n&apos;est pas configuré, ton message ne partira pas.</p> : null}
                <div className="two-f">
                  <Field name="name" label="Nom" auto="name" error={errors.name} /><Field name="email" label="E-mail" type="email" auto="email" error={errors.email} />
                </div>
                <Field name="message" label="Message" area error={errors.message} />
                <div className="trap" aria-hidden="true"><label>Site web<input name="site-web" tabIndex={-1} autoComplete="off" /></label></div>
                {sel.type ? <div className="joined">{joined ? <><p><b>Estimation jointe</b><span>{priceText(est)}, {weeksText(est)}{est.monthly ? `, maintenance à part (${est.monthly.min} à ${est.monthly.max} € / mois)` : ''}</span></p><button type="button" className="tool" onClick={() => attach(false)}>Retirer</button></> : <><p>Estimation non jointe</p><button type="button" className="tool" onClick={() => attach(true)}>Joindre</button></>}</div> : null}
                {mine ? <label className="check"><input type="checkbox" name="drawing" value="1" /><span>Joindre mon gribouillis</span></label> : null}
                {fail ? <p className="error-box" role="alert">{fail}</p> : null}
                <button type="submit" className="btn btn-launch" disabled={busy}>{busy ? 'Envoi en cours…' : 'Mettre en ligne'}</button>
                <p className="fine">Ton nom, ton e-mail et ton message me servent uniquement à te répondre. <a className="link" href="/confidentialite">Politique de confidentialité</a></p>
              </form>
            )}
          </div>
          <div className="contact-side">
            <Stage zone="contact" shape="rocket" content={content} />
            <address className="card">
              <div><p className="k">E-mail</p><a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a><Copy text={SITE.email} /></div>
              <div><p className="k">Téléphone</p><a className="link" href={SITE.phoneHref}>{SITE.phone}</a></div>
              <div><p className="k">Ailleurs</p><a className="link" href={SITE.github} target="_blank" rel="noopener noreferrer">GitHub<span className="sr"> (nouvel onglet)</span></a><a className="link" href={SITE.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn<span className="sr"> (nouvel onglet)</span></a></div>
            </address>
          </div>
        </div>
      </section>
      {phase === 'flying' || phase === 'done' ? createPortal(<Overlay done={phase === 'done'} demo={!!sent?.demo} skip={finish} land={land} />, document.body) : null}
    </>
  );
}
function Overlay({ done, demo, skip, land }: { done: boolean; demo: boolean; skip: () => void; land: () => void }) {
  const ref = useRef<HTMLButtonElement>(null); useEffect(() => ref.current?.focus(), [done]);
  return (
    <div className="launch-ui" role="dialog" aria-modal="true" aria-label="Mise en ligne">
      <div className="launch-msg" data-on={done ? '1' : '0'} aria-live="polite">{done ? <><p className="launch-t">Ton idée est en orbite.{demo ? '' : ' Je te réponds vite.'}</p>{demo ? <p>Mode démonstration : rien n&apos;a été envoyé. Pour me joindre, écris à {SITE.email}.</p> : null}</> : null}</div>
      <button ref={ref} key={done ? 'a' : 'b'} type="button" className={done ? 'btn btn-main' : 'btn btn-small skip-flight'} onClick={done ? land : skip}>{done ? 'Continuer' : 'Passer'}</button>
    </div>
  );
}
function Field({ name, label, type = 'text', auto, area, error }: { name: string; label: string; type?: string; auto?: string; area?: boolean; error?: string }) {
  const p = { id: `f-${name}`, name, autoComplete: auto, 'aria-invalid': !!error, 'aria-describedby': error ? `e-${name}` : undefined, required: name !== 'message' } as const;
  return <div className="field"><label htmlFor={p.id}>{label}</label>{area ? <textarea {...p} rows={4} maxLength={5000} data-lenis-prevent /> : <input {...p} type={type} maxLength={200} />}{error ? <p id={`e-${name}`} className="field-e">{error}</p> : null}</div>;
}
function Copy({ text }: { text: string }) {
  const [ok, setOk] = useState<'' | 'Copié' | 'Sélectionne le texte'>('');
  return <button type="button" className="tool" onClick={async () => { try { await navigator.clipboard.writeText(text); setOk('Copié'); } catch { setOk('Sélectionne le texte'); } setTimeout(() => setOk(''), 2200); }}><span aria-live="polite">{ok || 'Copier'}</span></button>;
}
