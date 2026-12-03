/* @version 2026-12-03 16:55 */
/* Le cachet de cire du Courrier : partagé entre la cérémonie d'envoi
   (`games/courrier-envoi.ts`) et la carte du facteur (`components/Facteur.tsx`)
   sans tirer aucun module de jeu dans le bundle d'accueil. */

const heartD = (x: number, y: number, s: number) =>
  `M${x} ${y + s * 0.35}C${x - s * 0.9} ${y - s * 0.25} ${x - s * 0.45} ${y - s * 0.95} ${x} ${y - s * 0.45}C${x + s * 0.45} ${y - s * 0.95} ${x + s * 0.9} ${y - s * 0.25} ${x} ${y + s * 0.35}Z`

const starD = (x: number, y: number, r: number) => {
  let d = ''
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r
    d += `${k ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)}`
  }
  return d + 'Z'
}

export const CACHETS: Record<string, string> = {
  coeur: `<path d="${heartD(50, 54, 40)}"/>`,
  etoile: `<path d="${starD(50, 51, 26)}"/>`,
  fleur: [0, 1, 2, 3, 4].map(k => `<circle cx="${(50 + Math.cos(k * 1.257 - 1.57) * 15).toFixed(1)}" cy="${(50 + Math.sin(k * 1.257 - 1.57) * 15).toFixed(1)}" r="11"/>`).join('') + '<circle cx="50" cy="50" r="7" class="centre"/>',
  patte: '<ellipse cx="50" cy="60" rx="17" ry="13"/><circle cx="31" cy="43" r="8"/><circle cx="43" cy="32" r="8"/><circle cx="57" cy="32" r="8"/><circle cx="69" cy="43" r="8"/>'
}

/** Contour irrégulier de la pastille de cire (calculé une seule fois). */
const CIRE_D = (() => {
  let d = ''
  for (let k = 0; k <= 40; k++) {
    const a = k / 40 * 6.283, r = 44 + Math.sin(a * 5 + 1) * 2.2 + Math.sin(a * 9) * 1.6
    d += `${k ? 'L' : 'M'}${(50 + Math.cos(a) * r).toFixed(1)} ${(50 + Math.sin(a) * r).toFixed(1)}`
  }
  return d
})()

/** La pastille de cire, son bord irrégulier, son motif en creux. */
export function cireSVG(seal: string, clip = '') {
  return `<svg viewBox="0 0 100 100" style="${clip}"><path d="${CIRE_D}Z" fill="#B3202E"/><circle cx="50" cy="50" r="35" fill="#9C1724"/><circle cx="50" cy="51.5" r="34" fill="#C22D3A"/><g fill="#8F1420" class="co-motif">${CACHETS[seal] ?? ''}</g><path d="M22 32a34 34 0 0 1 26-17" stroke="#fff" stroke-opacity=".4" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`
}
