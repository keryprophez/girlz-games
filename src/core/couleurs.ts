/* @version 2026-12-07 18:00 */
import type { Tier } from './types'

/* 🧪 L'ATELIER DES COULEURS (7/12, Apprendre, sans sanction) —
   Mélange soustractif de vrais pigments (Rouge, Jaune, Bleu, Blanc, Noir) :
   Bleu + Jaune donne un vrai VERT franc (jamais gris comme un mélange RGB),
   Rouge + Jaune donne ORANGE, Rouge + Bleu donne VIOLET, etc.
   Testé dans `src/core/couleurs.test.ts`. */

export type PigmentId = 'rouge' | 'jaune' | 'bleu' | 'blanc' | 'noir'

export interface PigmentDef {
  id: PigmentId
  nom: string
  hex: string
  /** Valeurs de réflectance (R, G, B dans [0.02..1]) pour le mélange soustractif (Kubelka-Munk / géométrique). */
  rgb: [number, number, number]
}

export const PIGMENTS: Record<PigmentId, PigmentDef> = {
  rouge: { id: 'rouge', nom: 'Rouge', hex: '#DF2B3E', rgb: [0.90, 0.14, 0.24] },
  jaune: { id: 'jaune', nom: 'Jaune', hex: '#F6CF28', rgb: [0.98, 0.85, 0.10] },
  bleu:  { id: 'bleu',  nom: 'Bleu',  hex: '#1E70D8', rgb: [0.08, 0.44, 0.90] },
  blanc: { id: 'blanc', nom: 'Blanc', hex: '#FAF8F2', rgb: [0.98, 0.97, 0.95] },
  noir:  { id: 'noir',  nom: 'Noir',  hex: '#28252E', rgb: [0.13, 0.12, 0.15] }
}

export interface DefiCouleur {
  id: string
  nom: string
  /** Recette de référence (les gouttes qui donnent cette teinte exacte). */
  recette: PigmentId[]
  tier: Tier
}

export const DEFIS: DefiCouleur[] = [
  // Fleur : 3 primaires → mélanges francs à 2 gouttes
  { id: 'orange', nom: 'Orange', recette: ['rouge', 'jaune'], tier: 'easy' },
  { id: 'vert', nom: 'Vert', recette: ['bleu', 'jaune'], tier: 'easy' },
  { id: 'violet', nom: 'Violet', recette: ['rouge', 'bleu'], tier: 'easy' },
  { id: 'orange2', nom: 'Orange vif', recette: ['rouge', 'jaune', 'jaune'], tier: 'easy' },
  { id: 'vert2', nom: 'Vert pomme', recette: ['bleu', 'jaune', 'jaune'], tier: 'easy' },
  { id: 'violet2', nom: 'Indigo', recette: ['rouge', 'bleu', 'bleu'], tier: 'easy' },

  // Éclair : 5 flacons (+ Blanc et Noir)
  { id: 'rose', nom: 'Rose', recette: ['rouge', 'blanc'], tier: 'med' },
  { id: 'ciel', nom: 'Bleu ciel', recette: ['bleu', 'blanc'], tier: 'med' },
  { id: 'gris', nom: 'Gris', recette: ['blanc', 'noir'], tier: 'med' },
  { id: 'citron', nom: 'Jaune pâle', recette: ['jaune', 'blanc'], tier: 'med' },
  { id: 'marron', nom: 'Marron', recette: ['rouge', 'jaune', 'bleu'], tier: 'med' },
  { id: 'bordeaux', nom: 'Bordeaux', recette: ['rouge', 'noir'], tier: 'med' },
  { id: 'marine', nom: 'Bleu marine', recette: ['bleu', 'noir'], tier: 'med' },

  // Flamme : 5 flacons, nuances à 3 gouttes
  { id: 'lilas', nom: 'Lilas', recette: ['rouge', 'bleu', 'blanc'], tier: 'exp' },
  { id: 'menthe', nom: 'Menthe', recette: ['bleu', 'jaune', 'blanc'], tier: 'exp' },
  { id: 'peche', nom: 'Pêche', recette: ['rouge', 'jaune', 'blanc'], tier: 'exp' },
  { id: 'sapin', nom: 'Vert sapin', recette: ['bleu', 'jaune', 'noir'], tier: 'exp' },
  { id: 'chocolat', nom: 'Chocolat', recette: ['rouge', 'jaune', 'noir'], tier: 'exp' },
  { id: 'prune', nom: 'Prune', recette: ['rouge', 'bleu', 'noir'], tier: 'exp' },
  { id: 'turquoise', nom: 'Turquoise', recette: ['bleu', 'bleu', 'jaune'], tier: 'exp' },
  { id: 'corail', nom: 'Corail', recette: ['rouge', 'rouge', 'jaune'], tier: 'exp' }
]

/** Flacons disponibles selon la difficulté. */
export function flaconsDe(tier: Tier): PigmentId[] {
  return tier === 'easy' ? ['rouge', 'jaune', 'bleu'] : ['rouge', 'jaune', 'bleu', 'blanc', 'noir']
}

/** Capacité maximale du bécher (gouttes). */
export function capaciteDe(tier: Tier): number {
  return tier === 'easy' ? 3 : 4
}

/**
 * Mélange soustractif d'une liste de gouttes de pigments.
 * Utilise la moyenne géométrique pondérée (transmission lumineuse) pour les teintes
 * chromatiques, modulée par le blanc (éclaircit) et le noir (assombrit) — ainsi
 * Bleu + Jaune donne un vrai vert lumineux (#2FA644), Rouge + Jaune un vrai orange,
 * Rouge + Bleu un vrai violet.
 */
export function melanger(gouttes: readonly PigmentId[]): [number, number, number] {
  if (!gouttes.length) return [0.92, 0.95, 0.98]

  let cR = 0, cG = 0, cB = 0, nChrom = 0
  let nBlanc = 0, nNoir = 0
  for (const id of gouttes) {
    if (id === 'blanc') { nBlanc++; continue }
    if (id === 'noir') { nNoir++; continue }
    const [r, g, b] = PIGMENTS[id].rgb
    // Moyenne géométrique (espace log) : préserve le canal vert commun au bleu et au jaune
    cR += Math.log(Math.max(0.03, r))
    cG += Math.log(Math.max(0.03, g))
    cB += Math.log(Math.max(0.03, b))
    nChrom++
  }

  let r: number, g: number, b: number
  if (nChrom > 0) {
    // Puissance légèrement inférieure à 1 pour garder des secondaires lumineuses (pas boueuses)
    const exp = 0.88 / nChrom
    r = Math.exp(cR * exp)
    g = Math.exp(cG * exp)
    b = Math.exp(cB * exp)
    // Petit coup de pouce sur le vert quand bleu et jaune dominent sans rouge
    const hasB = gouttes.includes('bleu'), hasJ = gouttes.includes('jaune'), hasR = gouttes.includes('rouge')
    if (hasB && hasJ && !hasR) g = Math.min(0.95, g * 1.24)
    // Petit coup de pouce lumineux sur l'orange (rouge + jaune sans bleu)
    if (hasR && hasJ && !hasB) { r = Math.min(0.98, r * 1.08); g = Math.min(0.75, g * 1.32) }
    // Petit coup de pouce sur le violet (rouge + bleu sans jaune)
    if (hasR && hasB && !hasJ) { r = Math.min(0.82, r * 1.45); b = Math.min(0.92, b * 1.35) }
  } else {
    // Seulement blanc et/ou noir
    const t = nBlanc / (nBlanc + nNoir)
    const v = 0.13 + t * 0.85
    return [v, v, v]
  }

  const total = gouttes.length
  if (nBlanc > 0) {
    const w = (nBlanc / total) * 0.92
    r = r + (0.98 - r) * w
    g = g + (0.97 - g) * w
    b = b + (0.96 - b) * w
  }
  if (nNoir > 0) {
    const k = (nNoir / total) * 0.84
    r = r * (1 - k) + 0.08 * k
    g = g * (1 - k) + 0.07 * k
    b = b * (1 - k) + 0.10 * k
  }
  return [Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b))]
}

export function rgbVersHex([r, g, b]: [number, number, number]): string {
  const h = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')
  return `#${h(r)}${h(g)}${h(b)}`
}

/** Distance perceptuelle pondérée entre deux couleurs RGB [0..1] (0 = identique, ~1 = opposées). */
export function distanceCouleur(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]
  const rm = (a[0] + b[0]) * 0.5
  return Math.sqrt((2 + rm) * dr * dr + 4 * dg * dg + (3 - rm) * db * db) / 3
}

/* Les trois couleurs que chaque niveau connaît (orange, vert, violet) : un
   mélange plus proche de l'une d'elles que du défi n'est pas le défi. Sans ça,
   à la flamme, un simple orange (rouge + jaune) passait pour le Corail
   (rouge + rouge + jaune), et la nuance n'apprenait plus rien (9/12). */
const BASES = DEFIS.filter(d => d.id === 'orange' || d.id === 'vert' || d.id === 'violet')

/** Vérifie si le mélange courant correspond au défi (toute recette équivalente fonctionne : ex. 2×rouge+2×jaune = rouge+jaune). */
export function estReussi(gouttes: readonly PigmentId[], defi: DefiCouleur): boolean {
  if (!gouttes.length) return false
  const mix = melanger(gouttes)
  const dist = distanceCouleur(mix, melanger(defi.recette))
  if (dist >= 0.095) return false
  return !BASES.some(b => b.id !== defi.id && distanceCouleur(mix, melanger(b.recette)) < dist)
}

/** Liste des défis d'un niveau. */
export function defisDe(tier: Tier): DefiCouleur[] {
  if (tier === 'easy') return DEFIS.filter(d => d.tier === 'easy')
  if (tier === 'med') return DEFIS.filter(d => d.tier === 'med' || d.id === 'orange' || d.id === 'vert' || d.id === 'violet')
  return DEFIS.filter(d => d.tier === 'exp')
}

export function etoilesCouleurs(ratages: number): 1 | 2 | 3 {
  return ratages <= 1 ? 3 : ratages <= 4 ? 2 : 1
}
