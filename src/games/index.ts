/* @version 2026-12-07 09:17 */
import type { GameDef } from '../core/types'
import { memory } from './memory'
import { intrus } from './intrus'
import { simonGame } from './simon'
import { ninja } from './ninja'
import { letters } from './letters'
import { coloring } from './coloring'
import { dressup } from './dressup'
import { piano } from './piano'
import { patterns } from './patterns'
import { clock } from './clock'
import { potager } from './potager'
import { mirror } from './mirror'
import { market } from './market'
import { maze } from './maze'
import { taquin } from './taquin'
import { connect4 } from './connect4'
import { space } from './space'
import { geoGame } from './geo'
import { fireworks } from './fireworks'
import { icetower } from './icetower'
import { sentences } from './sentences'
import { bijoux } from './bijoux'
import { hideseek } from './hideseek'
import { parrot } from './parrot'
import { farmbuild } from './farmbuild'
import { drawguess } from './drawguess'
import { cartable } from './cartable'
import { monuments } from './monuments'
import { cuisine } from './cuisine'
import { poterie } from './poterie'
import { chateau } from './chateau'
import { aquarium } from './aquarium'
import { coiffure } from './coiffure'
import { dominos } from './dominos'
import { tracteur } from './tracteur'
import { geoplan } from './geoplan'
import { tri } from './tri'
import { bille } from './bille'
import { differences } from './differences'
import { echecs } from './echecs'
import { courrier } from './courrier'
import { pont } from './pont'
import { mikado } from './mikado'

export const GAMES: GameDef[] = [
  icetower, ninja, hideseek, drawguess, maze, taquin, memory, simonGame,
  connect4,
  clock, potager, market, intrus, geoGame, space, patterns, mirror, letters, sentences,
  dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
  poterie, chateau, aquarium, coiffure, dominos, tracteur, geoplan, echecs, courrier,
  bille, differences, pont, tri, mikado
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
export const WORLDS: { id: string; label: string; icon: string; games: GameDef[] }[] = [
  {
    id: 'jouer', label: 'Jouer', icon: '⚡',
    games: [
      icetower, ninja, hideseek, drawguess,
      maze, taquin, memory, simonGame, connect4, mirror,
      differences, bille, pont, mikado
    ]
  },
  {
    id: 'apprendre', label: 'Apprendre', icon: '📚',
    games: [clock, potager, market, intrus, geoGame, space, patterns, letters, sentences, tracteur, geoplan, tri, echecs]
  },
  {
    id: 'creer', label: 'Créer', icon: '🎨',
    games: [
      dressup, bijoux, piano, fireworks, coloring, cuisine, parrot, farmbuild, cartable, monuments,
      poterie, chateau, aquarium, coiffure, dominos
    ]
  }
]

export function gameById(id: string): GameDef | undefined {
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
