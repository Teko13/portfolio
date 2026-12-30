import type { Metadata } from 'next';
import Link from 'next/link';
import { SITE } from '@/config/content';

export const metadata: Metadata = { title: 'Politique de confidentialité', description: 'Comment ce site utilise tes données.', alternates: { canonical: '/confidentialite' }, robots: { index: false, follow: true } };
export default function Privacy() {
  return (
    <main className="legal">
      <Link className="link" href="/">Retour au site</Link>
      <h1>Politique de confidentialité</h1>
      <p className="legal-note">Page à compléter par Teko Fabrice : statut et adresse de l&apos;entreprise, durée de conservation, coordonnées pour exercer ses droits. Ce qui suit décrit le fonctionnement technique réel du site.</p>
      <h2>Le formulaire de contact</h2><p>Ton nom, ton e-mail, ton message et, si tu la laisses jointe, ton estimation sont transmis par Telegram à Teko Fabrice, uniquement pour te répondre. Le site ne les enregistre pas dans une base de données.</p>
      <h2>Ton dessin</h2><p>Il reste dans ton navigateur et disparaît quand tu fermes l&apos;onglet. Il n&apos;est envoyé que si tu coches « Joindre mon gribouillis ».</p>
      <h2>Suivi</h2><p>Ce site n&apos;utilise ni cookie publicitaire, ni outil de mesure d&apos;audience. Les images et vidéos des projets sont servies par Supabase.</p>
      <h2>Une question ?</h2><p>Écris à <a className="link" href={`mailto:${SITE.email}`}>{SITE.email}</a>.</p>
    </main>
  );
}
