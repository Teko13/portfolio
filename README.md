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
| `npm test` | tests : calcul du prix, géométrie de la ligne, récit, contact |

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
- **Projets** : ceux de `config/content.ts` (Centauri, Nyrvanah, Jardin Enchanté) ont chacun leur monde et s'affichent toujours. S'ils existent aussi dans le CMS, celui-ci met à jour leurs liens et leurs images.
- **Tous les autres projets du CMS** apparaissent d'eux-mêmes dans le monde « Et aussi », dans l'ordre du CMS, sans toucher au code. La page se met à jour au plus tard une heure après.
- **Donner son propre monde à un projet** : l'ajouter à `projects` dans `config/content.ts` avec le même titre que dans le CMS, puis choisir sa couleur (`world.background`, `world.accent`) et son objet (`knot`, `gem` ou `stack`).
- **Médias** : une image ou une vidéo retirée du stockage laisse place à une illustration. Les vidéos `.mov` ou de plus de 12 Mo sont ignorées, car elles ralentiraient la page.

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
- **La fusée** est décrite uniquement par les choix de l'estimateur (`lib/rocket.ts`).
- **Le dessin du visiteur** reste dans `sessionStorage`. Il ne part que si la case « Joindre mon gribouillis » est cochée.

## Sans 3D

Si WebGL est absent, si le contexte est perdu ou si le navigateur n'a pas de carte graphique (rendu logiciel), la même ligne est servie en illustrations SVG et tout reste utilisable. Les outils de mesure en ligne, comme PageSpeed Insights, tournent souvent sans carte graphique : ils peuvent donc noter cette version.

- `?webgl=0` coupe la 3D
- `?webgl=1` la force, même en rendu logiciel
- `?mesure` expose l'état de la scène dans `window.__teko`

`prefers-reduced-motion` pose les dessins directement, sans plongée ni décollage.
