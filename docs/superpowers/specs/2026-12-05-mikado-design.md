# Le Mikado — conception

Statut : **validée par le père** (« Look A, déroulé OK », sur la proposition
et les trois maquettes de `.maquette/mikado/`). Plan :
`docs/superpowers/plans/2026-12-05-mikado.md`.

**[décidé]** = validé par le père ; **[proposé]** = mon choix technique,
mesuré, à corriger s'il le faut.

---

## 1. L'intention

Un vrai jeu d'adresse dans l'univers Jouer : un tas de baguettes en 3D sur
la table de la ferme ; il faut lire qui est posée sur qui, puis retirer une
baguette sans faire bouger les autres. La physique est vraie (cannon-es) ;
la règle est celle du Mikado : si une voisine bouge trop, c'est perdu.
Bien lire le tas = ne presque jamais perdre ; se tromper de baguette =
environ une chance sur deux de perdre (mesuré, § 5).

### Hors périmètre
- Le jeu à deux (chacune son tour) : pas demandé ; la règle 1 interdit de
  comparer les sœurs.
- Se servir de la baguette dorée comme outil (le vrai Mikado) : trop fin
  pour 6 ans.
- Faire rouler ou basculer une baguette en appuyant sur sa pointe : le
  seul geste est « soulever et emmener ».

## 2. Le look A [décidé]

Baguettes peintes, une couleur franche chacune (rouge, bleu, vert, jaune),
deux bagues blanches, pointes taillées ; une **baguette dorée** à spirale
bleu nuit (une par tas). La table de la ferme en bois, dans le pré (décor
nature de `decor()`), caméra plongeante à 50°. Au fond de la table, à
droite, **la boîte en bois** où la récolte du tas s'aligne.
Cadrage [proposé, mesuré] : la maquette était servie dans une arène à
marges (l'image descendue de 64 px) ; le jeu la reproduit
(`setViewOffset`), la caméra reculée de 3,15 à 3,7 et le tas posé 10 cm à
gauche, pour que tout le tas (une longueur de baguette autour de son
centre) tienne dans l'image, la boîte sous le score et hors de portée
des baguettes qui tombent. HUD de l'arcade
en grand (`bigScore`) : l'icône baguettes, le compte, les cœurs.

## 3. Une partie [décidé]

1. **Le niveau** : fleur, éclair, flamme.
2. **Le lâcher** : un faisceau debout au milieu de la table s'ouvre et tombe
   en tas, avec le clac du bois (`impact` « bois », à la force du choc). Le
   tas se pose et se met en équilibre (§ 5) ; la main apparaît.
3. **Le geste** : le doigt se pose sur une baguette ; elle se soulève (0,3 s)
   et suit le doigt dans un plan au-dessus du tas, sans tourner. **Sortie du
   tas** (son centre à plus de 0,55 de sa place), elle file dans la boîte —
   même si le doigt reste posé : +1, la dorée +3. Lâchée avant d'être
   sortie, elle retombe (physique) : c'est risqué, et jugé pareil.
4. **Le frisson** (le near-miss) : une voisine qui bouge de 0,06 à moins du
   seuil s'allume en orange (de plus en plus fort), tremble, et le cœur bat
   (son). La baguette sortie avec un frisson : un « ouf » (son et petit
   mot-image de l'arcade) ; sortie sans frisson : la note du combo.
5. **Le raté** : une voisine au-delà du seuil → ralenti (`timeScale` 0,35),
   la fautive en rouge, la caméra s'en approche, un cœur part ; **la manche
   s'arrête** : les baguettes de la table et celles de la boîte se
   regroupent en faisceau au milieu, et le même tas est relancé (même
   nombre de baguettes, le score reste).
6. **Le tas vidé** : fête (confettis), la boîte se vide en faisceau au
   milieu, le tas suivant a 3 baguettes de plus et tombe plus serré.
7. **La fin** : 4 tas vidés (la grande fête), ou plus de cœurs (le tas
   s'effondre au ralenti, la caméra recule, 1,8 s d'outro). L'écran de fin
   montre les points ramassés ; les étoiles suivent les tas vidés.

Le combo (des baguettes d'affilée sans frisson) fait monter la musique
(`setMusicIntensity` de l'arcade) ; le score est un simple compte
(`plainScore`) : pas de multiplicateur.

## 4. Les niveaux [décidé]

| | 1er tas | ensuite | cœurs | seuil du raté |
|---|---|---|---|---|
| fleur | 12 baguettes | +3 par tas | 3 | 0,30 |
| éclair | 16 | +3 | 3 | 0,22 |
| flamme | 20 | +3 | 2 | 0,18 |

Le frisson commence à 0,06 partout. Le déplacement d'une baguette = le plus
grand des déplacements de ses deux bouts depuis le début de la prise (une
baguette mesure 1). Étoiles [proposé] : 4 tas vidés → 3, 2 ou 3 → 2, sinon 1.
Rampe [proposé] : l'inclinaison du faisceau au lâcher (0,10 à 0,30 rad au
premier tas) perd 0,03 rad par tas vidé — un tas plus serré.

## 5. La physique [proposé, mesuré]

Mesuré sur le banc `.maquette/mikado/phys.mjs` (Node) et dans Chrome
(`.maquette/mikado/demo.ts`, `shoot.mjs mesure`). Constats sur cannon-es
dans `PIEGES.md` (à ajouter avec le jeu).

- Baguette : `Box(L/2, R, R)`, L = 1, R = 0,024, masse 0,05, g = 40 ; pas
  fixe 1/60, 10 itérations, restitution 0.
- **Contacts « gélules »** : `world.narrowphase.boxBox` et `.planeBox`
  remplacés (segment contre segment, un point ; deux si presque parallèles) ;
  la rotation autour de l'axe retirée à chaque `postStep` ; l'inertie
  calculée à plat (`Box.calculateInertia`), jamais `updateMassProperties()`
  sur un corps tourné.
- **Le lâcher « ouvre »** : les sens de chute répartis autour du cercle puis
  mélangés (tirés un par un, un tas sur trois basculait d'un bloc en
  éventail ; réparti, un sur trente). Le faisceau en nid d'abeille, chaque baguette
  penchée dans un sens au hasard (un vrai tas emmêlé). Repos : amorti
  0,6 / 0,9 après 1,2 s, sommeil forcé à 3,5 s au plus (le tas ne
  s'endort jamais seul, ses baguettes frémissent sur place ; coupé à 3,5 s,
  chaque tas garde une libre et aucune libre ne dépasse 0,18 — la pire
  0,135 — ; à 3 s, un tas sur 66 sans libre ; 6 s faisaient attendre).
- **La mise en équilibre** : chaque baguette seule (les autres figées en
  cinématique), 24 pas, 4 passes au plus. 0,24 à 0,53 s d'un bloc à ×4 →
  étalée sur les images (4 ms par image au plus), la main attend la fin.
- **Pendant une prise, seules les voisines directes bougent** (contact à
  2R × 1,3 près) ; le reste du tas est figé. Sans ça, un bout du tas
  pouvait s'effondrer tout seul (jusqu'à 1,7) ; avec les voisines des
  voisines, les effondrements reviennent. Après la prise, le tas se remet
  en équilibre autour des voisines.
- Prise : contrainte point à point vers un corps cinématique (force 8),
  `fixedRotation` pendant la prise. Amorti en jeu 0,4 / 0,8.
- Mesures de la maquette (61 baguettes libres tirées) : la voisine la plus
  remuée a bougé de 0,156. Mesures du module (`mikadophys.ts`, 60 tas de
  12, 20 et 30, le faisceau mélangé, les sens répartis, le lâcher coupé à
  3,5 s) : 289 libres tirées, 265 ne font rien bouger, aucune au-delà de
  0,18 (la flamme), la pire à 0,135 : une libre couchée CONTRE une voisine
  l'entraîne un peu — un vrai frôlement, que le frisson annonce.
  93 baguettes coincées (maquette) : 53 font perdre à la flamme, 43 à la
  fleur.
- Fluidité à ×4 : le lâcher 2,7 à 4,2 ms par pas (95 % sous 6,5 ms), la
  prise 0,2 à 0,5 ms. À remesurer dans le jeu sur le tas de 30.

## 6. Ce qui se voit et s'entend [proposé]

- Les sons : `impact` bois au lâcher et quand une baguette retombe ;
  `sfx('pluck')` au soulèvement, `sfx('whoosh')` vers la boîte, `drop` en y
  arrivant, `tick` en battement de cœur pendant un frisson, `error` au raté
  (celui de `hurt()`), `confirm` au tas vidé.
- La main : `drag` d'une baguette libre (la plus dégagée, vue de la caméra)
  vers la boîte, quand le jeu attend un geste ; `null` pendant le lâcher, la
  mise en équilibre, une prise, un raté.
- L'écran de fin (tutoiement, aucun prénom) : « Le tas est vidé ! » /
  « Quatre tas ! », message avec le nombre de baguettes ramassées.

## 7. Les fichiers [proposé]

- `src/core/mikado.ts` — **la logique pure, testée** (Vitest) : les niveaux,
  la taille d'un tas, le barème, le plan du faisceau (nid d'abeille, tirage
  graine), la géométrie des segments (`closestST`), qui touche qui et qui
  est sur qui, le déplacement d'une baguette, le jugement (`propre` /
  `frisson` / `rate`), « sortie du tas ».
- `src/core/mikado3d.ts` — la scène : géométrie et peinture des baguettes,
  la table, la boîte ; les contacts gélules, l'inertie à plat, la mise en
  équilibre étalée (dépend de three et cannon-es chargés à la demande).
- `src/games/mikado.ts` — le jeu : `arcade`, le geste, le jugement, la
  main, l'outro ; l'accroche `window.__mk` sous `__BOT`.
- `src/core/badges.ts` (`BADGE.mikado`), `src/games/index.ts` (GAMES et
  l'univers Jouer), l'affiche `public/assets/affiches/mikado.webp`
  (`STAGE.mikado` de `posters.mjs`), le scénario `mikado-…` de `play.mjs`,
  la ligne `mikado` de `OWN` (`touched.mjs`), une ligne de `CLAUDE.md`
  (le socle), `ROADMAP.md`, `README.md`, `PIEGES.md`.

## 8. Le bot [proposé]

Sous la 3D logicielle des bots (3 à 4 images/s), le jeu garde le temps
réel : `fixedStep` accepte plus de pas par image sous `__BOT`. Le scénario
fait un vrai geste à la souris sur une baguette libre (`__mk.libre()` rend
son point d'écran et la direction de sortie) et vérifie le score, puis
passe `__mk.auto = true` : le jeu tire lui-même les baguettes libres
(geste raccourci) jusqu'à l'écran de fin.
