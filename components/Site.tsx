'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Experience from '@/components/Experience';
import About from '@/components/about/About';
import Contact from '@/components/contact/Contact';
import Estimator from '@/components/estimator/Estimator';
import Footer from '@/components/footer/Footer';
import Deploy from '@/components/hero/Deploy';
import Hero from '@/components/hero/Hero';
import Services from '@/components/services/Services';
import Skills from '@/components/skills/Skills';
import Nav from '@/components/ui/Nav';
import Work, { type Sync } from '@/components/work/Work';
import type { SiteContent } from '@/config/content';

/**
 * La page entière, à partir d'un seul contenu. D'habitude il est déjà dans le HTML et il
 * n'y a rien à attendre. S'il vient de la copie de secours, le navigateur demande les
 * vraies données, un loader l'indique près des projets, et la page se met à jour.
 */
export default function Site({ content: first, demo, year }: { content: SiteContent; demo: boolean; year: number }) {
  const [content, setContent] = useState(first), [sync, setSync] = useState<Sync>(first.backup ? 'wait' : 'ok'), keep = useRef<{ el: string; top: number } | null>(null);
  useEffect(() => {
    if (!first.backup) return;
    let on = true, timer = 0; const stop = new AbortController(), patience = setTimeout(() => stop.abort(), 12_000);
    const swap = (next: SiteContent) => {
      if (!on) return;
      // Jamais sous les yeux du visiteur : on attend qu'il soit au-dessus, au-dessous, ou devant la liste des projets.
      const top = (el: string) => document.querySelector(el)!.getBoundingClientRect(), V = innerHeight;
      const mark = top('#services').top >= V ? null : top('#skills').bottom <= 0 ? '#budget' : top('.work-head').top < V * 0.5 && top('.world').top > V * 0.5 ? '.work-head' : undefined;
      if (mark === undefined) { timer = window.setTimeout(() => swap(next), 600); return; }
      keep.current = mark ? { el: mark, top: top(mark).top } : null; setContent(next); setSync('ok');
    };
    fetch('/api/contenu', { signal: stop.signal }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then(swap).catch(() => { if (on) setSync('old'); }).finally(() => clearTimeout(patience));
    return () => { on = false; stop.abort(); clearTimeout(timer); clearTimeout(patience); };
  }, [first]);
  // Le visiteur déjà plus bas garde le même texte sous les yeux.
  useLayoutEffect(() => { const k = keep.current; if (!k) return; keep.current = null; const d = document.querySelector(k.el)!.getBoundingClientRect().top - k.top; if (Math.abs(d) > 1) window.scrollBy({ top: d, behavior: 'instant' }); }, [content]);
  return (
    <>
      <Nav content={content} />
      <main id="contenu">
        <Hero available={content.available} />
        <Deploy content={content} />
        <Services content={content} />
        <Work content={content} sync={sync} />
        <About content={content} />
        <Skills content={content} />
        <Estimator content={content} />
        <Contact content={content} demo={demo} />
        <Footer content={content} year={year} />
      </main>
      <Experience content={content} />
    </>
  );
}
