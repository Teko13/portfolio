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
import Work from '@/components/work/Work';
import { SITE, type SiteContent } from '@/config/content';
import { getContent } from '@/lib/content';

export const revalidate = 3600;

function jsonLd(c: SiteContent) {
  const person = { '@type': 'Person', '@id': `${SITE.url}#personne`, name: SITE.fullName, alternateName: SITE.name, url: SITE.url, jobTitle: 'Développeur web et mobile freelance', email: `mailto:${SITE.email}`, telephone: SITE.phone, sameAs: [SITE.github, SITE.linkedin], knowsAbout: [...new Set(c.skills.flatMap((s) => s.stars.map((x) => x.name)))], hasCredential: c.diplomas.map((d) => ({ '@type': 'EducationalOccupationalCredential', name: d.title, dateCreated: d.year, recognizedBy: { '@type': 'Organization', name: d.school } })) };
  const service = { '@type': 'ProfessionalService', '@id': `${SITE.url}#activite`, name: SITE.name, url: SITE.url, description: SITE.description, email: SITE.email, telephone: SITE.phone, areaServed: 'FR', founder: { '@id': person['@id'] }, hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: c.services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.text } })) } };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [person, service] }).replace(/</g, '\\u003c');
}

export default async function Page() {
  const content = await getContent(), demo = !process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID;
  return (
    <>
      <a className="skip" href="#work">Aller aux projets</a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(content) }} />
      <Nav content={content} />
      <main id="contenu">
        <Hero available={content.available} />
        <Deploy content={content} />
        <Services content={content} />
        <Work content={content} />
        <About content={content} />
        <Skills content={content} />
        <Estimator content={content} />
        <Contact content={content} demo={demo} />
        <Footer content={content} year={new Date().getFullYear()} />
      </main>
      <Experience content={content} />
    </>
  );
}
