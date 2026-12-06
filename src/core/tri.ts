/* @version 2026-12-05 20:47 */
/* ♻️ Le Tri des déchets (5/12) — la logique, sans 3D : quel objet va dans
   quelle poubelle, la série d'une partie et ses étoiles. Testé
   (`tri.test.ts`) ; les poubelles en 3D sont dans `tri3d.ts`, le jeu dans
   `games/tri.ts`.

   Les consignes, vérifiées en décembre 2026 (la conception :
   `docs/superpowers/specs/2026-12-05-tri-dechets-design.md`) :
   - le bac JAUNE : tous les emballages, plastiques compris, et tous les
     papiers (ministère de la Transition écologique ; Toulouse Métropole :
     pots de yaourt, sachets, barquettes, capsules de café, tubes de
     dentifrice) ;
   - le VERRE : bouteilles, pots et bocaux — jamais un verre à boire ni la
     vaisselle (Ville de Paris) ;
   - le COMPOST : les biodéchets, triés à la source partout depuis le
     1/01/2024 (ministère) : épluchures, coquilles, marc de café, fleurs,
     feuilles (ADEME) ;
   - le bac GRIS : le reste — ce qui n'est pas un emballage (une brosse à
     dents, une assiette, une éponge), une couche, un mouchoir.
   Écartés, car la consigne change d'une commune à l'autre : la boîte
   d'œufs, la boîte à pizza, le sachet de thé, le flacon de parfum…

   Le niveau d'un objet : 1 évident, 2 moins évident, 3 piège. */
import type { Item, Keyed, Recall } from './facts'
import type { Tier } from './types'

/** Les quatre poubelles, de gauche à droite. */
export type Flux = 'jaune' | 'verre' | 'compost' | 'gris'
export const FLUX: readonly Flux[] = ['jaune', 'verre', 'compost', 'gris']

export type Piege = 1 | 2 | 3

/** Un objet à jeter : `key` est sa photo dans l'imagier (`PIC`). */
export interface Dechet extends Keyed {
  flux: Flux
  niveau: Piege
}

const T = (key: string, flux: Flux, niveau: Piege): Dechet => ({ key, flux, niveau })

export const DECHETS: readonly Dechet[] = [
  T('plasticbottle', 'jaune', 1), T('can', 'jaune', 1), T('tincan', 'jaune', 1),
  T('milkcarton', 'jaune', 1), T('cardboard', 'jaune', 1), T('newspaper', 'jaune', 1),
  T('yogurtpot', 'jaune', 2), T('chipsbag', 'jaune', 2), T('tray', 'jaune', 2), T('envelope', 'jaune', 2),
  T('toothpaste', 'jaune', 3), T('coffeepod', 'jaune', 3),

  T('winebottle', 'verre', 1), T('jamjar', 'verre', 1),
  T('jar', 'verre', 2), T('babyjar', 'verre', 2),

  T('bananapeel', 'compost', 1), T('applecore', 'compost', 1), T('peelings', 'compost', 1),
  T('eggshell', 'compost', 2), T('coffeegrounds', 'compost', 2), T('wiltedflowers', 'compost', 2),
  T('deadleaves', 'compost', 3),

  T('diaper', 'gris', 1), T('tissue', 'gris', 1),
  T('sponge', 'gris', 2),
  T('toothbrush', 'gris', 3), T('drinkingglass', 'gris', 3), T('brokenplate', 'gris', 3)
]

/** Une part de la série : `n` objets de cette poubelle et de ce niveau. */
export interface Part { flux: Flux; niveau: Piege; n: number }

const P = (flux: Flux, niveau: Piege, n: number): Part => ({ flux, niveau, n })

/** La fleur : 8 évidents, 2 par poubelle ; l'éclair : 10, surtout des moins
    évidents ; la flamme : 12, avec les pièges. */
export const PLAN: Record<Tier, readonly Part[]> = {
  easy: [P('jaune', 1, 2), P('verre', 1, 2), P('compost', 1, 2), P('gris', 1, 2)],
  med: [
    P('jaune', 2, 2), P('jaune', 1, 1), P('verre', 2, 1), P('verre', 1, 1),
    P('compost', 2, 2), P('compost', 1, 1), P('gris', 2, 1), P('gris', 1, 1)
  ],
  exp: [
    P('jaune', 3, 2), P('jaune', 2, 1), P('verre', 2, 1), P('verre', 1, 1),
    P('compost', 3, 1), P('compost', 2, 2), P('gris', 3, 3), P('gris', 2, 1)
  ]
}

/** Les objets d'une part. */
export const tas = (p: Part) => DECHETS.filter(d => d.flux === p.flux && d.niveau === p.niveau)

/** La série d'une partie, sans remise (la mémoire d'Apprendre : le raté
    d'avant en tête, puis le jamais vu, puis le moins récent). */
export function serie(memo: Pick<Recall, 'mix'>, tier: Tier): Item<Dechet>[] {
  return memo.mix(PLAN[tier].map(p => ({ pool: tas(p), n: p.n })))
}

/** Les étoiles de la fin, d'après les objets triés du premier coup (comme
    l'Horloge) : tout juste ou un raté = 3, jusqu'à trois ratés = 2. */
export function etoiles(premiers: number, total: number): 1 | 2 | 3 {
  return premiers >= total - 1 ? 3 : premiers >= total - 3 ? 2 : 1
}
