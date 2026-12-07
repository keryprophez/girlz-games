/* @version 2026-12-07 15:55 */
import type { GameDef, GameMeta } from '../core/types'

/* Chargement à la demande (7/12) : l'accueil et les sélecteurs de GameHost ne
   lisent que les métadonnées légères ci-dessous ; le code de chaque jeu
   (`mount`, `hand` et ses modules dédiés) n'est importé que lorsqu'on l'ouvre
   (préchargé dès l'animation de zoom de l'accueil). `src/games/index.test.ts`
   vérifie que chaque fiche reste strictement identique au `GameDef` chargé. */

const BASE = import.meta.env.BASE_URL
const photo = (name: string) => `${BASE}assets/photos/${name}.jpg`
const affiche = (name: string) => `${BASE}assets/affiches/${name}.webp`

function lazy(meta: Omit<GameDef, 'hand' | 'mount'>, loader: () => Promise<GameDef>): GameMeta {
  let pending: Promise<GameDef> | null = null
  return {
    ...meta,
    load: () => (pending ??= loader().catch(err => { pending = null; throw err }))
  }
}

const memory = lazy(
  {
    id: 'memory', name: 'Memory', icon: '🃏', sq: 'sq-peach', cat: 'memoire',
    subtitle: 'Mémorise pendant l\'aperçu, puis retrouve les paires',
    variants: [
      { id: 'espace', name: 'Espace', img: photo('nebula') },
      { id: 'mer', name: 'Mer', img: photo('dolphin') },
      { id: 'betes', name: 'Petites bêtes', img: photo('ladybug') },
      { id: 'monde', name: 'Animaux', img: photo('panda') },
      { id: 'oiseaux', name: 'Oiseaux', img: photo('flamingo') },
      { id: 'nature', name: 'Nature', img: photo('aurora') },
      { id: 'gourmand', name: 'Gourmandises', img: photo('macaron') },
      { id: 'melange', name: 'Tout mélangé', img: affiche('memory-melange') }
    ]
  },
  () => import('./memory').then(m => m.memory)
)
const intrus = lazy(
  { id: 'intrus', name: "L'Intrus", icon: '🔍', sq: 'sq-sun', cat: 'reflexion', subtitle: 'Trouve celui qui ne va pas avec les autres' },
  () => import('./intrus').then(m => m.intrus)
)
const simonGame = lazy(
  { id: 'simon', name: 'Le Chœur', icon: '🎵', sq: 'sq-sky', cat: 'memoire', subtitle: 'Répète la chanson des animaux de la ferme' },
  () => import('./simon').then(m => m.simonGame)
)
const ninja = lazy(
  { id: 'ninja', name: 'Ninja Verger', icon: '🥷', sq: 'sq-mint', cat: 'action', music: 'fair', duo: true, subtitle: 'Tranche les fruits d\'un trait de doigt… pas le cactus !' },
  () => import('./ninja').then(m => m.ninja)
)
const letters = lazy(
  { id: 'letters', name: 'Chasse aux lettres', icon: '🔤', sq: 'sq-mint', cat: 'reflexion', subtitle: 'Retrouve les lettres du mot, dans l\'ordre !' },
  () => import('./letters').then(m => m.letters)
)
const coloring = lazy(
  { id: 'coloring', name: 'L\'Atelier', icon: '🎨', sq: 'sq-sun', cat: 'creatif', noTier: true, music: 'meadow', subtitle: 'Dessine au doigt, remplis, tamponne' },
  () => import('./coloring').then(m => m.coloring)
)
const dressup = lazy(
  { id: 'dressup', name: 'Habille-toi', icon: '👗', sq: 'sq-lilac', cat: 'creatif', music: 'meadow', noTier: true, subtitle: 'Compose ton look : robe, coiffure, chapeau…' },
  () => import('./dressup').then(m => m.dressup)
)
const piano = lazy(
  { id: 'piano', name: 'Petit Piano', icon: '🎹', sq: 'sq-sky', cat: 'creatif', noTier: true, subtitle: 'Joue librement, ou suis les lumières pour jouer une vraie chanson' },
  () => import('./piano').then(m => m.piano)
)
const patterns = lazy(
  { id: 'patterns', name: 'Suites Logiques', icon: '🔷', sq: 'sq-lilac', cat: 'reflexion', subtitle: 'Regarde le petit train : quel animal monte dans le dernier wagon ?' },
  () => import('./patterns').then(m => m.patterns)
)
const clock = lazy(
  { id: 'clock', name: 'Quelle heure ?', icon: '🕐', sq: 'sq-sun', cat: 'reflexion', subtitle: 'Découvre, apprends les aiguilles, puis règle l\'horloge toi-même' },
  () => import('./clock').then(m => m.clock)
)
const potager = lazy(
  { id: 'potager', name: 'Le Potager', icon: '🥕', sq: 'sq-mint', cat: 'reflexion', music: 'meadow', ops: true, tables: true, subtitle: 'Les tables qui poussent : + − × ÷' },
  () => import('./potager').then(m => m.potager)
)
const mirror = lazy(
  { id: 'mirror', name: 'Perles Miroir', icon: '🪞', sq: 'sq-lilac', cat: 'reflexion', subtitle: 'Pose les perles pour compléter le reflet, puis le fer les fait fondre !' },
  () => import('./mirror').then(m => m.mirror)
)
const market = lazy(
  { id: 'market', name: 'Le Marché', icon: '💶', sq: 'sq-peach', cat: 'reflexion', subtitle: 'Découvre les pièces, paye et rends la monnaie !' },
  () => import('./market').then(m => m.market)
)
const maze = lazy(
  { id: 'maze', name: 'Labyrinthe', icon: '🌀', sq: 'sq-peach', cat: 'reflexion', subtitle: 'Classique, dans le noir… ou sur la glace !' },
  () => import('./maze').then(m => m.maze)
)
const taquin = lazy(
  { id: 'taquin2', name: 'Puzzle', icon: '🧩', sq: 'sq-sky', cat: 'reflexion', subtitle: 'Attrape les pièces et reconstruis l\'image' },
  () => import('./taquin').then(m => m.taquin)
)
const connect4 = lazy(
  { id: 'connect4', name: 'Puissance 4', icon: '🔴', sq: 'sq-sun', cat: 'reflexion', subtitle: 'À deux, chacune son tour, ou seule contre la poule : aligne 4 têtes !' },
  () => import('./connect4').then(m => m.connect4)
)
const space = lazy(
  { id: 'space', name: 'Voyage dans l\'Espace', icon: '🚀', sq: 'sq-lilac', cat: 'reflexion', music: 'space', subtitle: 'Pilote ta fusée jusqu\'aux vraies planètes du système solaire !' },
  () => import('./space').then(m => m.space)
)
const geoGame = lazy(
  { id: 'geo', name: 'Le Tour du Monde', icon: '🌍', sq: 'sq-sky', cat: 'reflexion', music: 'space', subtitle: 'Le vrai globe, les vrais pays, et la France avec ses régions et ses villes' },
  () => import('./geo').then(m => m.geoGame)
)
const fireworks = lazy(
  { id: 'fireworks', name: "Feu d'Artifice", icon: '🎆', sq: 'sq-lilac', cat: 'creatif', music: 'night', subtitle: 'Dessine dans le ciel : ta fusée éclate en forme !' },
  () => import('./fireworks').then(m => m.fireworks)
)
const icetower = lazy(
  { id: 'icetower', name: 'La Tour de Glace', icon: '🏔', sq: 'sq-sky', cat: 'action', music: 'winter', subtitle: 'Un tap pour lâcher le bloc. Monte le plus haut possible !' },
  () => import('./icetower').then(m => m.icetower)
)
const sentences = lazy(
  { id: 'sentences', name: 'La Poste aux Phrases', icon: '📮', sq: 'sq-mint', cat: 'reflexion', subtitle: 'Tamponne chaque phrase avec le bon signe !' },
  () => import('./sentences').then(m => m.sentences)
)
const bijoux = lazy(
  { id: 'bijoux', name: 'Les Bijoux', icon: '📿', sq: 'sq-pink', cat: 'creatif', music: 'palace', noTier: true, subtitle: 'Enfile des perles, ferme le collier, fais des perles à repasser' },
  () => import('./bijoux').then(m => m.bijoux)
)
const hideseek = lazy(
  { id: 'hideseek', name: 'Cache-Cache', icon: '🙈', sq: 'sq-mint', cat: 'reflexion', music: 'meadow', subtitle: 'Fais tourner la ferme et trouve les animaux cachés' },
  () => import('./hideseek').then(m => m.hideseek)
)
const parrot = lazy(
  { id: 'parrot', name: "L'Animal qui répète", icon: '🦜', sq: 'sq-peach', cat: 'creatif', noTier: true, subtitle: 'Parle-lui : il répète avec sa voix rigolote' },
  () => import('./parrot').then(m => m.parrot)
)
const farmbuild = lazy(
  { id: 'farmbuild', name: 'La Ferme à construire', icon: '🏡', sq: 'sq-mint', cat: 'creatif', noTier: true, subtitle: 'Construis ta ferme et fais-y vivre les animaux' },
  () => import('./farmbuild').then(m => m.farmbuild)
)
const drawguess = lazy(
  { id: 'drawguess', name: 'Devine mon dessin', icon: '🖍️', sq: 'sq-sun', cat: 'reflexion', music: 'meadow', subtitle: 'Dessine, et le chat de la ferme devine ce que c\'est' },
  () => import('./drawguess').then(m => m.drawguess)
)
const cartable = lazy(
  { id: 'cartable', name: 'Mon cartable', icon: '🎒', sq: 'sq-sky', cat: 'creatif', noTier: true, subtitle: 'Fais-toi le plus beau cartable de l’école' },
  () => import('./cartable').then(m => m.cartable)
)
const monuments = lazy(
  { id: 'monuments', name: 'Les Monuments', icon: '🗼', sq: 'sq-sky', cat: 'creatif', noTier: true, subtitle: 'Construis les monuments du monde, et fais-les briller' },
  () => import('./monuments').then(m => m.monuments)
)
const cuisine = lazy(
  {
    id: 'cuisine', name: 'La Cuisine', icon: '🍳', sq: 'sq-peach', cat: 'creatif', music: 'kitchen', noTier: true,
    subtitle: 'Une pizza ou un gâteau : prépare-le, décore-le… et mange-le !',
    variants: [
      { id: 'pizza', name: 'Pizza', img: affiche('cuisine-pizza') },
      { id: 'gateau', name: 'Gâteau', img: affiche('cuisine-gateau') }
    ]
  },
  () => import('./cuisine').then(m => m.cuisine)
)
const poterie = lazy(
  { id: 'poterie', name: 'La Poterie', icon: '🏺', sq: 'sq-peach', cat: 'creatif', noTier: true, subtitle: 'Tourne, peins et cuis ton pot' },
  () => import('./poterie').then(m => m.poterie)
)
const chateau = lazy(
  { id: 'chateau', name: 'Le Château de sable', icon: '🏰', sq: 'sq-sun', cat: 'creatif', noTier: true, subtitle: 'Moules, pelle et douves : à toi la plage' },
  () => import('./chateau').then(m => m.chateau)
)
const aquarium = lazy(
  { id: 'aquarium', name: 'L’Aquarium', icon: '🐠', sq: 'sq-sky', cat: 'creatif', noTier: true, subtitle: 'Dessine un poisson : il nage dans ton aquarium' },
  () => import('./aquarium').then(m => m.aquarium)
)
const coiffure = lazy(
  { id: 'coiffure', name: 'Le Salon de coiffure', icon: '💇', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow', subtitle: 'Coiffe-la : queue de cheval, couettes ou tresse' },
  () => import('./coiffure').then(m => m.coiffure)
)
const dominos = lazy(
  { id: 'dominos', name: 'La Cascade de Dominos', icon: '🁢', sq: 'sq-mint', cat: 'creatif', noTier: true, subtitle: 'Trace, pousse, regarde tout tomber' },
  () => import('./dominos').then(m => m.dominos)
)
const tracteur = lazy(
  { id: 'tracteur', name: 'Le Tracteur', icon: '🚜', sq: 'sq-mint', cat: 'reflexion', music: 'meadow', subtitle: 'Programme le tracteur pour aller chercher les animaux' },
  () => import('./tracteur').then(m => m.tracteur)
)
const geoplan = lazy(
  { id: 'geoplan', name: 'Le Géoplan', icon: '📐', sq: 'sq-lilac', cat: 'reflexion', subtitle: 'Tends les élastiques pour refaire la figure' },
  () => import('./geoplan').then(m => m.geoplan)
)
const tri = lazy(
  { id: 'tri', name: 'Le Tri des déchets', icon: '♻️', sq: 'sq-mint', cat: 'reflexion', subtitle: 'Chaque objet dans la bonne poubelle' },
  () => import('./tri').then(m => m.tri)
)
const bille = lazy(
  { id: 'bille', name: 'Le Labyrinthe à bille', icon: '🎱', sq: 'sq-peach', cat: 'action', subtitle: 'Penche la tablette pour mener la bille au trou doré' },
  () => import('./bille').then(m => m.bille)
)
const differences = lazy(
  { id: 'differences', name: 'Le Jeu des différences', icon: '🔍', sq: 'sq-mint', cat: 'reflexion', music: 'meadow', subtitle: 'Trouve ce qui change d\'une ferme à l\'autre' },
  () => import('./differences').then(m => m.differences)
)
const echecs = lazy(
  { id: 'echecs', name: 'Les Échecs', icon: '♟️', sq: 'sq-peach', cat: 'reflexion', subtitle: 'Apprends où vont les pièces et comment elles bougent' },
  () => import('./echecs').then(m => m.echecs)
)
const courrier = lazy(
  { id: 'courrier', name: 'Le Courrier', icon: '✉️', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow', subtitle: 'Écris une lettre à ta sœur et poste-la dans sa boîte' },
  () => import('./courrier').then(m => m.courrier)
)
const pont = lazy(
  { id: 'pont', name: 'Le Pont du tracteur', icon: '🌉', sq: 'sq-sky', cat: 'action', music: 'meadow', subtitle: 'Pose les planches : le tracteur doit traverser la rivière' },
  () => import('./pont').then(m => m.pont)
)
const mikado = lazy(
  { id: 'mikado', name: 'Le Mikado', icon: '🥢', sq: 'sq-peach', cat: 'action', music: 'meadow', subtitle: 'Retire une baguette sans faire bouger les autres !' },
  () => import('./mikado').then(m => m.mikado)
)
const aiguillages = lazy(
  { id: 'aiguillages', name: 'Les Aiguillages', icon: '🚂', sq: 'sq-sky', cat: 'action', music: 'fair', subtitle: 'Tourne les aiguillages pour guider chaque train vers sa gare' },
  () => import('./aiguillages').then(m => m.aiguillages)
)
const couleurs = lazy(
  { id: 'couleurs', name: "L'Atelier des Couleurs", icon: '🧪', sq: 'sq-lilac', cat: 'reflexion', music: 'meadow', subtitle: 'Mélange les peintures pour trouver la couleur du caméléon' },
  () => import('./couleurs').then(m => m.couleurs)
)

export const GAMES: GameMeta[] = [
  icetower, ninja, hideseek, drawguess, maze, taquin, memory, simonGame,
  connect4,
  clock, potager, market, intrus, geoGame, space, patterns, mirror, letters, sentences,
  dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
  poterie, chateau, aquarium, coiffure, dominos, tracteur, geoplan, echecs, courrier,
  bille, differences, pont, tri, mikado, aiguillages, couleurs
]

/* L'accueil est découpé en trois univers. Chaque jeu vit dans
   UN SEUL univers — l'affectation est ici, pas dans les fichiers de jeux :
   - Jouer     = on s'amuse, on peut perdre (action, puzzles, plateau)
   - Apprendre = pédagogique, jamais de sanction
   - Créer     = pas de score du tout
   Les Perles Miroir sont passées d'Apprendre à Jouer le 11/10 (le père :
   « ce n'est pas vraiment du travail » — Apprendre, c'est pour travailler).
   La coupe du 2 septembre (voir AUDIT.md) a retiré balloon, popcorn, fish,
   battleship, quiz, socks et puzzle du catalogue. Leurs bonnes idées sont
   à greffer : mode « Compte » de
   quiz → le Potager (+ − × ÷ depuis le 27/09), paires visibles contre la montre de socks → memory,
   pièces libres de puzzle → taquin. La Loupe Magique (geo) est sortie le
   2/09 : des pays inventés n'apprennent rien, on refera une géographie
   VRAIE ou rien. Le Chien de berger (11/10) est sorti le 19/10 (« les
   filles trouvent ça nul »). La Pizzeria et la Pâtisserie ne font plus qu'une
   tuile depuis le 27/10 : la Cuisine (la pizza ou le gâteau).

   ARCHIVÉS (« archive, ne supprime pas », 25/11 : les filles n'aiment pas) :
   le Flipper (`pinball`) et 1, 2, 3… Soleil ! (`soleil`). Tout est gardé
   (jeu, physique, tests, vignette, affiche, bot) et toujours compilé ; seuls
   l'import et leurs deux lignes ici (GAMES et WORLDS) manquent. Pour en
   ressortir un : les remettre, et l'ôter d'`ARCHIVED` dans scripts/play.mjs. */
export const WORLDS: { id: string; label: string; icon: string; games: GameMeta[] }[] = [
  {
    id: 'jouer', label: 'Jouer', icon: '⚡',
    games: [
      icetower, ninja, hideseek, drawguess,
      maze, taquin, memory, simonGame, connect4, mirror,
      differences, bille, pont, mikado, aiguillages
    ]
  },
  {
    id: 'apprendre', label: 'Apprendre', icon: '📚',
    games: [clock, potager, market, intrus, geoGame, space, patterns, letters, sentences, tracteur, geoplan, tri, echecs, couleurs]
  },
  {
    id: 'creer', label: 'Créer', icon: '🎨',
    games: [
      dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
      poterie, chateau, aquarium, coiffure, dominos
    ]
  }
]

export function gameById(id: string): GameMeta | undefined {
  return GAMES.find(g => g.id === id)
}

/** Les jeux hors univers : le Courrier s'ouvre par la boîte aux lettres de l'accueil (7/12). */
export const HORS_UNIVERS = ['courrier']

// Garde-fou (dev) : chaque jeu vit dans exactement un univers, sauf ceux hors univers (dans aucun)
if (import.meta.env.DEV) {
  const seen = new Map<string, number>()
  for (const w of WORLDS) for (const g of w.games) seen.set(g.id, (seen.get(g.id) || 0) + 1)
  for (const g of GAMES) {
    const n = seen.get(g.id) || 0
    if (n !== (HORS_UNIVERS.includes(g.id) ? 0 : 1)) console.warn(`⚠️ ${g.id} apparaît ${n} fois dans WORLDS`)
  }
}
