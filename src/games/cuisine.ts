/* @version 2026-12-07 17:40 */
import type { GameDef } from '../core/types'

/* 🍳 LA CUISINE (27/10, Créer) — la Pizzeria et la Pâtisserie sous une seule
   tuile (le père : « dans la cuisine, pizzeria et pâtisseries, tu fusionnes »).
   À l'ouverture, deux grandes images : la pizza ou le gâteau (`variants`,
   choisi dans la coquille et retenu) ; ensuite chacun est le jeu qu'il était,
   avec sa propre scène. Le bouton de la barre ramène au choix.
   Depuis le 7/12 : la variante choisie est importée À LA DEMANDE (pizza et
   gâteau ne se chargent plus en bloc). */

type DishId = 'pizza' | 'gateau'
type Dish = Pick<GameDef, 'hand' | 'mount'>

const loaded: Partial<Record<DishId, Dish>> = {}
let cur: DishId = 'pizza'

const loadDish = (id: DishId): Promise<Dish> => {
  if (loaded[id]) return Promise.resolve(loaded[id]!)
  const p = id === 'gateau'
    ? import('./bakery').then(m => m.cakeDish)
    : import('./pizza').then(m => m.pizzaDish)
  return p.then(d => { loaded[id] = d; return d })
}

const img = (id: DishId) => import.meta.env.BASE_URL + `assets/affiches/cuisine-${id}.webp`

export const cuisine: GameDef = {
  id: 'cuisine', name: 'La Cuisine', icon: '🍳', sq: 'sq-peach', cat: 'creatif', music: 'kitchen', noTier: true,
  subtitle: 'Une pizza ou un gâteau : prépare-le, décore-le… et mange-le !',
  variants: [
    { id: 'pizza', name: 'Pizza', img: img('pizza') },
    { id: 'gateau', name: 'Gâteau', img: img('gateau') }
  ],
  hand: root => loaded[cur]?.hand?.(root) ?? null,
  mount(c) {
    cur = c.variant === 'gateau' ? 'gateau' : 'pizza'
    let dead = false
    let off: (() => void) | null = null
    const cached = loaded[cur]
    if (cached) {
      off = cached.mount(c)
    } else {
      void loadDish(cur).then(d => {
        if (dead || !c.alive()) return
        off = d.mount(c)
      }).catch(err => {
        if (dead) return
        console.error('[cuisine] échec du chargement de la variante :', err)
        c.toast('Impossible d\'ouvrir cette recette')
      })
    }
    return () => {
      if (dead) return
      dead = true
      off?.()
      off = null
    }
  }
}
