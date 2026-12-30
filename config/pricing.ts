/**
 * Grille tarifaire de l'estimateur.
 * Reprise à l'identique de l'ancien site (app.js, objet EST) : elle fait foi.
 *
 * `days` = jours ouvrés de travail. Le délai affiché en semaines en découle
 * (voir lib/estimate.ts). L'effet de chaque choix sur le délai vient lui aussi
 * du code d'origine.
 */
export type TypeId = 'vitrine' | 'ecommerce' | 'webapp' | 'mobile' | 'refonte';
export type SizeId = 's' | 'm' | 'l' | 'xl';
export type FeatId = 'contact' | 'blog' | 'pay' | 'users' | 'booking' | 'i18n' | 'admin' | 'notif' | 'map' | 'api';
export type DesignId = 'simple' | 'custom' | 'motion';
export type ExtraId = 'seo' | 'textes' | 'maint';
export type DelayId = 'normal' | 'urgent';

export interface RangeOption<I extends string> { id: I; label: string; desc: string; min: number; max: number; days: number }

export const PRICING = {
  type: [
    { id: 'vitrine', label: 'Site vitrine', desc: 'Présenter ton activité', min: 500, max: 1500, days: 8 },
    { id: 'ecommerce', label: 'Boutique en ligne', desc: 'Vendre tes produits', min: 500, max: 3500, days: 20 },
    { id: 'webapp', label: 'Application web', desc: 'Un outil sur mesure', min: 3500, max: 6000, days: 30 },
    { id: 'mobile', label: 'Application mobile', desc: 'iPhone et Android', min: 4500, max: 8000, days: 40 },
    { id: 'refonte', label: 'Refonte', desc: 'Moderniser un site existant', min: 700, max: 1400, days: 7 },
  ] satisfies RangeOption<TypeId>[],
  size: [
    { id: 's', label: 'Petit', desc: '1 à 3 pages', min: 0, max: 0, days: 0 },
    { id: 'm', label: 'Moyen', desc: '4 à 8 pages', min: 400, max: 800, days: 4 },
    { id: 'l', label: 'Grand', desc: '9 à 15 pages', min: 1000, max: 1800, days: 9 },
    { id: 'xl', label: 'Très grand', desc: 'Plus de 15 pages', min: 2000, max: 3500, days: 16 },
  ] satisfies RangeOption<SizeId>[],
  feat: [
    { id: 'contact', label: 'Formulaire de contact', desc: 'Recevoir des messages', min: 100, max: 200, days: 1 },
    { id: 'blog', label: 'Blog / actualités', desc: 'Publier des articles', min: 300, max: 500, days: 3 },
    { id: 'pay', label: 'Paiement en ligne', desc: 'Encaisser par carte', min: 600, max: 1000, days: 5 },
    { id: 'users', label: 'Comptes utilisateurs', desc: 'Inscription et connexion', min: 500, max: 900, days: 5 },
    { id: 'booking', label: 'Réservation', desc: 'Prise de rendez-vous', min: 500, max: 900, days: 4 },
    { id: 'i18n', label: 'Plusieurs langues', desc: 'Site traduit', min: 300, max: 600, days: 3 },
    { id: 'admin', label: 'Espace admin', desc: 'Gérer ton contenu toi-même', min: 600, max: 1200, days: 6 },
    { id: 'notif', label: 'Notifications', desc: 'E-mails ou alertes mobiles', min: 300, max: 600, days: 3 },
    { id: 'map', label: 'Carte', desc: 'Localiser des lieux', min: 200, max: 400, days: 2 },
    { id: 'api', label: 'Connexion à un outil', desc: 'Relier un logiciel existant', min: 400, max: 900, days: 4 },
  ] satisfies RangeOption<FeatId>[],
  design: [
    { id: 'simple', label: 'Simple et efficace', desc: 'Une base éprouvée, à tes couleurs', factor: 1 },
    { id: 'custom', label: 'Sur mesure', desc: 'Un design unique pour ta marque', factor: 1.25 },
    { id: 'motion', label: 'Sur mesure + animations', desc: 'Avec des effets comme sur ce site', factor: 1.5 },
  ] satisfies { id: DesignId; label: string; desc: string; factor: number }[],
  extra: [
    { id: 'seo', label: 'Référencement (SEO)', desc: 'Être mieux placé sur Google', min: 250, max: 450, days: 2 },
    { id: 'textes', label: 'Rédaction des textes', desc: 'Je rédige le contenu avec toi', min: 300, max: 600, days: 3 },
  ] satisfies RangeOption<ExtraId>[],
  /** Abonnement mensuel : n'entre JAMAIS dans le total. */
  maintenance: { id: 'maint' as const, label: 'Maintenance', desc: 'Mises à jour et sauvegardes', monthlyMin: 40, monthlyMax: 80 },
  delay: [
    { id: 'normal', label: "Pas d'urgence", desc: 'Délai standard', factor: 1, time: 1 },
    { id: 'urgent', label: 'Urgent', desc: 'Livraison accélérée', factor: 1.2, time: 0.7 },
  ] satisfies { id: DelayId; label: string; desc: string; factor: number; time: number }[],
  /** Arrondi des montants et conversion des délais, comme sur l'ancien site. */
  rounding: 50,
  daysPerWeek: 5,
  weekSpread: 0.35,
};
