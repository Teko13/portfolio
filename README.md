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
| `CMS_DISABLED=1` | non | n'interroge pas le CMS, affiche la copie de secours |

## Ce qui est dynamique, ce qui est en dur

| Partie | Source |
| --- | --- |
| Services : liste, ordre, textes, technos, lien avec l'estimateur | CMS, table `services` |
| Compétences : liste, ordre, textes, technos (dernière ligne « Stack : … ») | CMS, table `competences` |
| Projets : liste, ordre, textes, liens, image, vidéo | CMS, table `projets` |
| Parcours : année, titre, école, PDF | CMS, table `parcours` |
| Objets 3D, mondes des projets, gestes | en dur : `config/content.ts` et `scene/` |
| Accueil, profil, passions, coordonnées | en dur : `config/content.ts` et `components/` |
| Prix, délais, options | en dur : `config/pricing.ts`, calcul dans `lib/estimate.ts` |

Une modification dans l'administration apparaît au bout d'une minute environ : la première visite après ce délai fabrique la nouvelle page, la suivante la reçoit.

### Si la base ne répond pas

- **Site déjà en ligne** : la dernière page réussie reste servie, et chaque demande suivante réessaie. Le visiteur ne voit rien.
- **Base coupée pendant une mise en ligne** : la page sort avec la copie de `config/content.ts`. Le navigateur demande alors les vraies données à `/api/contenu`. Un petit trait animé l'indique sous la liste des projets, puis la page se met à jour sans déplacer le visiteur.
- **Toujours rien** : la copie reste, avec une phrase qui le dit.
- **Image de projet lente ou absente** : un site se dessine à la ligne en attendant, et reste s'il n'y a pas d'image.

### Projets et mondes

- **Relier un projet à son monde** : automatique, par son titre ou par l'adresse de son site.
- **Projet sans monde** : il reçoit un monde générique, à sa place dans la liste. Il y en a trois, différents. Au-delà de trois projets dans ce cas, ils partagent la spirale d'écrans « Et aussi ».
- **Donner son propre monde à un projet** : l'ajouter à `projects` dans `config/content.ts` avec le même titre que dans le CMS et ses couleurs (`world`). L'objet sur mesure demande un tracé dans `scene/shapes/projects.ts`, sa matière dans `scene/objects/projects.ts`, puis une ligne dans `scene/shapes/index.ts`, `scene/Director.tsx` et la table `VIEW` de `scene/lib/story.ts`.
- **Service ou compétence inconnus** : l'objet vient de l'illustration choisie dans l'administration (`OBJECT_OF`), la constellation des mots du titre (`FIGURE_OF`).
- **Médias** : une image ou une vidéo retirée du stockage laisse place à une illustration. Les vidéos `.mov` ou de plus de 12 Mo sont ignorées, car elles ralentiraient la page. À leur place, `public/projets/` contient un extrait léger de sept d'entre elles. Un extrait sert tant que la vidéo du CMS est celle dont il vient (`clipOf`) ; dès qu'elle est remplacée, la nouvelle est utilisée.

## Comment c'est construit

```
app/          pages, métadonnées, routes /api/contact et /api/contenu
components/   une partie du site par dossier, contenu déjà présent dans le HTML
config/       mise en scène, copie de secours et tarifs
lib/          lecture du CMS, calcul du prix, description de la fusée, contact, navigation
scene/lib/    la ligne, la matière, le récit (positions de caméra), l'horloge unique
scene/shapes/ les tracés : chaque dessin est une liste de traits
scene/objects/ la matière qui se pose sur les tracés
store/        dessin, estimation, étapes
```

- **La ligne** garde toujours le même nombre de points (1024, 512 sur mobile). Chaque dessin les replace, aucun ne la coupe.
- **Le récit** est une fonction pure de la position de défilement (`scene/lib/story.ts`) : remonter la page donne exactement le même état.
- **Les vêtements de Personne** (`public/projets/tenues.bin`) viennent du dépôt « personne », allégés. Fichier gzip, petit-boutiste : la longueur de l'en-tête (4 octets), un en-tête JSON `[nom, sommets, indices]` par pièce, puis pour chaque pièce les x, les y, les z et les indices en écarts sur 16 bits, un octet d'ombre par sommet, et un octet de complément si besoin. Leurs contours sont dans `scene/shapes/outfits.json`.
- **Le menu** est le voyage en miniature (`components/ui/thread.ts`) : le logo (`components/ui/logo.ts`), puis un fil 2D qui passe sous chaque étape, entoure celle où l'on est et vibre au défilement ou au toucher. Il n'est redessiné que si quelque chose bouge. Sur mobile, il serpente dans un menu plein écran.
- **La fusée** est décrite uniquement par les choix de l'estimateur (`lib/rocket.ts`).
- **Le dessin du visiteur** reste dans `sessionStorage`. On ne dessine qu'à la souris ou au stylet d'un ordinateur : au doigt et sur petit écran, l'ampoule se trace seule et le geste fait défiler la page (`TOUCH`, `lib/navigate.ts`). Il ne part que si la case « Joindre mon gribouillis » est cochée.

## Sans 3D

Si WebGL est absent, si le contexte est perdu ou si le navigateur n'a pas de carte graphique (rendu logiciel), la même ligne est servie en illustrations SVG et tout reste utilisable. Les outils de mesure en ligne, comme PageSpeed Insights, tournent souvent sans carte graphique : ils peuvent donc noter cette version.

- `?webgl=0` coupe la 3D
- `?webgl=1` la force, même en rendu logiciel
- `?mesure` expose l'état de la scène dans `window.__teko`

`prefers-reduced-motion` pose les dessins directement, sans plongée ni décollage.
