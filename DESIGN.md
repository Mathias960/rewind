# Rewind : règles de design

À relire avant toute modification visuelle. Le site doit ressembler à un vrai produit
(Letterboxd, Mubi, Serializd), pas à une page générée.

## Ce que font les vrais sites
- Le contenu fait le décor : affiches, images de films, notes. Pas de fausses interfaces,
  pas de maquettes « en direct », pas de halos colorés derrière.
- Une image de film est créditée (titre, année), comme Letterboxd.
- Peu de styles différents : une police (Geist), Inter Tight italique seulement là où elle est déjà.
- Les boutons disent ce qu'ils font. Pas de slogans, pas de flèches « → ».

## Interdit (tics de site IA)
- Titres découpés mot par mot qui montent, flou qui se dissipe (`filter: blur` en entrée).
- Inclinaison 3D au survol, reflets qui suivent la souris, halos flous animés (aurora, glow).
- Verre dépoli (`backdrop-filter`) en décoration : seulement sur une barre qui passe au-dessus du contenu (la barre en pilule flottante reste : choix de l'utilisateur, 2026-12-12).
- Pastilles avec point vert, étiquettes en majuscules espacées au-dessus des titres, numérotation 01/02/03.
- Grilles de cartes arrondies identiques avec la même ombre partout.
- Particules, curseurs, glitch, scintillements, écran « clique pour entrer ».
- Lettres serrées au-delà de -0.03em.

## Animation (règles Emil Kowalski + impeccable)
- Un seul moment par page (l'image du haut qui apparaît, la cascade du profil). Pas de vagues
  d'apparition au défilement, pas de parallaxe, pas de scroll « lissé » (Lenis retiré), pas de compteurs qui défilent.
- Le reste répond à une action : appui `scale(.97)` 100-160 ms, survol 150 ms (couleur, contour), menus 150-250 ms,
  changement de page 150-200 ms. Rien au-dessus de 300 ms pour l'interface.
- Courbe : `cubic-bezier(.23,1,.32,1)` pour entrer, `cubic-bezier(.77,0,.175,1)` pour bouger. Jamais `ease-in`, jamais de rebond.
- Jamais `transition: all`, jamais `scale(0)` (partir de .95 + opacité). Sortie plus rapide que l'entrée.
- Survol d'une affiche : un contour (comme Letterboxd), pas de saut ni de zoom.
- Pas de boucle décorative infinie (pochette qui tourne, image qui dérive).
- Toujours respecter `prefers-reduced-motion` (garder les fondus, retirer les déplacements).

## Animations en place
- L'affiche cliquée s'envole jusqu'à sa place sur la fiche (et revient au retour) : View Transitions, 0,5 s, courbe .77,0,.175,1 (js/motion.js).
- Le repère de l'onglet actif glisse d'une catégorie à l'autre (0,3 s), déplacé par la même transition.
- Les images arrivent en fondu (0,4 s) une fois chargées ; cachées seulement si le script tourne (html.js-fade).
- Pour en ajouter une : elle doit répondre à une action et montrer ce qui a changé.

## Texte
- Pas d'étiquette au-dessus du titre, pas de 2e ligne géante en italique pour une simple info (type, année) : elle va dans la ligne de méta.
- Inter Tight italique seulement pour les sous-titres de page voulus (catalogue). Instrument Serif retiré du site (reste une option de police de la carte de profil).
- Pas de flèche dans les boutons.

## Avant d'ajouter quelque chose
Est-ce que Letterboxd ou Mubi le ferait ? Sinon, ne pas l'ajouter.
