# 🗺 Roadmap — moins de jeux, des vrais

> Les règles sont dans `CLAUDE.md`. Ce document ne dit que **où on en est**,
> **ce qui reste**, et **ce qui a été sorti ou refusé** (à ne jamais
> reproposer sans que le père le demande). Le journal détaillé d'avant le
> 27/10 est dans `git log` (et `git show 016005d:ROADMAP.md` pour l'ancien
> document en entier) ; l'histoire de chaque jeu est dans l'en-tête de son
> fichier.

Objectif : des jeux **plein écran, avec une vraie boucle** (enjeu, rampe liée
à la performance, near-miss, outro), au niveau des jeux Flash qu'on aimait. Un
jeu par itération, livré, joué, capturé.

---

## Le catalogue — 45 jeux

| Univers | Jeux |
|---|---|
| **Jouer** (15) — on s'amuse, on peut perdre | La Tour de Glace · Ninja Verger · Cache-Cache · Devine mon dessin · Labyrinthe · Puzzle (et son mode Taquin) · Memory · Le Chœur · Puissance 4 · Perles Miroir · Le Jeu des différences · Le Labyrinthe à bille · Le Pont du tracteur · Le Mikado · Les Aiguillages |
| **Apprendre** (14) — on travaille, jamais de sanction | Quelle heure ? · Le Potager (+ − × ÷) · Le Marché · L'Intrus · Le Tour du Monde · Voyage dans l'Espace · Suites Logiques · Chasse aux lettres · La Poste aux Phrases · Le Tracteur · Le Géoplan · Le Tri des déchets · Les Échecs · L'Atelier des Couleurs |
| **Créer** (16) — pas de note | Habille-toi · Les Bijoux · Petit Piano · Feu d'Artifice · L'Atelier · La Cuisine (pizza ou gâteau) · L'Animal qui répète · La Ferme à construire · Mon cartable · Les Monuments · La Poterie · Le Château de sable · L'Aquarium · Le Salon de coiffure · La Cascade de Dominos · Le Courrier |

**Archivés** (le code, l'affiche et le bot sont gardés, plus aucune tuile ;
les filles n'aiment pas) : Le Flipper · 1, 2, 3… Soleil !

Jeux en vraie 3D : la Tour, Cache-Cache, Labyrinthe, Puzzle,
Memory, le Chœur, Perles Miroir, les Différences, la Bille, le Pont, le Mikado, les Aiguillages, l'Espace,
Suites Logiques, Tour du Monde, le Tracteur, le Géoplan, le Tri des déchets, les Échecs, l'Atelier des Couleurs, Habille-toi, les
Bijoux, la Cuisine, l'Animal qui répète, la Ferme à construire, Mon cartable,
les Monuments, la Poterie, le Château de sable, l'Aquarium, la Cascade de
Dominos.

---

## Le lot du 27/10 — fait (plan validé : « GO », « pousse tout sur main »)

1. ✅ **Couper** : le choix de joueuse (masqué depuis le 10/09) et la
   princesse (partie le 6/10) sortent du code — une seule sauvegarde « famille »
   (`core/save.ts`, la conversion des anciennes testée) ; le code mort ; la
   Pizzeria et la Pâtisserie fusionnées en **La Cuisine** (`variants` dans la
   coquille : la pizza ou le gâteau à l'ouverture) ; CLAUDE.md et cette
   ROADMAP réduits de moitié.
2. ✅ **Les bugs** trouvés le 27/10 (relecture de tout le code par trois agents) :
   minuteurs qui survivent à un changement de mode, Devine mon dessin, écran
   de fin relancé par une tape de trop, chargement infini si la 3D échoue,
   Lettres, graines de la glace, Intrus, Espace, micro qui reste ouvert,
   portraits rendus en pleine partie, fuites de la Cuisine et des paillettes ;
   le pré de l'accueil et les portraits gardés sur le disque (ils se
   rendaient à chaque ouverture : 17 s de fil bloqué en 3D logicielle).
3. ✅ **Leviers 2 et 3** : `core/mine.ts` (une création par fille : cartes
   Jade / Joyce, photo, sauvegarde aux mêmes clés, « Changer », la poubelle à
   deux touchers pour la Ferme, le Cartable ET les Monuments, « Fini » protégé
   du double toucher) ; `core/touchcam.ts` (les doigts suivis un par un, le
   tour avec élan, pour les objets qu'on tourne et le plateau de la ferme ;
   le globe et l'Espace gardent leurs caméras).
4. ✅ **Levier 4** : la mémoire du Potager (`facts.ts`) rendue générique, pour
   l'Horloge, le Tour du Monde, les Lettres et le Marché (tirage sans remise,
   un raté revient trois questions plus loin, rien ne fane).
5. ✅ **Huit nouveaux jeux** (choisis le 27/10), faits en parallèle par trois
   sessions, chacun avec sa vignette, son affiche, sa main et son bot :
   - **Jouer** : 1, 2, 3… Soleil ! (l'épouvantail de la ferme se retourne ;
     le cochon et le mouton courent aussi) · le Jeu des différences (deux
     fermes de Cache-Cache qu'on tourne ensemble ; des différences cachées à
     la flamme) · le Labyrinthe à bille (sa propre tuile : la tablette
     inclinée, ou le doigt).
   - **Apprendre** : le Tracteur à programmer (des flèches sur un pré
     quadrillé) · le Géoplan (élastiques sur la plaque à picots).
   - **Créer** : la Poterie (le tour, la peinture, le four) · le Château de
     sable (moules, douves, la marée) · l'Aquarium (son poisson dessiné qui
     nage, sans Claude). Les trois rangent une création par fille
     (`core/mine.ts`).

**À confirmer par le père** : la pizza n'a pas de niveau (cuisson de 7 s) ;
le gâteau a la musique de la cuisine ; à la fleur du Tour du Monde, une
manche est moitié animaux, moitié pays (au lieu d'un pile ou face à chaque
question) ; le Labyrinthe à bille a sa propre tuile (pas un 4ᵉ mode du
Labyrinthe).

## Le lot du 29/10 — l'imagier (plan validé : « parfait 500 mots, parfait memory »)

Joyce : « c'est quasiment toujours les mêmes mots ».

1. ✅ **La Chasse aux lettres, à la flamme** : le mot n'est plus montré au
   début (la photo et la voix seulement).
2. ✅ **L'imagier** (`core/imagier.ts`) : de 76 photos à 324 (le père : « on
   peut s'arrêter à 200 photos »),
   rangées par thème (iNaturalist, NASA, Commons ; chaque photo regardée sur
   planche-contact). Chacune porte son niveau d'orthographe (fleur ≈ CP,
   éclair ≈ CE1, flamme ≈ CE2-CM1) et son défi de dessin.
3. ✅ **La Chasse aux lettres** tire ses mots de l'imagier (vingt-deux avant),
   sans remise d'une partie à l'autre ; mots composés (blancs et tirets posés
   d'avance) ; à la flamme, les lettres en trop sont des fautes probables.
4. ✅ **Devine mon dessin** : une centaine de sujets qui se dessinent (la tarte aux
   fruits est sortie), sans remise d'une partie à l'autre ; le devineur
   connaît tout l'imagier.
5. ✅ **Le Memory à thèmes** : Espace, Mer, Petites bêtes, Animaux, Oiseaux,
   Nature, Gourmandises, Tout mélangé — le thème, puis le niveau.

## Le lot du 21/11 — deux jeux demandés par le père (plan validé : « OK »)

1. **Les Échecs** (Apprendre) — **fait**. Pas une partie : huit exercices
   par séance sur un échiquier de bois, pièces Staunton (choix du père, pour
   les reconnaître sur un vrai jeu). Six leçons : ranger · bouger (des
   pommes à attraper) · prendre · sortir d'un échec · mat en un coup · le
   roque, la promotion, la prise en passant. Fleur = les trois premières,
   éclair = + l'échec, flamme = le mat et les coups spéciaux. Règles et
   tirages dans `core/chess.ts` (testés).
   **À voir sur la tablette** : la lisibilité des pièces blanches, `?fps`.
   **Pistes si ça plaît** : jouer une vraie partie à deux sur la tablette ;
   le mat en deux coups ; la fourchette du cavalier.
2. **Le Salon de coiffure** (Créer) — **jouable, à valider sur la tablette**. Trois essais refusés
   (une tête en formes simples : « vieux pantin de bois » ; une illustration
   Canva découpée et animée : « flou, lagguy, de la daube » ; des rubans
   étirés). Le plan validé (« go », 23/11) : des cheveux faits de FILS.
   - **Phase 1, validée (« c'est good », 23/11)** : `core/hair.ts` (300
     mèches guides, pas fixe, inextensibles, une forme de repos, le sommeil
     des mèches immobiles, tout dans le repère de la tête — testé) et
     `core/hair3d.ts` (≈ 3 600 fils, lumière des cheveux, teinte au choix).
     Démo hors de l'app : `.maquette/coiffure/` (publiée en page privée).
   - Décisions du père : le **visage 1** (le corps de base de VRoid, CC0,
     sans coiffure : `Base_Female.vrm`) ; des cheveux **légers**, sans
     rebond, qui ne passent jamais devant les yeux ; **le doigt prend ce
     qu'il touche** — des cheveux : on les attrape (même tout en bas du
     dos) ; le corps ou le vide : le buste tourne. Aucun bouton ni zone
     pour tourner (« pas de clic supplémentaire »). Ligne de texte pour le
     père toujours affichée ; cinq teintes.
   - **Phase 2, en cours** : le pas à pas en RECETTES (étapes, attaches,
     côté de chaque mèche). ✅ **La queue de cheval**, validée par le père,
     refaite à la carte graphique : brosser → rassembler dans le rond → l'élastique. Les
     décisions qui tiennent : sous les cheveux tirés, une CALOTTE lisse
     posée sur le vrai cuir chevelu du modèle (des fils tirés faisaient des
     « écailles ») ; l'élastique entoure un court faisceau qui SORT de la
     tête, perpendiculaire au flux (couché, il « rentrait dans la tête ») ;
     pendant le rassemblement, les cheveux glissent SUR le crâne et restent
     des fils, la chevelure se lisse d'un seul fondu à la fin ; **on prend
     une grosse poignée, elle seule bouge** (aucun rangement automatique,
     un simple toucher ne prend rien, lâchée hors du rond elle retombe).
     La brosse **laquée lilas à étoile** et l'élastique **à nœud de satin**,
     choisis par le père (`core/salonobj3d.ts`).
     🔧 **Les couettes** : brosser → la raie, qui s'ouvre sous le doigt et
     s'achève seule (trop courte, elle se reprend ; à l'envers, elle
     compte) → un côté, son nœud rose → l'autre côté, son nœud bleu. La
     tête tourne d'elle-même, doucement, en emmenant les cheveux. Jugées
     « pas mal » par le père, à confirmer au doigt sur la tablette (le bot
     les joue de bout en bout, ce n'est pas une validation).
     🔧 **La tresse** (`core/braid3d.ts`), jouable, à valider : brosser →
     rassembler à la nuque → trois mèches, on passe au doigt celle qui
     s'éclaire par-dessus celle du milieu, une fois d'un côté, une fois de
     l'autre, huit fois, rien d'automatique → l'élastique au bout. La
     physique ne donne que la ligne ; les trois brins se calculent autour.
   - **Phase 3, dans l'app** (`games/coiffure.ts`, Créer) : 🔧 ouverte
     directement chez la fille choisie sur l'accueil, les trois coiffures en
     images, les cinq teintes, la main sur chaque geste, le sourire et la
     fête, la dernière coiffure finie gardée par fille (`ferme:coiffure:<qui>`),
     l'affiche, le bot complet (tresse + couettes), précompilation des shaders
     (brosse, élastiques, anneaux, raie, tresse) et nettoyage GPU au démontage.
     Moins de fils quand la tablette peine. À essayer au doigt.
   - ⬜ Mesurer `?fps` sur la tablette (c'est un VRM : la règle du projet).
   - ⬜ Après (sur demande) : les autres coiffures, le salon libre, le
     miroir, les vêtements d'origine du modèle.
   - Imperfections connues : le contour bosselé des cheveux lâchés vus du
     dessus (la raie), une poignée posée repasse sous les cheveux encore
     lâchés, l'ouverture en trois mèches est un fondu.

---

## Le Courrier (Créer) — plan validé

Joyce et Jade s'écrivent pour de vrai, chacune son tour, sur la tablette :
la feuille (dessiner, écrire, coller, parler), l'enveloppe (plier, la cire,
le timbre), la boîte aux lettres de sa sœur, son drapeau. Conception et plan :
`docs/superpowers/specs/` et `docs/superpowers/plans/`.

1. ✅ **Les outils communs** : les pinceaux sortis de l'Atelier (identique au
   pixel près), le texte et le clavier, la voix gardée, le coffre, la main à
   deux doigts.
2. 🔧 **La lettre** : faite, à essayer sur la tablette — `?fps` aux boîtes et
   pendant l'envoi, un envoi complet par Jade sans aide, la durée de la
   cérémonie à la troisième lettre, le micro et la voix qui lit.
3. ✅ Les écritures « à la main » et « d'école » : Gochi Hand et Playwrite FR
   Moderne (SIL OFL), embarquées et créditées.
4. ✅ **Garder les lettres d'un appareil à l'autre** : le coffre en ligne
   (D1 et R2 sur Cloudflare, troisième exception de la règle 3 ; conception
   et plan dans `docs/superpowers/`). En ligne, vérifié de bout en bout sur
   le vrai site : écriture, lettre dans D1, dessin dans R2, ouverture chez
   l'autre, poubelle. À voir sur la tablette : ses anciennes lettres partent
   en ligne à sa première ouverture du Courrier.
5. ✅ **Le facteur** (2/12, plan validé : « parfait ») : jouer en même temps
   sur deux appareils ; une lettre postée fait sortir « Nouveau message de
   Joyce » sur l'autre, par-dessus n'importe quel jeu, et la carte touchée
   ouvre le Courrier chez la destinataire (conception : § 10 de
   `2026-11-26-courrier-en-ligne-design.md`). À voir sur la tablette et le
   PC : le délai réel, la clochette, la place de la carte dans les jeux à
   outils en haut à droite.
6. ✅ **Les photos des créations dans les lettres** (plan validé : « Oui,
   validé ») : la photo de chacune des créations part en ligne en grand
   dès qu'on la quitte (R2, sous `creations/` : la règle 3 élargie aux
   photos ; les créations restent sur l'appareil) ; une création vide n'a pas
   de photo, la poubelle l'efface. Dans « Coller », l'onglet « Créations » :
   les siennes, en ligne et sur l'appareil (aucune : les affiches des jeux,
   pâlies) ; collée, la photo devient un polaroïd de la lettre (4 au plus) ;
   chez sa sœur, un toucher l'ouvre en grand. Conception et plan :
   `docs/superpowers/`. À voir sur la tablette : rien ne se sent en quittant
   une création, même quand la 3D a ralenti (la photo remonte alors la
   densité : 46 ms au lieu de 20 sur le PC), ses photos arrivent dans R2 ; l'onglet, coller, ouvrir en
   grand ; hors ligne, le cadre vide d'une photo pas venue ; dans les
   Monuments, un drapeau qu'on vient de poser se reprend-il d'un toucher
   rapide (le bot le ratait pendant son apparition, sur un vrai GPU).

## Le Potager, la progression (28/11) — plan validé : « je valide tes 3 reco »

Retour du père : Joyce en Moyen n'avait que la table de 8 et de 10 ; Parcours
et Découvre, on ne comprenait pas ce qu'on faisait.

1. ✅ **Ses tables et sa mémoire** : Jade / Joyce à l'ouverture, ses
   opérations, ses tables (dix pastilles) et son niveau retenus pour elle ;
   une mémoire des calculs par fille (copie de l'ancienne mémoire commune).
2. ✅ **Le niveau ne règle plus que l'aide** : fleur = les plantes et trois
   réponses, éclair = la mémoire décide, flamme = le pavé sans aide.
3. ✅ **Découvre puis Récolte** : Découvre en libre à l'ouverture (ses tables
   seules, la table qui chante dans la marge, ni compteur ni but), le panier
   de la Récolte qui appelle après trois découvertes. Le Parcours sort.
4. ✅ **La récolte répartie entre ses tables** (`PlanOpts.group`) : la cause
   du « 8 et 10 » était les × 1 et × 10 sondés d'abord, puis les six calculs
   ratés reposés deux fois chacun.

À voir sur la tablette : Joyce sur ses tables à l'éclair, deux ou trois
parties de suite (la table qu'elle apprend doit revenir souvent, les autres
en révision) ; Jade sur ses additions.

## Le Pont du tracteur (Jouer) — plan validé : « Oui, lot 1 »

Un vrai jeu de construction physique : le tracteur de la ferme traverse une
rivière sur un pont posé planche par planche (conception et plan dans
`docs/superpowers/`).

1. ✅ **Lot 1** : le treillis en triangles, la pose au doigt (d'une cheville
   tenue vers une voisine, un toucher rend la planche), la vraie physique
   (cannon-es : goupilles, ressorts de flexion, rupture progressive) ; six
   rivières de plus en plus larges, la pile comptée en images, un cœur par
   pont cassé (le pont revient tel qu'il était), le « presque » (l'animal
   sue à grosses gouttes ; jamais un cœur, ce sont les vies), l'outro,
   les trois niveaux ; vignette, affiche, main, bot.
2. ✅ **La refonte du 7/12** (lot d'Antigravity, gardé tel quel par le père
   le 9/12) : une vallée en 3D (ciel, rivière animée, berges, tablier à
   garde-corps, poutres de renfort, tracteur aux roues qui tournent et à la
   cheminée qui fume, `core/pont3d.ts`) ; une planche se pose d'un toucher
   sur un guide lumineux (les places possibles, pas la réponse ; le glisser
   d'une cheville à l'autre marche toujours) ; un toucher sur une planche la
   retire ; Annuler et Effacer ; le bouton Idée montre 5 s le plan en
   triangles, en vert, sans pénalité.
3. ⬜ **Lot 2** (sur demande du père) : un rocher au milieu pour les rivières
   de 6 à 8 planches, les cordes, la charrette chargée (plus lourde), la
   courbure dessinée dans la planche.

À voir sur la tablette : le toucher sur un guide et le geste au doigt (le
rayon de prise d'une cheville, un tiers de planche), la lisibilité des
couleurs de force, la fluidité de la vallée pendant une traversée de 16
planches (`?fps`).

## Le Mikado (Jouer) — déroulé validé : « Look A, déroulé OK »

✅ Un tas de baguettes peintes en 3D sur la table de la ferme (cannon-es,
contacts « gélules ») : on soulève une baguette et on l'emmène hors du tas
sans faire bouger les autres ; elle file dans la boîte (+1, la dorée +3).
Fleur 12 baguettes, 3 cœurs, seuil du raté 0,30 · éclair 16, 3, 0,22 ·
flamme 20, 2, 0,18 ; +3 baguettes et un faisceau plus serré par tas vidé,
quatre tas pour finir. Le frisson (une voisine qui frémit s'allume en
orange, tremble, le cœur bat) est le near-miss ; le raté arrête la manche
et relance le même tas. Spec et plan : `docs/superpowers/`.
À voir sur la tablette : la prise d'une baguette fine au doigt (30 px de
tolérance) ; `?fps` sur le tas de 29 de la flamme, au lâcher.

## L'accueil « Chez elle » — conception validée (maquettes « Chez elle »)

- ✅ « Qui joue ? » au démarrage et après plus de 10 min cachée ; son portrait ramène au choix
- ✅ Chez elle : sa boîte aux lettres (le Courrier sorti de Créer), ses 3 derniers jeux, trois portes
- ✅ Un univers : carrousel de grandes affiches, rangée des vignettes. Depuis le 7/12 au soir (Antigravity, gardé tel quel par le père le 9/12) : calage souple (il peut s'arrêter entre deux affiches), flèches ‹ ›, noms visibles sous chaque affiche, plus de chevauchement, aucun rendu React pendant le défilement
- ✅ Plus aucun jeu ne redemande qui joue : les 8 créations, le Potager, le Courrier
- ✅ Niveau, variante, opérations, tables et meilleure note retenus pour chacune (les notes communes d'avant recopiées pour les deux)
- ⬜ Vérifier sur la tablette : fluidité du carrousel (`?fps`), taille des cibles
- ⬜ La pastille de la boîte compte les lettres en ligne seulement (sans réseau : pas de pastille)

## La page du père (/admin) — plan validé (« ok pour un /admin », 7/12)

- ✅ Toutes les lettres du Courrier, entières (la feuille du jeu), de la plus récente à la plus ancienne : qui, à qui, quand, l'état
- ✅ Trois filtres : Envoyées, Jetées, Brouillons ; les fichiers chargés lettre par lettre au défilement
- ✅ Lecture seule (`/api/courrier/toutes`, testé) : une lettre lue reste « pas encore ouverte » pour sa destinataire
- ✅ Une page à part, son propre build, aucun lien depuis l'app, derrière le code de la famille
- ⬜ Essayer sur le téléphone du père (la feuille au doigt, le zoom)

## Le lot d'Antigravity du 7/12 : relu le 9/12, gardé

Fait le 7/12 au soir par un autre agent (Antigravity), en ligne depuis ;
relu le 9/12 : lint, tests, smoke et bots verts, la doc remise d'accord,
quatre petits défauts corrigés (le Corail, un émoji, « il » pour la vache,
une consigne écrite).

- ✅ **Les Aiguillages** (Jouer) : des trains en bois sortent du tunnel, on
  touche les aiguillages pour que chacun rejoigne la gare de sa couleur ;
  fleur 3 gares, 2 aiguillages, 1 train ; éclair et flamme 4 gares, 3
  aiguillages, 2 ou 3 trains ; 3 cœurs, le « presque » (basculé juste
  devant le train), l'outro des animaux qui sautent. Ralentis d'un tiers le
  soir même.
- ✅ **L'Atelier des Couleurs** (Apprendre) : on verse des gouttes de
  pigments dans un bécher pour retrouver la couleur montrée ; fleur trois
  primaires, éclair et flamme avec le blanc et le noir ; six couleurs par
  partie, les ratées reviennent plus loin (`recall('couleurs')`), ni vies
  ni chrono.
- ✅ **La commande de la Cuisine** (pizza et gâteau, `core/commande.ts`) :
  la cloche appelle un animal, au comptoir en 3D, qui veut trois choses ;
  elles se cochent quand on les pose, puis il mange les parts qu'on lui
  donne. Toujours facultative, jamais de note.
- ✅ **La Ferme à construire** : le mode Visite (la petite fille
  d'Habille-toi s'y promène et dit bonjour aux animaux), les animaux
  dorment la nuit, le poussin suit sa mère poule ; chemins et clôtures
  dessinés en trois appels de dessin au plus.
- ✅ **Le Salon** : les matières préparées d'avance, des fuites réparées au
  démontage.
- ✅ **Le socle** : chaque jeu chargé à son ouverture (`GameMeta`, fiches
  vérifiées par `src/games/index.test.ts`) ; la maison de la barre
  touchable partout (au-dessus du choix du niveau, du chargement et de la
  pause).
- ⬜ À jouer sur la tablette : les Aiguillages (la prise d'un aiguillage au
  doigt, `?fps` à trois trains), l'Atelier des Couleurs (la lisibilité des
  teintes proches), la commande au comptoir, la Visite de la Ferme.

## À mesurer sur la tablette (`?fps`)

Rien n'a encore été relevé sur la Tab A9+ : la Tour de Glace (décor et tour
fondus : au sol 45 appels de dessin au lieu de 99, à 31 blocs 51 au lieu de
132 ; sur le PC ralenti ×4, le rendu côté processeur divisé par 1,7 à 2,4 ;
plus de triangles, sans coût mesuré sur le GPU du PC — à vérifier sur
l'Adreno), le Chœur, le petit train, le Puzzle à 48
pièces, le Feu d'artifice pendant le bouquet, Cache-Cache la nuit
et sur la carte ×4, la Ferme à construire pleine (36 pièces, 20 animaux), la
Cuisine (gâteau plein, la pizza), la Cascade de Dominos (la vague fluide avec
la table pleine, 200 dominos), Mon cartable à paillettes, la Tour Eiffel
des Monuments, les Bijoux (plaque pleine, douze pots), Perles Miroir (144
perles), et les sept du 27/10 encore là — surtout le Jeu des différences (deux fermes ;
ce qu'elles ont d'identique est dessiné une fois en double et l'ombre est
cadrée sur elles : 318 appels de dessin pendant une rotation au lieu de 462,
la même image, mais sur le PC le temps d'une image n'a presque pas bougé —
regarder sur la tablette une rotation au doigt et le changement de manche)
et le Labyrinthe à bille (le sens du gyroscope en
paysage, jamais essayé sur une vraie tablette ; 16° d'inclinaison donnent
la pleine pente). Le seuil de la qualité automatique (30 ms) est à
confirmer. Les jeux qui rament sont à nommer par le père, un par un.

Perles Miroir, mesuré sur le PC (processeur ralenti ×4) : en partie, rien à
gagner sans changer l'image (les perles sont déjà une seule instance ; 39
appels de dessin, 181 000 triangles). Ses à-coups venaient des shaders
recompilés : ils se préparent pendant l'écran d'attente, le fer sert toute
la partie, pots et ficelle neufs reprennent les shaders des anciens.
Première image 1,3 à 2 s → 0,15 s ; premier fer 0,15 à 0,25 s → moins de
0,05 s ; nouvelle manche 0,1 à 0,2 s → 0,04 à 0,12 s. Sur la tablette :
regarder la sortie de l'écran d'attente, le premier fer et le changement de
manche.

Le Feu d'artifice, mesuré sur PC (1920 × 1200, processeur ralenti ×4) : son
bouquet faisait jusqu'à 3 300 `drawImage` par image, deux par étincelle. Les
halos partent maintenant d'un seul appel WebGL (l'ancien dessin sans WebGL),
le ciel est un calque opaque et la rive est rognée. Pendant les formes, sur la
carte graphique : 19,6 → 16,7 ms par image avec les formes du jeu, 29,1 → 16,7 ms
avec six grands dessins (pire image 83 → 18 ms). En 3D logicielle (celle des
bots), les dessins gagnent (171 → 103 ms) mais les formes du jeu perdent
(53 → 87 ms). Reste la mesure sur la tablette.

À essayer pour de vrai : le micro de l'Animal qui répète (volume, écho), la
voix sur la tablette, le premier vrai dessin de Devine mon dessin et de Mon
dessin prend vie (puis régler les consignes sur de vrais dessins).

## La Cascade de Dominos (Créer) — plan validé : « telle que sur les maquettes », « avec le Courrier »

L'idée du lot de Gemini, refaite sans son coup de pouce, puis refaite en
entier sur le refus du père en main (« injouable, pas fun », la caméra qui
suivait la chute donnait la nausée). Décisions en place :
- **La chute est scriptée** (`core/dominoschute.ts`), plus de cannon-es :
  chaque domino tourne sur son arête avant et s'appuie sur le suivant ; un
  trou d'un domino est franchi ; l'angle ne dépend que du temps. La vraie
  physique coûtait 5 ms par pas à ×6 (images à 71 ms) et s'arrêtait au
  moindre écart d'un tracé d'enfant.
- **La caméra est fixe** : un doigt tourne la table, même pendant la vague.
- **Quatre outils** (Tracer, Animal, Motifs, Gomme) et Annuler : la
  clochette n'est plus un outil, c'est un toucher sur un domino.

1. ✅ **Construire** : une table neuve s'ouvre sur la cascade de départ (22
   dominos en S, trois clochettes, la vache au bout), qui n'est pas une
   création tant qu'on n'y touche pas ; tracer au doigt (un domino tous les
   0,45 m, la ligne continuée depuis son bout), un toucher pour un domino
   seul (24 px de tremblement admis), un toucher sur un domino le change en
   clochette d'or et le retouche le rend, la palette (l'arc-en-ciel puis
   sept couleurs), les dix bêtes de la ferme, trois motifs (spirale, cœur,
   vague), la gomme (un domino), Annuler (30 gestes) ; 200 dominos au plus.
2. ✅ **La vague** : Pousser pousse chaque tête de ligne en même temps (un
   fanion vert sur chacune), le « tac » du bois qui monte à mesure, la
   mélodie des clochettes, la bête touchée qui saute et pousse son cri ;
   quand tout est tombé, la fête (confettis, arpège, chaque bête saute) ;
   Relever rembobine comme un film à l'envers, en 1,2 s.
3. ✅ **Une table par fille** (`core/mine.ts`) et la huitième création dont
   la photo part en ligne pour le Courrier ; quittée en pleine chute, elle
   est gardée debout.
4. ⬜ **À voir sur la tablette** : la vague avec la table pleine (`?fps` ;
   sur le PC ralenti ×4 et ×6, plus aucune image perdue pendant la vague), le
   tracé et le toucher d'une enfant de 6 ans, le volume des « tac », la
   première fête (la toute première fois, le GPU compile ses shaders).

## Idées en attente (ni faites ni refusées)

- **Partage** dans le Potager : la division avec les lapins, le reste que le
  chien vole — à décider après les retours des filles.
- Une **tournée de mesure** (`?tournee` : chaque jeu 3D 20 s avec son bot, un
  tableau à photographier) — proposée le 27/10, pas retenue pour l'instant.
- Demander au navigateur un **stockage persistant** pour les créations
  (`navigator.storage.persist()`) — proposé le 27/10, pas retenu.

### Le lot d'un autre agent (Gemini), retiré de l'app — à décider par le père

Son code entier est dans `UPDATE NEON 03.12.md` (racine). Quatre morceaux
sûrs en sont déjà repris (dessins du Courrier vérifiés et servis en flux,
bots muets, relief `bumpyNormal` plus rapide, causes de l'écran « Oups »
dans la console), et son idée des créations collées dans une lettre est
devenue le point 6 du Courrier. Le reste n'entre dans l'app que sur
décision du père :

- **Coin parent**, derrière la question de grand : la grille du Potager de
  chaque fille (par cœur, su, à revoir) — utile. Son compteur des jeux
  ouverts — déconseillé : une collecte que personne n'a demandée.
- **Échecs, une vraie partie à deux** (une des pistes notées plus haut) :
  c'est une sœur contre l'autre, alors qu'ici « à deux » veut dire en équipe.
- **Salon : le salon libre, le miroir, quatre barrettes 3D** — après la
  validation des couettes et de la tresse, et le `?fps` du buste.
- **Le Goûter** (fractions, Apprendre) : à refaire si les fractions sont
  voulues — la main y montrait la réponse, le partage se gagnait seul. Pose
  aussi la question du « seul jeu de calcul ».
- **Passes de fluidité** (Différences, Perles Miroir, Tour de Glace, décor
  instancié) : seulement pour un jeu qui rame vraiment au `?fps`.
- Déconseillés : les modes « à deux » du Puzzle et de Cache-Cache (les jeux à
  deux de plus ont été refusés, et à Cache-Cache les deux sœurs se disputent
  la caméra), le chargement des jeux à la demande (le démarrage n'est pas un
  critère), le limiteur du Courrier, `navigator.storage.persist()`
  (ci-dessus, pas retenu).

---

## Les décisions qui tiennent

- **2/09** : un jeu par itération ; aucune consigne lue à voix haute ;
  Apprendre sans sanction ; pas de base cloud (photos et voix locales).
- **10/09** : la difficulté se choisit dans le jeu ; le choix de joueuse
  masqué (sorti du code le 27/10) ; plus de fenêtre d'export.
- **22/09** : l'album d'autocollants, le total d'étoiles et la difficulté
  adaptative silencieuse sortent (règle 1) — seule la meilleure note reste.
- **23/09** : le Potager en 2D illustré (planche Canva) plutôt qu'en 3D Kenney ;
  la mémoire des calculs est silencieuse, rien ne fane, rien ne se débloque.
- **27/09** : UN seul jeu de calcul, le Potager (+ − × ÷).
- **28/11** : dans le Potager, chaque fille a ses tables et sa mémoire ; le
  niveau ne règle que l'aide ; la découverte en libre, puis les questions.
- **30/09** : les niveaux décalés d'un cran (« le plus facile dégage ») ; un
  petit nom sous chaque bouton ; la main qui montre ; `noTier` là où il n'y a
  pas de niveau.
- **6/10** : la fluidité sur la tablette avant le réalisme.
- **9/10** : hébergé sur Cloudflare, derrière un code d'accès ; la clé de
  Claude est un secret du Worker.
- **11/10** : Apprendre, c'est pour travailler (les Perles Miroir passent dans
  Jouer).
- **27/10** : une seule sauvegarde pour la famille ; la Cuisine ; huit
  nouveaux jeux (Soleil, Différences, Bille, Tracteur, Géoplan, Poterie,
  Château de sable, Aquarium).

## Sortis — ne pas les refaire sans demande

| Quoi | Quand | Pourquoi |
|---|---|---|
| Ballon, Pop-corn, Pêche, Bataille navale, Quiz, Chaussettes, Puzzle photo, `farmArt`, le Labyrinthe en 3D raycasté | 2/09 | la coupe de l'audit : « 50 jeux nuls » |
| La Loupe Magique (géographie de pays inventés) | 2/09 | n'apprend rien : une géographie VRAIE ou rien |
| Les Grands Tableaux × et + | 23-27/09 | remplacés par le Potager |
| La Course, le Stand 3D, Attrape | 24/09 | « la voiture c'est éclatée », « on enlève », le panier |
| Le mode Tableau du Potager | 25/09 | « pourquoi QUELQUES plantes » : une logique que rien ne montrait |
| Poussin Volant, Tape-Trous (et `core/runner.ts`) | 27/09 | « vire-les » |
| Le Bonhomme de neige | 28/09 | « supprime le bonhomme de neige » |
| La Boîte à rythme | 30/09 | « un peu nulle » : des cris coupés au temps sonnent mal |
| La Chenille | 30/09 | « elles aiment pas » |
| La princesse VRM (et compagnon, château, salle de bal) | 6/10 | « ça rame trop, ramène la moche tête ronde » |
| Les Cubes de l'alphabet en 3D | 6/10 | « je préférais la version 2D sans tes cubes moches » |
| Cache-Cache : changements de cachette, indices, « presque » (éclair, flamme) | 6/10 | « c'est ce qui simplifie encore + » |
| Le Chien de berger | 19/10 | « les filles trouvent ça nul » |
| Les bougies animées, le souffle au micro, la chanson de la Pâtisserie | 19/10 | « vire toute l'animation des bougies » |
| Le choix de joueuse, la Pizzeria et la Pâtisserie séparées | 27/10 | coupes proposées et validées |
| Le Parcours du Potager (dix cases choisies, puis trois tours de questions, dont « trouve la case ») | 28/11 | « on comprend pas trop ce qu'on fait » : Découvre en libre, puis la Récolte |
| Le téléphone du Courrier (petits messages, deux téléphones côte à côte) | à la maquette du Courrier | « en vrai vire le telephone, la lettre c'est parfait » |

**Allers-retours** : la Chenille et Poussin Volant en 2D illustrée (25/09),
retirés le soir même (« mille fois moins bien que la version isométrique ») ;
le Ninja repassé en 2D (24/09, à la demande : « les fruits trop grossiers »).

## Refusés — propositions écartées

- **Visuels** : les modèles Kenney vus de près (« 5 triangles par objet »), les
  plantes dessinées à la main en SVG (« hideux », 23/09), un personnage humain
  en formes rondes (« un pantin de bois de 1950 », 27/09 — la petite fille
  d'Habille-toi est revenue le 6/10 par choix du père, « tant pis pour moi »).
- **28/09** : la lumière du Bonhomme, Puissance 4 en 3D, l'horloge « journée à
  la ferme » (« trop brouillon, c'est pour apprendre l'heure »).
- **29/09** : trois jeux de plus à deux, le Mini-golf, le Chamboule-tout, les
  boîtes à œufs (le Poulailler, + et −), la Balance, le Tangram, le cycle de la
  vie.
- **6/10** : Cache-Cache, la marche au ras du sol.
- **2/09** : une base Supabase (contraire à la règle 3).
