import type { TypeId } from './pricing';

/**
 * Tout le contenu éditorial du site, derrière une seule interface (SiteContent).
 *
 * Au rendu, lib/content.ts interroge d'abord le CMS existant (celui qui lit
 * Supabase) et complète avec ce fichier. Si le CMS ne répond pas, ce fichier
 * suffit. Les composants ne connaissent que SiteContent.
 */
export type ServiceObject = 'shop' | 'bag' | 'bench' | 'phones' | 'chair' | 'cubes' | 'lighthouse' | 'plant' | 'window';
export type WorldKind = 'centauri' | 'nyrvanah' | 'jardin' | 'generic';

export interface Service {
  slug: string; title: string; text: string; tags: string[]; object: ServiceObject;
  /** Préremplit l'estimateur. Absent : le bouton mène au contact. */
  estimate?: TypeId;
}
export interface Project {
  slug: string; title: string; text: string; tags: string[]; url?: string; source?: string;
  image?: string; video?: string;
  world: { kind: WorldKind; background: string; accent: string; dark: boolean; object?: 'knot' | 'gem' | 'stack' | 'spiral' };
  /** Le petit geste proposé dans le monde. */
  play: { hint: string; button: string };
  /** Monde partagé : un écran par projet, le visiteur passe de l'un à l'autre. */
  items?: Project[];
}
export interface Diploma { year: string; title: string; school: string; url?: string }
export interface SkillStar { name: string; services: string[] }
export interface Skill { slug: string; title: string; text: string; figure: 'browser' | 'phone' | 'blocks' | 'database' | 'shield' | 'pencil'; stars: SkillStar[] }
export interface SiteContent {
  available: boolean; services: Service[]; projects: Project[]; diplomas: Diploma[]; skills: Skill[];
}

export const SITE = {
  name: 'Teko Fabrice',
  fullName: 'Teko Fabrice Folly',
  url: 'https://teko-fabrice.vercel.app/',
  host: 'teko-fabrice.vercel.app',
  available: true,
  email: 'tekofabricefolly@gmail.com',
  phone: '+33 7 45 17 88 05',
  phoneHref: 'tel:+33745178805',
  github: 'https://github.com/Teko13',
  linkedin: 'https://www.linkedin.com/in/teko-fabrice-folly-708a28233',
  description: "Teko Fabrice Folly, développeur web et mobile freelance en France. Sites vitrines, boutiques en ligne, applications web et mobiles : de l'idée à la mise en ligne.",
} as const;

export const CMS_API = 'https://teko-portfolio-cms.vercel.app/api/portfolio/';
const MEDIA = 'https://jhyipwupiwacqjrczsna.supabase.co/storage/v1/object/public/';

const S = { vitrine: 'site-vitrine', shop: 'e-commerce', app: 'application-web-sur-mesure', mobile: 'application-mobile', redo: 'refonte-optimisation', wp: 'integration-wordpress', seo: 'seo-technique', care: 'maintenance-hebergement' };

export const CONTENT: SiteContent = {
  available: SITE.available,
  services: [
    { slug: S.vitrine, title: 'Site vitrine', object: 'shop', estimate: 'vitrine', text: 'Un site clair et rapide pour présenter ton activité.', tags: ['Next.js', 'WordPress'] },
    { slug: S.shop, title: 'E-commerce', object: 'bag', estimate: 'ecommerce', text: 'Une boutique en ligne pour vendre tes produits, avec paiement sécurisé et gestion des commandes.', tags: ['WooCommerce', 'Next.js', 'Stripe'] },
    { slug: S.app, title: 'Application web sur mesure', object: 'bench', estimate: 'webapp', text: 'Un outil en ligne conçu pour ton besoin : espace client, plateforme, logiciel métier.', tags: ['React', 'Node.js', 'Symfony', 'PostgreSQL'] },
    { slug: S.mobile, title: 'Application mobile', object: 'phones', estimate: 'mobile', text: "Une appli pour iPhone et Android à partir d'un seul développement.", tags: ['React Native'] },
    { slug: S.redo, title: 'Refonte / optimisation', object: 'chair', estimate: 'refonte', text: 'Ton site actuel modernisé : nouveau design, chargement plus rapide, meilleur affichage sur mobile.', tags: ['Performance', 'UX'] },
    { slug: S.wp, title: 'Intégration WordPress', object: 'cubes', estimate: 'vitrine', text: 'Un site que tu peux modifier toi-même, sans toucher au code.', tags: ['WordPress', 'Elementor'] },
    { slug: S.seo, title: 'SEO technique', object: 'lighthouse', text: 'Les réglages techniques qui aident ton site à remonter dans les résultats de recherche.', tags: ['Balisage', 'Vitesse'] },
    { slug: S.care, title: 'Maintenance & hébergement', object: 'plant', text: 'Mises à jour, sauvegardes et surveillance : ton site reste en ligne et sécurisé.', tags: ['Docker', 'CI/CD'] },
  ],
  projects: [
    {
      slug: 'centauri', title: 'Centauri', text: "Plateforme SaaS d'orchestration d'IA générative.", tags: [], url: 'https://centauri-ai.fr',
      image: MEDIA + 'medias/projet_1783788391647_n4x19akhnen.png',
      world: { kind: 'centauri', background: '#071033', accent: '#4F7BFF', dark: true },
      play: { hint: 'Touche une planète : ton idée passe d’une IA à l’autre.', button: 'Envoyer une impulsion' },
    },
    {
      slug: 'nyrvanah', title: 'Nyrvanah', text: 'Une boutique en ligne pour une marque de vêtements.', tags: [], url: 'https://www.nyrvanah.fr/',
      image: '/projets/nyrvanah.jpg',
      world: { kind: 'nyrvanah', background: '#EFE6D8', accent: '#A9764B', dark: false },
      play: { hint: 'Fais tourner la robe, le tissu suit.', button: 'Faire tourner la robe' },
    },
    {
      slug: 'jardin-enchante', title: 'Jardin Enchanté', text: 'Site e-commerce de vente de fleurs.', tags: ['Next.js', 'Stripe'], url: 'https://jardin-enchante.vercel.app/', source: 'https://github.com/Teko13/jardin_enchante',
      image: '/projets/jardin-enchante.jpg',
      world: { kind: 'jardin', background: '#F8E9EC', accent: '#D85C86', dark: false },
      play: { hint: 'Passe sur les fleurs pour les faire éclore.', button: 'Cueillir le bouquet' },
    },
  ],
  diplomas: [
    { year: '2022', title: 'Titre RNCP niveau 5 (Bac +2), Développeur intégrateur web', school: 'OpenClassrooms', url: MEDIA + 'docs/diplome_1756508732732_v2m2xdyvut.pdf' },
    { year: '2024', title: 'Titre RNCP niveau 6 (Bac +3/4), Développeur concepteur logiciel', school: 'OpenClassrooms', url: MEDIA + 'docs/diplome_1756508299697_zdti1klvij.pdf' },
  ],
  skills: [
    {
      slug: 'web', title: 'Web full-stack', figure: 'browser', text: "Des applications web et des sites complets, du design jusqu'à la logique serveur.",
      stars: [
        { name: 'React.js', services: [S.app, S.shop] }, { name: 'Next.js', services: [S.vitrine, S.shop] }, { name: 'TypeScript', services: [S.app, S.mobile] },
        { name: 'Node.js', services: [S.app] }, { name: 'JavaScript', services: [S.vitrine, S.app, S.wp] }, { name: 'PHP', services: [S.wp, S.app] }, { name: 'Symfony', services: [S.app] },
      ],
    },
    { slug: 'mobile', title: 'Mobile', figure: 'phone', text: 'Des applications iOS et Android performantes et fluides.', stars: [{ name: 'React Native', services: [S.mobile] }] },
    {
      slug: 'cms', title: 'CMS', figure: 'blocks', text: 'Sites vitrines, blogs et e-commerce, pensés pour la visibilité et la sécurité.',
      stars: [{ name: 'WordPress', services: [S.vitrine, S.wp] }, { name: 'WooCommerce', services: [S.shop] }, { name: 'Elementor', services: [S.wp] }],
    },
    {
      slug: 'donnees', title: 'Bases de données & APIs', figure: 'database', text: 'Des données bien structurées et des APIs sécurisées, prêtes à grandir.',
      stars: [{ name: 'SQL', services: [S.app] }, { name: 'MySQL', services: [S.wp, S.shop] }, { name: 'PostgreSQL', services: [S.app] }, { name: 'Supabase', services: [S.app, S.mobile] }],
    },
    {
      slug: 'securite', title: 'Performance & sécurité', figure: 'shield', text: 'Des sites rapides, des données protégées, des accès maîtrisés.',
      stars: [{ name: 'JWT', services: [S.app, S.mobile] }, { name: 'OAuth', services: [S.app, S.mobile] }, { name: 'Supabase', services: [S.app, S.mobile] }],
    },
    {
      slug: 'design', title: 'UI/UX & responsive', figure: 'pencil', text: 'Des interfaces modernes, intuitives et adaptées à tous les écrans.',
      stars: [{ name: 'HTML', services: [S.vitrine, S.redo, S.seo] }, { name: 'CSS', services: [S.vitrine, S.redo] }, { name: 'Tailwind CSS', services: [S.vitrine, S.app, S.redo] }, { name: 'Figma', services: [S.vitrine, S.app, S.mobile, S.redo] }],
    },
  ],
};

/** Monde par défaut d'un projet ajouté depuis l'administration. */
export const DEFAULT_WORLD: Project['world'] = { kind: 'generic', background: '#E9ECF8', accent: '#5546C0', dark: false, object: 'knot' };
/** Les projets du CMS sans monde à eux se partagent celui-ci : une spirale d'écrans. */
export const SHARED: Omit<Project, 'items'> = {
  slug: 'autres-projets', title: 'Et aussi', text: 'D’autres sites que j’ai conçus et mis en ligne.', tags: [],
  world: { kind: 'generic', background: '#E9ECF8', accent: '#5546C0', dark: false, object: 'spiral' },
  play: { hint: 'Fais tourner la spirale, ou choisis un projet.', button: 'Projet suivant' },
};
export const DEFAULT_PLAY: Project['play'] = { hint: 'Fais tourner l’objet.', button: 'Faire tourner' };
