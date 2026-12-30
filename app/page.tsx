import SitePage from '@/components/Site';
import { SITE, type SiteContent } from '@/config/content';
import { getContent } from '@/lib/content';

/** Au plus une minute après une modification dans l'administration, la visite suivante déclenche une nouvelle page. */
export const revalidate = 60;
export const maxDuration = 30;
/** À la construction, la copie de secours vaut mieux que rien. Ensuite, une panne du CMS laisse en ligne la dernière page réussie. */
const strict = () => process.env.NODE_ENV === 'production' && process.env.NEXT_PHASE !== 'phase-production-build';

function jsonLd(c: SiteContent) {
  const person = { '@type': 'Person', '@id': `${SITE.url}#personne`, name: SITE.fullName, alternateName: SITE.name, url: SITE.url, jobTitle: 'Développeur web et mobile freelance', email: `mailto:${SITE.email}`, telephone: SITE.phone, sameAs: [SITE.github, SITE.linkedin], knowsAbout: [...new Set(c.skills.flatMap((s) => s.stars.map((x) => x.name)))], hasCredential: c.diplomas.map((d) => ({ '@type': 'EducationalOccupationalCredential', name: d.title, dateCreated: d.year, recognizedBy: { '@type': 'Organization', name: d.school } })) };
  const service = { '@type': 'ProfessionalService', '@id': `${SITE.url}#activite`, name: SITE.name, url: SITE.url, description: SITE.description, email: SITE.email, telephone: SITE.phone, areaServed: 'FR', founder: { '@id': person['@id'] }, hasOfferCatalog: { '@type': 'OfferCatalog', name: 'Services', itemListElement: c.services.map((s) => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: s.title, description: s.text } })) } };
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': [person, service] }).replace(/</g, '\\u003c');
}

export default async function Page() {
  const content = await getContent({ strict: strict() }), demo = !process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID;
  return (
    <>
      <a className="skip" href="#work">Aller aux projets</a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(content) }} />
      <SitePage content={content} demo={demo} year={new Date().getFullYear()} />
    </>
  );
}
