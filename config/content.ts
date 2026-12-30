import type { TypeId } from './pricing';

/**
 * Mise en scène du contenu, et sa copie de secours.
 *
 * Les services, les compétences, les projets et le parcours viennent du CMS (celui qui
 * lit Supabase) : lib/content.ts les demande à chaque nouveau rendu. Ce fichier n'y
 * ajoute que ce que la base ne connaît pas (objets 3D, mondes, gestes). Les textes qui
 * s'y trouvent ne servent que si le CMS est injoignable. Les composants ne connaissent
 * que SiteContent.
 */
export type ServiceObject = 'shop' | 'bag' | 'bench' | 'phones' | 'chair' | 'cubes' | 'lighthouse' | 'plant' | 'window';
export type WorldKind = 'centauri' | 'aero' | 'mue' | 'minaude' | 'sillage' | 'personne' | 'aplomb' | 'certiscan' | 'generic';

export interface Service {
  slug: string; title: string; text: string; tags: string[]; object: ServiceObject;
  /** Préremplit l'estimateur. Absent : le bouton mène au contact. */
  estimate?: TypeId;
}
export interface Project {
  slug: string; title: string; text: string; tags: string[]; url?: string; source?: string;
  image?: string; video?: string;
  /** Vidéo du CMS dont `video` est un extrait léger. Si le CMS en change, c'est la nouvelle qui sert. */
  clipOf?: string;
  world: { kind: WorldKind; background: string; accent: string; dark: boolean; /** Couleur de la ligne. */ ink?: string; object?: 'knot' | 'gem' | 'stack' | 'spiral' };
  /** Le petit geste proposé dans le monde. */
  play: { hint: string; button: string };
  /** Monde partagé : un écran par projet, le visiteur passe de l'un à l'autre. */
  items?: Project[];
}
export interface Diploma { year: string; title: string; school: string; url?: string }
export interface SkillStar { name: string; services: string[] }
export interface Skill { slug: string; title: string; text: string; figure: 'browser' | 'phone' | 'blocks' | 'database' | 'shield' | 'pencil'; stars: SkillStar[] }
export interface SiteContent {
  available: boolean; /** Le CMS n'a pas répondu : c'est la copie de secours qui s'affiche. */ backup: boolean;
  services: Service[]; projects: Project[]; diplomas: Diploma[]; skills: Skill[];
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
  available: SITE.available, backup: false,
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
      slug: 'aero-vision', title: 'Aero Vision', text: 'Landing page e-commerce immersive pour des lunettes connectées.', tags: [], url: 'https://aero-vision-theta.vercel.app/',
      image: MEDIA + 'medias/projet_1795965972765_nyi6mwpkc7.jpg', video: '/projets/aero-vision.mp4', clipOf: 'projet_video_1795978606065_cy86c89h9zd',
      world: { kind: 'aero', background: '#E9EBF0', accent: '#5546C0', ink: '#19191B', dark: false },
      play: { hint: 'Touche les lunettes : elles s’ouvrent, pièce par pièce.', button: 'Démonter, remonter' },
    },
    {
      slug: 'mue', title: 'MUE', text: 'Un site e-commerce immersif pour une marque de coque de téléphone.', tags: [], url: 'https://mue-rhino.vercel.app/', source: 'https://github.com/Teko13/mue',
      image: MEDIA + 'medias/projet_1798636114103_cfmi9nne5um.png', video: '/projets/mue.mp4', clipOf: 'projet_video_1798637964537_box341uso4e',
      world: { kind: 'mue', background: '#F1E6DA', accent: '#1F3FD6', ink: '#1D1B1A', dark: false },
      play: { hint: 'Touche le téléphone : il change de peau.', button: 'Changer de coque' },
    },
    {
      slug: 'minaude', title: 'Minaude', text: 'Un site e-commerce pour une marque de cosmétique.', tags: [], url: 'https://minaude.vercel.app/', source: 'https://github.com/Teko13/minaude',
      image: MEDIA + 'medias/projet_1798636314571_dz74u4f0mqc.png', video: '/projets/minaude.mp4', clipOf: 'projet_video_1798638001232_nckke6p6lo',
      world: { kind: 'minaude', background: '#FFD9E6', accent: '#C2185F', ink: '#4A0F2C', dark: false },
      play: { hint: 'Touche le rouge à lèvres : son ruban se noue.', button: 'Nouer le ruban' },
    },
    {
      slug: 'sillage', title: 'Sillage', text: 'Un site immersif pour une agence de voyage.', tags: [], url: 'https://sillage-trip.vercel.app/', source: 'https://github.com/Teko13/sillage',
      image: MEDIA + 'medias/projet_1798636703784_wqhkorukv7e.png', video: '/projets/sillage.mp4', clipOf: 'projet_video_1798636716405_2y2tri3jd1f',
      world: { kind: 'sillage', background: '#DDE7E0', accent: '#D9481F', ink: '#10312B', dark: false },
      play: { hint: 'Fais tourner le hublot : le ciel bouge avec toi.', button: 'Changer de ciel' },
    },
    {
      slug: 'personne', title: 'Personne', text: 'Un site e-commerce immersif pour une marque de vêtement.', tags: [], url: 'https://personne-shop.vercel.app/', source: 'https://github.com/Teko13/personne',
      image: MEDIA + 'medias/projet_1798636521917_9hgak5p4p4p.png', video: '/projets/personne.mp4', clipOf: 'projet_video_1798638030550_jmhfcm2yv1',
      world: { kind: 'personne', background: '#F5F1E4', accent: '#A5281B', ink: '#17171A', dark: false },
      play: { hint: 'Touche la tenue pour en essayer une autre.', button: 'Changer de tenue' },
    },
    {
      slug: 'aplomb', title: 'Aplomb', text: 'Site vitrine immersif pour une société de construction.', tags: [], url: 'https://aplomb-build.vercel.app/', source: 'https://github.com/Teko13/aplomb',
      image: MEDIA + 'medias/projet_1798634692888_doy2lbqm8x7.png', video: '/projets/aplomb.mp4', clipOf: 'projet_video_1798638063423_x8rwzjmbdhb',
      world: { kind: 'aplomb', background: '#E4E2DC', accent: '#BD3216', ink: '#2B2E31', dark: false },
      play: { hint: 'Touche l’immeuble : la grue pose l’étage suivant.', button: 'Poser un étage' },
    },
    {
      slug: 'certiscan', title: 'CertiScan', text: "Application web de vérification de l'authenticité des documents administratifs français via les codes QR 2D-Doc.", tags: [], url: 'https://certiscan-one.vercel.app/',
      image: MEDIA + 'medias/projet_1762798198091_4zmherm1qm.png', video: '/projets/certiscan.mp4', clipOf: 'projet_video_1763037144761_gfme1i2dv3q',
      world: { kind: 'certiscan', background: '#161618', accent: '#FACC15', ink: '#F3F0E4', dark: true },
      play: { hint: 'Touche le document : le téléphone vérifie s’il est vrai.', button: 'Scanner le document' },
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

/** Mondes génériques des projets qui n'ont pas encore le leur, dans l'ordre où ils se présentent. */
export const DEFAULT_WORLDS: Project['world'][] = [
  { kind: 'generic', background: '#E9ECF8', accent: '#5546C0', dark: false, object: 'knot' },
  { kind: 'generic', background: '#F8EBE6', accent: '#B3442E', dark: false, object: 'gem' },
  { kind: 'generic', background: '#E4F0EE', accent: '#1F6F66', dark: false, object: 'stack' },
];
/** Au-delà de trois projets sans monde dédié, ils se partagent celui-ci : une spirale d'écrans. */
export const SHARED: Omit<Project, 'items'> = {
  slug: 'autres-projets', title: 'Et aussi', text: 'D’autres sites que j’ai conçus et mis en ligne.', tags: [],
  world: { kind: 'generic', background: '#E9ECF8', accent: '#5546C0', dark: false, object: 'spiral' },
  play: { hint: 'Fais tourner la spirale, ou choisis un projet.', button: 'Projet suivant' },
};
export const DEFAULT_PLAY: Project['play'] = { hint: 'Fais tourner l’objet.', button: 'Faire tourner' };

/** Illustration choisie dans l'administration (table `scenes`) → objet 3D, pour un service que ce fichier ne connaît pas. */
export const OBJECT_OF: Record<string, ServiceObject> = {
  'faaa8682-5a7b-429c-8346-755790636bbb': 'shop', 'ceafe2b8-d9ee-48c7-b4dd-d44ecfb2a29d': 'bag', '2ec55fce-cb3c-41d8-9836-57a3278b1231': 'bench', 'a032269a-ec4d-475a-aa1c-0ceaada51fa8': 'phones',
  '9e2140dd-60ed-491b-8383-e0db56b0f4ee': 'chair', '537ac448-dadd-4336-975b-db11b2cc3250': 'lighthouse', 'ce1e13ea-419b-41d9-a82c-a45fab43bc3a': 'plant', '6713e414-6b02-4160-8980-59e701722a23': 'cubes',
};
/** Titre d'une compétence → figure de sa constellation. La première règle qui convient l'emporte. */
export const FIGURE_OF: [RegExp, Skill['figure']][] = [[/mobile/i, 'phone'], [/cms|wordpress|no.?code/i, 'blocks'], [/donn[ée]e|\bapis?\b|sql|back/i, 'database'], [/s[ée]curit|perf|devops|test/i, 'shield'], [/\bui\b|\bux\b|design|responsive/i, 'pencil']];
