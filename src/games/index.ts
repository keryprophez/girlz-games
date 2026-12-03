/* @version 2026-12-03 17:00 */
import type { GameDef, GameEntry } from '../core/types'

/* Catalogue des jeux (chargés à la demande : seul le jeu ouvert charge son
   module et son moteur 3D, le bundle d'accueil reste léger sur tablette).
   Un test (`catalog.test.ts`) vérifie que chaque fiche ici correspond trait
   pour trait au `GameDef` exporté par son module. */

const BASE = import.meta.env.BASE_URL
const photo = (id: string) => `${BASE}assets/photos/${id}.jpg`
const affiche = (name: string) => `${BASE}assets/affiches/${name}.webp`

const memory: GameEntry = {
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
  ],
  load: () => import('./memory').then(m => m.memory)
}
const intrus: GameEntry = {
  id: 'intrus', name: "L'Intrus", icon: '🔍', sq: 'sq-sun', cat: 'reflexion',
  subtitle: 'Trouve celui qui ne va pas avec les autres',
  load: () => import('./intrus').then(m => m.intrus)
}
const simonGame: GameEntry = {
  id: 'simon', name: 'Le Chœur', icon: '🎵', sq: 'sq-sky', cat: 'memoire',
  subtitle: 'Répète la chanson des animaux de la ferme',
  load: () => import('./simon').then(m => m.simonGame)
}
const ninja: GameEntry = {
  id: 'ninja', name: 'Ninja Verger', icon: '🥷', sq: 'sq-mint', cat: 'action', music: 'fair', duo: true,
  subtitle: 'Tranche les fruits d\'un trait de doigt… pas le cactus !',
  load: () => import('./ninja').then(m => m.ninja)
}
const letters: GameEntry = {
  id: 'letters', name: 'Chasse aux lettres', icon: '🔤', sq: 'sq-mint', cat: 'reflexion',
  subtitle: 'Retrouve les lettres du mot, dans l\'ordre !',
  load: () => import('./letters').then(m => m.letters)
}
const coloring: GameEntry = {
  id: 'coloring', name: 'L\'Atelier', icon: '🎨', sq: 'sq-sun', cat: 'creatif', noTier: true, music: 'meadow',
  subtitle: 'Dessine au doigt, remplis, tamponne',
  load: () => import('./coloring').then(m => m.coloring)
}
const dressup: GameEntry = {
  id: 'dressup', name: 'Habille-toi', icon: '👗', sq: 'sq-lilac', cat: 'creatif', music: 'meadow', noTier: true,
  subtitle: 'Compose ton look : robe, coiffure, chapeau…',
  load: () => import('./dressup').then(m => m.dressup)
}
const piano: GameEntry = {
  id: 'piano', name: 'Petit Piano', icon: '🎹', sq: 'sq-sky', cat: 'creatif', noTier: true,
  subtitle: 'Joue librement, ou suis les lumières pour jouer une vraie chanson',
  load: () => import('./piano').then(m => m.piano)
}
const patterns: GameEntry = {
  id: 'patterns', name: 'Suites Logiques', icon: '🔷', sq: 'sq-lilac', cat: 'reflexion',
  subtitle: 'Regarde le petit train : quel animal monte dans le dernier wagon ?',
  load: () => import('./patterns').then(m => m.patterns)
}
const clock: GameEntry = {
  id: 'clock', name: 'Quelle heure ?', icon: '🕐', sq: 'sq-sun', cat: 'reflexion',
  subtitle: 'Découvre, apprends les aiguilles, puis règle l\'horloge toi-même',
  load: () => import('./clock').then(m => m.clock)
}
const potager: GameEntry = {
  id: 'potager', name: 'Le Potager', icon: '🥕', sq: 'sq-mint', cat: 'reflexion',
  music: 'meadow', ops: true, who: true, tables: true,
  subtitle: 'Les tables qui poussent : + − × ÷',
  load: () => import('./potager').then(m => m.potager)
}
const mirror: GameEntry = {
  id: 'mirror', name: 'Perles Miroir', icon: '🪞', sq: 'sq-lilac', cat: 'reflexion',
  subtitle: 'Pose les perles pour compléter le reflet, puis le fer les fait fondre !',
  load: () => import('./mirror').then(m => m.mirror)
}
const market: GameEntry = {
  id: 'market', name: 'Le Marché', icon: '💶', sq: 'sq-peach', cat: 'reflexion',
  subtitle: 'Découvre les pièces, paye et rends la monnaie !',
  load: () => import('./market').then(m => m.market)
}
const maze: GameEntry = {
  id: 'maze', name: 'Labyrinthe', icon: '🌀', sq: 'sq-peach', cat: 'reflexion',
  subtitle: 'Classique, dans le noir… ou sur la glace !',
  load: () => import('./maze').then(m => m.maze)
}
const taquin: GameEntry = {
  id: 'taquin2', name: 'Puzzle', icon: '🧩', sq: 'sq-sky', cat: 'reflexion', duo: true,
  subtitle: 'Attrape les pièces et reconstruis l\'image',
  load: () => import('./taquin').then(m => m.taquin)
}
const connect4: GameEntry = {
  id: 'connect4', name: 'Puissance 4', icon: '🔴', sq: 'sq-sun', cat: 'reflexion',
  subtitle: 'À deux, chacune son tour, ou seule contre la poule : aligne 4 têtes !',
  load: () => import('./connect4').then(m => m.connect4)
}
const space: GameEntry = {
  id: 'space', name: 'Voyage dans l\'Espace', icon: '🚀', sq: 'sq-lilac', cat: 'reflexion', music: 'space',
  subtitle: 'Pilote ta fusée jusqu\'aux vraies planètes du système solaire !',
  load: () => import('./space').then(m => m.space)
}
const geoGame: GameEntry = {
  id: 'geo', name: 'Le Tour du Monde', icon: '🌍', sq: 'sq-sky', cat: 'reflexion', music: 'space',
  subtitle: 'Le vrai globe, les vrais pays, et la France avec ses régions et ses villes',
  load: () => import('./geo').then(m => m.geoGame)
}
const fireworks: GameEntry = {
  id: 'fireworks', name: "Feu d'Artifice", icon: '🎆', sq: 'sq-lilac', cat: 'creatif', music: 'night',
  subtitle: 'Dessine dans le ciel : ta fusée éclate en forme !',
  load: () => import('./fireworks').then(m => m.fireworks)
}
const icetower: GameEntry = {
  id: 'icetower', name: 'La Tour de Glace', icon: '🏔', sq: 'sq-sky', cat: 'action', music: 'winter',
  subtitle: 'Un tap pour lâcher le bloc. Monte le plus haut possible !',
  load: () => import('./icetower').then(m => m.icetower)
}
const sentences: GameEntry = {
  id: 'sentences', name: 'La Poste aux Phrases', icon: '📮', sq: 'sq-mint', cat: 'reflexion',
  subtitle: 'Tamponne chaque phrase avec le bon signe !',
  load: () => import('./sentences').then(m => m.sentences)
}
const bijoux: GameEntry = {
  id: 'bijoux', name: 'Les Bijoux', icon: '📿', sq: 'sq-pink', cat: 'creatif', music: 'palace', noTier: true,
  subtitle: 'Enfile des perles, ferme le collier, fais des perles à repasser',
  load: () => import('./bijoux').then(m => m.bijoux)
}
const hideseek: GameEntry = {
  id: 'hideseek', name: 'Cache-Cache', icon: '🙈', sq: 'sq-mint', cat: 'reflexion', music: 'meadow', duo: true,
  subtitle: 'Fais tourner la ferme et trouve les animaux cachés',
  load: () => import('./hideseek').then(m => m.hideseek)
}
const parrot: GameEntry = {
  id: 'parrot', name: "L'Animal qui répète", icon: '🦜', sq: 'sq-peach', cat: 'creatif', noTier: true,
  subtitle: 'Parle-lui : il répète avec sa voix rigolote',
  load: () => import('./parrot').then(m => m.parrot)
}
const farmbuild: GameEntry = {
  id: 'farmbuild', name: 'La Ferme à construire', icon: '🏡', sq: 'sq-mint', cat: 'creatif', noTier: true,
  subtitle: 'Construis ta ferme et fais-y vivre les animaux',
  load: () => import('./farmbuild').then(m => m.farmbuild)
}
const drawguess: GameEntry = {
  id: 'drawguess', name: 'Devine mon dessin', icon: '🖍️', sq: 'sq-sun', cat: 'reflexion', music: 'meadow',
  subtitle: 'Dessine, et le chat de la ferme devine ce que c\'est',
  load: () => import('./drawguess').then(m => m.drawguess)
}
const cartable: GameEntry = {
  id: 'cartable', name: 'Mon cartable', icon: '🎒', sq: 'sq-sky', cat: 'creatif', noTier: true,
  subtitle: 'Fais-toi le plus beau cartable de l’école',
  load: () => import('./cartable').then(m => m.cartable)
}
const monuments: GameEntry = {
  id: 'monuments', name: 'Les Monuments', icon: '🗼', sq: 'sq-sky', cat: 'creatif', noTier: true,
  subtitle: 'Construis les monuments du monde, et fais-les briller',
  load: () => import('./monuments').then(m => m.monuments)
}
const cuisine: GameEntry = {
  id: 'cuisine', name: 'La Cuisine', icon: '🍳', sq: 'sq-peach', cat: 'creatif', music: 'kitchen', noTier: true,
  subtitle: 'Une pizza ou un gâteau : prépare-le, décore-le… et mange-le !',
  variants: [
    { id: 'pizza', name: 'Pizza', img: affiche('cuisine-pizza') },
    { id: 'gateau', name: 'Gâteau', img: affiche('cuisine-gateau') }
  ],
  load: () => import('./cuisine').then(m => m.cuisine)
}
const poterie: GameEntry = {
  id: 'poterie', name: 'La Poterie', icon: '🏺', sq: 'sq-peach', cat: 'creatif', noTier: true,
  subtitle: 'Tourne, peins et cuis ton pot',
  load: () => import('./poterie').then(m => m.poterie)
}
const chateau: GameEntry = {
  id: 'chateau', name: 'Le Château de sable', icon: '🏰', sq: 'sq-sun', cat: 'creatif', noTier: true,
  subtitle: 'Moules, pelle et douves : à toi la plage',
  load: () => import('./chateau').then(m => m.chateau)
}
const aquarium: GameEntry = {
  id: 'aquarium', name: 'L’Aquarium', icon: '🐠', sq: 'sq-sky', cat: 'creatif', noTier: true,
  subtitle: 'Dessine un poisson : il nage dans ton aquarium',
  load: () => import('./aquarium').then(m => m.aquarium)
}
const coiffure: GameEntry = {
  id: 'coiffure', name: 'Le Salon de coiffure', icon: '💇', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow',
  subtitle: 'Coiffe-la : queue de cheval, couettes ou tresse',
  load: () => import('./coiffure').then(m => m.coiffure)
}
const tracteur: GameEntry = {
  id: 'tracteur', name: 'Le Tracteur', icon: '🚜', sq: 'sq-mint', cat: 'reflexion', music: 'meadow',
  subtitle: 'Programme le tracteur pour aller chercher les animaux',
  load: () => import('./tracteur').then(m => m.tracteur)
}
const geoplan: GameEntry = {
  id: 'geoplan', name: 'Le Géoplan', icon: '📐', sq: 'sq-lilac', cat: 'reflexion',
  subtitle: 'Tends les élastiques pour refaire la figure',
  load: () => import('./geoplan').then(m => m.geoplan)
}
const bille: GameEntry = {
  id: 'bille', name: 'Le Labyrinthe à bille', icon: '🎱', sq: 'sq-peach', cat: 'action',
  subtitle: 'Penche la tablette pour mener la bille au trou doré',
  load: () => import('./bille').then(m => m.bille)
}
const differences: GameEntry = {
  id: 'differences', name: 'Le Jeu des différences', icon: '🔍', sq: 'sq-mint', cat: 'reflexion', music: 'meadow',
  subtitle: 'Trouve ce qui change d\'une ferme à l\'autre',
  load: () => import('./differences').then(m => m.differences)
}
const echecs: GameEntry = {
  id: 'echecs', name: 'Les Échecs', icon: '♟️', sq: 'sq-peach', cat: 'reflexion', duo: true,
  subtitle: 'Apprends où vont les pièces et comment elles bougent',
  load: () => import('./echecs').then(m => m.echecs)
}
const courrier: GameEntry = {
  id: 'courrier', name: 'Le Courrier', icon: '✉️', sq: 'sq-peach', cat: 'creatif', noTier: true, music: 'meadow',
  subtitle: 'Écris une lettre à ta sœur et poste-la dans sa boîte',
  load: () => import('./courrier').then(m => m.courrier)
}
const gouter: GameEntry = {
  id: 'gouter', name: 'Le Goûter', icon: '🥧', sq: 'sq-peach', cat: 'reflexion', music: 'meadow',
  subtitle: 'Coupe en parts égales et sers la bonne fraction !',
  load: () => import('./gouter').then(m => m.gouter)
}
const dominos: GameEntry = {
  id: 'dominos', name: 'Cascade de Dominos', icon: '🁢', sq: 'sq-sun', cat: 'creatif', noTier: true, music: 'meadow',
  subtitle: 'Trace un chemin de dominos et lance la cascade !',
  load: () => import('./dominos').then(m => m.dominos)
}

export const GAMES: GameEntry[] = [
  icetower, ninja, hideseek, drawguess, maze, taquin, memory, simonGame,
  connect4,
  clock, potager, market, intrus, geoGame, space, patterns, mirror, letters, sentences,
  dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
  poterie, chateau, aquarium, coiffure, tracteur, geoplan, echecs, courrier,
  bille, differences, gouter, dominos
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
   leur fiche et leurs deux lignes ici (GAMES et WORLDS) manquent. Pour en
   ressortir un : les remettre, et l'ôter d'`ARCHIVED` dans scripts/play.mjs. */
export const WORLDS: { id: string; label: string; icon: string; games: GameEntry[] }[] = [
  {
    id: 'jouer', label: 'Jouer', icon: '⚡',
    games: [
      icetower, ninja, hideseek, drawguess,
      maze, taquin, memory, simonGame, connect4, mirror,
      differences, bille
    ]
  },
  {
    id: 'apprendre', label: 'Apprendre', icon: '📚',
    games: [clock, potager, gouter, market, intrus, geoGame, space, patterns, letters, sentences, tracteur, geoplan, echecs]
  },
  {
    id: 'creer', label: 'Créer', icon: '🎨',
    games: [
      dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
      poterie, chateau, aquarium, coiffure, courrier, dominos
    ]
  }
]

export function gameById(id: string): GameEntry | undefined {
  return GAMES.find(g => g.id === id)
}

/** Cache des modules déjà chargés (évide en cas d'échec pour permettre Réessayer). */
const loaded = new Map<string, Promise<GameDef>>()
export function loadGame(entry: GameEntry): Promise<GameDef> {
  let p = loaded.get(entry.id)
  if (!p) {
    p = entry.load().catch(err => { loaded.delete(entry.id); throw err })
    loaded.set(entry.id, p)
  }
  return p
}

/** Précharge le module dès le tap sur la tuile (pendant l'animation d'ouverture). */
export function preloadGame(id: string) {
  const g = gameById(id)
  if (g) void loadGame(g).catch(() => { /* sera retenté par GameHost */ })
}

// Garde-fou (dev) : chaque jeu doit vivre dans exactement un univers
if (import.meta.env.DEV) {
  const seen = new Map<string, number>()
  for (const w of WORLDS) for (const g of w.games) seen.set(g.id, (seen.get(g.id) || 0) + 1)
  for (const g of GAMES) {
    const n = seen.get(g.id) || 0
    if (n !== 1) console.warn(`⚠️ ${g.id} apparaît ${n} fois dans WORLDS`)
  }
}
