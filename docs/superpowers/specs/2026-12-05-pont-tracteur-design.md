# Le Pont du tracteur — conception

Statut : **validée par le père** (« Oui, lot 1 », sur le déroulé et les trois
maquettes de `.maquette/pont/`). Un **premier lot jouable** ; le lot 2 est en § 9.

**[décidé]** = dit par le père ; **[proposé]** = mon choix, validé avec ce document.

**Refonte du 7/12** (Antigravity), gardée telle quelle par le père le 9/12 :
une vallée en 3D à la place de la coupe brune (`core/pont3d.ts`) ; une
planche se pose aussi d'un toucher sur un guide lumineux (les places
possibles, pas la réponse) ; Annuler et Effacer ; un bouton Idée qui montre
5 s le plan de référence en triangles, en vert, sans pénalité. Le reste de
ce document tient.

---

## 1. L'intention

Un vrai jeu de construction physique pour l'univers **Jouer** [décidé] : le
petit tracteur de la ferme doit traverser une rivière sur un pont que l'enfant
pose, planche par planche. Un pont mal fait plie, puis casse ; un pont bien
fait tient. Tout se comprend sans un mot [décidé].

### Objectifs
1. Une vraie physique (cannon-es par `loadPhysics()`, contraintes entre les
   planches, `fixedStep`) [décidé] : la forme du pont décide, pas un tirage.
2. Les huit manques communs couverts (`AUDIT.md` §4) [décidé] : rivières de
   plus en plus larges, planches comptées en images, rampe liée à la
   performance, « presque » (le pont plie sans casser), outro, niveaux.
3. Fluide sur la tablette : mesuré sous Chromium ralenti ×4 [décidé].

### Non-objectifs (lot 1)
Rocher au milieu, cordes, charrette chargée, courbure dessinée dans la planche
(§ 9). Aucun matériau à choisir : toutes les planches sont égales [proposé].

### Anti-objectifs
Rien qui s'accumule ni se débloque (CLAUDE.md, règle 1) ; aucun texte à lire ;
pas de chrono ; pas de sanction sans cause visible (un cœur ne se perd que
quand le tracteur tombe à l'eau).

## 2. Les approches considérées

- **Treillis en triangles, chevilles fixes** (retenue [décidé]) : les planches
  vont d'une cheville à sa voisine (même longueur partout). Facile au doigt,
  et les triangles sont ce qui rend un pont solide : le jeu l'enseigne.
- *Planches libres de longueur variable* : plus riche, mais un enfant de 6 ans
  pose mal au doigt, et les ponts tiennent par hasard.
- *Physique sur mesure* (comme le Flipper) : plus sûre, mais plus longue ;
  cannon-es suffit (mesures § 5) et la brief le demande.

Un cœur par pont cassé [décidé], plutôt que des essais illimités : l'enjeu.

## 3. Le déroulé [décidé]

- **Vue de côté**, la rivière en coupe : un diorama (berges coupées, eau, la
  ferme derrière) — maquettes `construire.png`, `traverser.png`, `casser.png`.
- **Six rivières** par partie. À gauche, le tracteur (du foin dans le godet) ;
  à droite, un animal de la ferme appelle de sa vraie voix (`cry`).
- **Construire** : glisser d'une cheville TENUE (un ancrage = boulon doré sur
  la berge, ou le bout d'une planche posée) vers une cheville voisine du
  treillis → une planche (un coup de marteau). Toucher une planche → elle
  revient dans la pile.
- **La pile** en bas à gauche : une icône par planche, les posées en creux.
- **▶ Partir** : le tracteur roule ; les planches qui forcent rougissent et
  grincent ; le pont plie.
- **Ça tient** : l'animal saute de joie, rivière suivante.
- **Le « presque »** : pic de force ≥ 90 % sans casser (le tablier seul de 2, à 85 %, n'en est pas un ; celui de 3, à 97 %, en est un) [décidé : « ≈ 85 % », réglé à 90 % sur les mesures] → « Ouf ! » (les
  planches rouges clignotent en blanc, deux grosses gouttes de sueur jaillissent
  de la tête de l'animal, un soupir de soulagement, puis la joie), compté.
  Jamais un cœur [décidé : « Change le Ouf »] : les cœurs du haut sont les vies,
  une enfant croirait en avoir gagné une.
- **Ça casse** : crac (la cheville saute), plouf au ralenti, un cœur de moins ;
  le tracteur et le pont reviennent tels qu'ils étaient construits, on renforce.
- **Rampe** : traversée du premier coup → la rivière suivante a une planche de
  largeur de plus ; après une chute, la même largeur.
- **Planches données** = le pont de référence de cette largeur + une marge.
- **Fin** : six traversées, ou plus de cœurs. Dernière chute au ralenti, la
  caméra recule. Score = rivières traversées.

### Les niveaux [décidé]
| | largeurs | cœurs | marge |
|---|---|---|---|
| Facile (fleur) | 2 → 4 | 4 | +3 |
| Moyen (éclair) | 2 → 5 | 3 | +2 |
| Difficile (flamme) | 3 → 6 | 3 | +1 |

## 4. Les choix de détail [proposé]

- **▶ est là pendant toute la construction**, même sans planche [décidé :
  « il faut qu'on puisse appuyer sur Démarrer le tracteur à n'importe quel
  moment… tant pis s'il tombe dans l'eau »] : avec un trou, le tracteur roule
  jusqu'au bord et tombe (plouf, un cœur), comme un pont qui cède. Il ne
  pulse, et la main ne le montre, que quand la route va d'une berge à l'autre
  (le tablier complet) : rien ne pousse à partir trop tôt.
- **Retirer une planche** retire aussi celles qui ne tiennent plus à rien
  (plus reliées à un ancrage) : elles reviennent ensemble dans la pile.
  Ainsi chaque planche posée tient toujours à la berge.
- **Le geste** : le doigt posé près d'une cheville tenue (rayon d'écran
  généreux), une planche fantôme suit le doigt ; elle s'aimante à la voisine
  la plus proche dans la direction du doigt ; lâcher la pose. Plus de planches
  dans la pile → le fantôme est gris et rien n'est posé (son d'erreur doux).
  Le doigt suivi par son `pointerId`, le glissé écouté sur `window`
  (PIEGES.md, toucher).
- **Étoiles** : 3 = six traversées ; 2 = quatre ou cinq ; 1 = sinon.
- **Combo** : une traversée du premier coup compte comme une réussite d'arcade
  (`hit`), une chute la ramène à zéro (`hurt`) : la musique suit.
- **Animal** de chaque rivière tiré parmi ceux qui ont une voix (`CRY`), sans
  le même deux fois de suite.
- **Musique** : `meadow`, celle du Tracteur.
- **Préfixe CSS** `.pnt-` (`.po-` et `.pt-` sont pris) ; **accroche du bot**
  `window.__pnt` (`__po` est aux Phrases, `__pt` aux Suites et à la Poterie).

## 5. Le modèle physique (mesuré sous Node)

- Monde à plat : `linearFactor (1,1,0)`, `angularFactor (0,0,1)`, gravité
  −9,81, pas 1/120 s, 30 itérations, `SAPBroadphase`.
- **Planche** = une boîte 1 × 0,12 (L × H), 0,5 kg. **Cheville** = une
  `PointToPointConstraint` (sans l'équation Z) + un ressort de flexion (une
  `RotationalEquation` molle, raideur 150). Ancrage = la planche tenue au sol
  au point de la cheville ; cheville libre = les planches tenues deux à deux.
- **Rupture progressive** : couple > 14 → la jointure craque (devient
  charnière) ; force > 120 → la cheville saute (les planches tombent).
  Les forces se lisent dans `equation.multiplier` après `world.step`.
- **Treillis** : rangée 0 (le tablier, n + 1 chevilles), rangées +1 et −1
  (n chevilles, décalées d'une demi-planche), rangée −2 (n − 1). Ancrages :
  les deux bouts du tablier et les deux chevilles basses contre les parois.
- **Collisions** : les roues touchent le sol et la route ; les planches ne se
  touchent pas entre elles (pas de contact boîte contre boîte, cf. Mikado).
- **Tracteur** : le modèle de `farm3d` × 0,55 ; un châssis (3 kg) et deux
  roues sphériques motrices (0,31 et 0,17), couple borné.
- **Coût** : 0,05 à 0,17 ms par pas pour 2 à 27 planches.
- **Affichage** : la flexion réelle est petite ; à l'écran elle est
  **exagérée ×3** (rendu seulement), avec la couleur (bois → orange → rouge)
  et le grincement.

Mesures (pic de force, p = planches) :

| largeur | tablier seul | 2 jambes de force | V dessous | treillis dessous | treillis dessus |
|---|---|---|---|---|---|
| 2 | 2 p, 85 % | 4 p, 46 % | 6 p | 7 p | 7 p |
| 3 | 3 p, 97 % (presque) | 5 p, 53 % | 9 p | 11 p | 11 p |
| 4 | casse | 6 p, 79 % | 12 p, 69 % | 15 p, 64 % | 15 p, 68 % |
| 5 | casse | 7 p, craque mais tient | 15 p, 83 % | 19 p, 75 % | 19 p, 94 % |
| 6 | casse | casse | 18 p, 100 % | 23 p, 85 % | casse |

Les mêmes verdicts à 60 pas/s et 20 itérations.

**Ponts de référence** (le budget) : pour chaque largeur, le pont symétrique
le plus économe qui tient sous 90 % (recherche exhaustive dans le treillis
dessous) : **2, 5, 6, 11 et 16 planches** pour les largeurs 2 à 6 —
**vérifiés par les tests** (Vitest, la vraie physique), comme la casse d'un
tablier seul à partir de 4. Planches données : facile 5 / 8 / 9 ; moyen
4 / 7 / 8 / 13 ; difficile 6 / 7 / 12 / 17.

## 6. Les fichiers

- `src/core/pont.ts` — le treillis, les voisines, les planches tenues, les
  rivières et la rampe, les budgets, les ponts de référence, la simulation
  (cannon-es injecté) — testé (`pont.test.ts`).
- `src/games/pont.ts` — la scène (le diorama des maquettes), le geste, la
  traversée, la casse, les manches, l'outro, la main, l'accroche du bot.
- Ajouts courts : `badges.ts` (`BADGE.pont`), `games/index.ts` (GAMES et
  Jouer), `global.css` (`.pnt-`), `scripts/play.mjs` (le scénario),
  `scripts/touched.mjs` (`OWN`), `scripts/posters.mjs` (`STAGE`), l'affiche
  `public/assets/affiches/pont.webp`, `CLAUDE.md` (le module), `ROADMAP.md`,
  `README.md`.
- Sans y toucher : `farm3d.ts` (le tracteur, les décors), `tracteur.ts`.

## 7. La main

Construire sans planche posée : glisser d'un boulon doré vers la cheville
suivante du tablier. ▶ visible : toucher ▶. Pendant la traversée : rien.

## 8. Le bot

`window.__pnt` (sous `__BOT`) : la phase, la largeur, le budget, et
`build(spans)` pour poser un pont d'un coup ; le scénario pose le pont de
référence de chaque rivière, appuie sur ▶, jusqu'à l'écran de fin ; une
rivière avec un tablier seul trop large pour vérifier la casse et le cœur.

## 9. Le lot 2 (plus tard, sur demande du père)

Un rocher au milieu pour les rivières de 6 à 8 planches, les cordes, la
charrette chargée (plus lourde), la courbure dessinée dans la planche.
