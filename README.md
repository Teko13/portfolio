# Portfolio de Teko Fabrice, « Mise en ligne »

Un site d'une page dessiné par une seule ligne en 3D. Le visiteur gribouille une idée ; son dessin devient un site, une appli, des objets, des mondes, une fusée, puis un satellite.

## Lancer le projet

Node 20.9 ou plus récent.

```bash
npm install
cp .env.example .env.local
npm run dev
```

| Commande | Rôle |
| --- | --- |
| `npm run dev` | développement sur http://localhost:3000 |
| `npm run build` | version de production |
| `npm start` | sert la version de production |
| `npm run typecheck` | vérification TypeScript stricte |
| `npm test` | tests : calcul du prix, géométrie de la ligne, récit, projets, contact |

## Variables d'environnement

| Variable | Obligatoire | Rôle |
| --- | --- | --- |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | pour recevoir les messages | mêmes clés que l'ancien site. Sans elles, le formulaire passe en mode démonstration et l'annonce clairement |
| `NEXT_PUBLIC_SITE_URL` | conseillé | adresse publique, pour le partage et le plan du site |
| `CMS_API_URL` | non | adresse du CMS, par défaut celle de l'ancien site |
| `CMS_DISABLED=1` | non | n'interroge pas le CMS |
| `CMS_TEXTS=1` | non | donne la priorité aux textes du CMS sur `config/content.ts` |

## Où changer quoi

- **Textes, services, projets, compétences, coordonnées** : `config/content.ts`
- **Prix, délais, options** : `config/pricing.ts`. Le calcul est dans `lib/estimate.ts` et reprend celui de l'ancien site.
- **Projets** : la base du CMS est la seule référence. Un projet ajouté, retiré, renommé ou déplacé là-bas l'est aussi ici, au plus tard une heure après. `config/content.ts` ne garde que le monde de chaque projet (couleurs, objet, geste) et une copie des textes, affichée seulement si le CMS est injoignable.
- **Relier un projet à son monde** : c'est automatique, par son titre ou par l'adresse de son site.
- **Nouveau projet** : sans rien toucher, il reçoit un monde par défaut. À partir de deux, ils partagent le monde « Et aussi ».
- **Donner son propre monde à un nouveau projet** : l'ajouter à `projects` dans `config/content.ts` avec le même titre que dans le CMS, puis choisir ses couleurs (`world.background`, `world.accent`, `world.ink`) et un objet prêt à l'emploi (`kind: 'generic'` avec `object` : `knot`, `gem` ou `stack`). Pour un objet sur mesure : un tracé dans `scene/shapes/projects.ts`, sa matière dans `scene/objects/projects.ts`, puis une ligne dans `scene/shapes/index.ts`, `scene/Director.tsx` et la table `VIEW` de `scene/lib/story.ts`.
- **Médias** : une image ou une vidéo retirée du stockage laisse place à une illustration. Les vidéos `.mov` ou de plus de 12 Mo sont ignorées, car elles ralentiraient la page. À leur place, `public/projets/` contient un extrait léger de sept d'entre elles. Un extrait sert tant que la vidéo du CMS est celle dont il vient (`clipOf`) ; dès qu'elle est remplacée, la nouvelle est utilisée.

## Comment c'est construit

```
app/          pages, métadonnées, route d'envoi /api/contact
components/   une partie du site par dossier, contenu rendu côté serveur
config/       contenu et tarifs
lib/          calcul du prix, description de la fusée, contact, navigation
scene/lib/    la ligne, la matière, le récit (positions de caméra), l'horloge unique
scene/shapes/ les tracés : chaque dessin est une liste de traits
scene/objects/ la matière qui se pose sur les tracés
store/        dessin, estimation, étapes
```

- **La ligne** garde toujours le même nombre de points (1024, 512 sur mobile). Chaque dessin les replace, aucun ne la coupe.
- **Le récit** est une fonction pure de la position de défilement (`scene/lib/story.ts`) : remonter la page donne exactement le même état.
- **Les vêtements de Personne** (`public/projets/tenues.bin`) viennent du dépôt « personne », allégés. Fichier gzip, petit-boutiste : la longueur de l'en-tête (4 octets), un en-tête JSON `[nom, sommets, indices]` par pièce, puis pour chaque pièce les x, les y, les z et les indices en écarts sur 16 bits, un octet d'ombre par sommet, et un octet de complément si besoin. Leurs contours sont dans `scene/shapes/outfits.json`.
- **La fusée** est décrite uniquement par les choix de l'estimateur (`lib/rocket.ts`).
- **Le dessin du visiteur** reste dans `sessionStorage`. Il ne part que si la case « Joindre mon gribouillis » est cochée.

## Sans 3D

Si WebGL est absent, si le contexte est perdu ou si le navigateur n'a pas de carte graphique (rendu logiciel), la même ligne est servie en illustrations SVG et tout reste utilisable. Les outils de mesure en ligne, comme PageSpeed Insights, tournent souvent sans carte graphique : ils peuvent donc noter cette version.

- `?webgl=0` coupe la 3D
- `?webgl=1` la force, même en rendu logiciel
- `?mesure` expose l'état de la scène dans `window.__teko`

`prefers-reduced-motion` pose les dessins directement, sans plongée ni décollage.
