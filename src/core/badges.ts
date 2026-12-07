/* @version 2026-12-07 09:17 */
/* Les vignettes des jeux — une illustration SVG par jeu, à la place des emoji.

   Pourquoi : l'emoji change de dessin selon la tablette, ne respecte aucune
   palette et jure avec le reste de la coquille (icônes SVG, sprites Kenney,
   3D). Une petite fille de 6 ans reconnaît son jeu à SA vignette : elle doit
   donc être stable, lisible à 46 px et dessinée dans les mêmes couleurs.

   Langage visuel commun (tenu pour les 30) :
   - `viewBox 0 0 48 48`, tout en formes PLEINES, aucun trait fin ;
   - la palette de l'app, jamais de couleur inventée ;
   - une ombre portée interne = la même couleur en plus sombre, jamais du noir ;
   - le sujet occupe le carré central 6..42 : la vignette vit dans une pastille
     ronde colorée (`.sq`), il faut de l'air autour.

   Ajouter un jeu = ajouter sa clé ici. Sans entrée, la coquille retombe sur
   l'emoji du `GameDef` (aucun écran vide). */

/* Palette — les mêmes valeurs que `global.css`, en dur pour rester lisible
   dans un SVG (une variable CSS ne traverse pas un `fill`). */
const C = {
  ink: '#45362A',
  coral: '#FF6B81',
  coralDark: '#E8574C',
  mango: '#FFA94D',
  mangoDark: '#E8873A',
  sun: '#FFD34D',
  meadow: '#5EC97B',
  meadowDark: '#3FA45E',
  leaf: '#94D82D',
  sky: '#4FB8E7',
  skyDark: '#3A93BC',
  ice: '#BFE4F6',
  iceDark: '#8CC7E8',
  lilac: '#B197FC',
  lilacDark: '#8E6FD4',
  pink: '#F58FB8',
  cream: '#FFF6E8',
  wood: '#C99A5F',
  woodDark: '#9C7340',
  white: '#FFFFFF'
} as const

const svg = (body: string) =>
  `<svg class="badge" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}</svg>`

/** Un bloc de glace : sert à la Tour, réutilisé en petit ailleurs. */
const iceBlock = (x: number, y: number, w: number, h: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2.5" fill="${C.iceDark}"/>
   <rect x="${x}" y="${y}" width="${w}" height="${h - 2.5}" rx="2.5" fill="${C.ice}"/>
   <rect x="${x + 2}" y="${y + 1.6}" width="${w * 0.34}" height="2" rx="1" fill="${C.white}" opacity=".85"/>`

export const BADGE: Record<string, string> = {
  /* ---------- Jouer ---------- */
  icetower: svg(`
    <rect x="7" y="35" width="34" height="7" rx="2" fill="${C.skyDark}"/>
    ${iceBlock(9, 25, 30, 10)}
    ${iceBlock(15, 15, 24, 10)}
    ${iceBlock(12, 5, 18, 10)}
    <circle cx="26" cy="8" r="1.8" fill="${C.white}"/>`),

  ninja: svg(`
    <g transform="translate(-4 -3)">
      <path d="M26 6a14 14 0 0 1 12 14c0 2-1 4-2 5L20 12a14 14 0 0 1 6-6z" fill="${C.coralDark}"/>
      <path d="M26 6a14 14 0 0 0-12 14c0 2 1 4 2 5l16-13a14 14 0 0 0-6-6z" fill="${C.coral}"/>
      <path d="M24 8c0-2 2-4 5-5-1 3 0 5 1 6z" fill="${C.meadow}"/>
    </g>
    <g transform="translate(4 5)">
      <path d="M14 22c-1 2-2 5-2 8 0 8 6 13 12 13s12-5 12-13c0-3-1-6-2-8z" fill="${C.coral}"/>
      <path d="M24 43c6 0 12-5 12-13 0-3-1-6-2-8H24z" fill="${C.coralDark}"/>
    </g>
    <path d="M4 30 44 15l1.6 4.2L5.6 34.2z" fill="${C.white}" opacity=".95"/>`),

  maze: svg(`
    <rect x="5" y="5" width="38" height="38" rx="8" fill="${C.woodDark}"/>
    <path d="M24 38a14 14 0 1 1 14-14 10 10 0 1 1-10 10 6 6 0 1 0 6-6"
      fill="none" stroke="${C.cream}" stroke-width="4.6" stroke-linecap="round"/>
    <circle cx="24" cy="38" r="3.4" fill="${C.coral}"/>
    <circle cx="34" cy="24" r="2.6" fill="${C.meadow}"/>`),

  // Le Puzzle (30/09) : deux pièces emboîtées sur le plateau, une troisième qui arrive
  taquin2: svg(`
    <rect x="4" y="7" width="40" height="34" rx="6" fill="${C.woodDark}"/>
    <rect x="8" y="11" width="32" height="26" rx="3" fill="${C.cream}" opacity=".5"/>
    <path d="M8 11h14v5.2a3.2 3.2 0 1 1 0 6.4V24H8z" fill="${C.sky}"/>
    <path d="M22 11h11v13h-4.8a3.2 3.2 0 1 0-6.4 0H22v-1.4a3.2 3.2 0 1 0 0-6.4z" fill="${C.meadow}"/>
    <path d="M24.5 26h5.2a3.2 3.2 0 1 1 6.4 0h5.4v14h-17z" fill="${C.mango}" transform="rotate(-9 33 33)"/>`),

  memory: svg(`
    <rect x="6" y="12" width="18" height="26" rx="4" fill="${C.lilacDark}" transform="rotate(-8 15 25)"/>
    <rect x="24" y="10" width="18" height="26" rx="4" fill="${C.cream}"/>
    <circle cx="33" cy="20" r="4" fill="${C.coral}"/>
    <path d="M27 32c3-5 9-5 12 0z" fill="${C.meadow}"/>`),

  simon: svg(`
    <path d="M23 6A18 18 0 0 0 6 23h17z" fill="${C.meadow}"/>
    <path d="M25 6a18 18 0 0 1 17 17H25z" fill="${C.coral}"/>
    <path d="M23 25H6a18 18 0 0 0 17 17z" fill="${C.sun}"/>
    <path d="M25 25h17A18 18 0 0 1 25 42z" fill="${C.sky}"/>
    <circle cx="24" cy="24" r="5" fill="${C.cream}"/>`),


  connect4: svg(`
    <rect x="6" y="10" width="36" height="32" rx="5" fill="${C.sky}"/>
    <circle cx="15" cy="20" r="4.6" fill="${C.cream}"/>
    <circle cx="24" cy="20" r="4.6" fill="${C.sun}"/>
    <circle cx="33" cy="20" r="4.6" fill="${C.cream}"/>
    <circle cx="15" cy="32" r="4.6" fill="${C.coral}"/>
    <circle cx="24" cy="32" r="4.6" fill="${C.coral}"/>
    <circle cx="33" cy="32" r="4.6" fill="${C.sun}"/>`),

  /* Cache-Cache : la meule de foin, d'où dépassent les oreilles et les yeux
     du lapin — et la queue du chat sur le côté */
  hideseek: svg(`
    <ellipse cx="24" cy="42" rx="19" ry="3.4" fill="${C.meadowDark}"/>
    <path d="M37 33c6-1 8.5-7 5.5-11.5" fill="none" stroke="${C.mangoDark}" stroke-width="3.6" stroke-linecap="round"/>
    <rect x="14.5" y="4" width="6" height="17" rx="3" fill="${C.cream}" transform="rotate(-14 17.5 12.5)"/>
    <rect x="16" y="6.5" width="3" height="11" rx="1.5" fill="${C.pink}" transform="rotate(-14 17.5 12.5)"/>
    <rect x="25.5" y="4" width="6" height="17" rx="3" fill="${C.cream}" transform="rotate(12 28.5 12.5)"/>
    <rect x="27" y="6.5" width="3" height="11" rx="1.5" fill="${C.pink}" transform="rotate(12 28.5 12.5)"/>
    <path d="M14.5 24.5a8.5 7.5 0 0 1 17 0z" fill="${C.cream}"/>
    <circle cx="19.6" cy="21.4" r="2.1" fill="${C.ink}"/><circle cx="26.4" cy="21.4" r="2.1" fill="${C.ink}"/>
    <circle cx="20.2" cy="20.7" r=".7" fill="${C.white}"/><circle cx="27" cy="20.7" r=".7" fill="${C.white}"/>
    <path d="M6 42C6 31 12 24.5 16.5 23.4l3.2 1.8 3.2-2 3.2 2 3.2-1.8 3.2 1.4C37 25.8 42 32 42 42z" fill="${C.mango}"/>
    <path d="M32.5 24.8C37 25.8 42 32 42 42h-9c0-7.5-.6-12.8-.5-17.2z" fill="${C.mangoDark}"/>
    <rect x="11" y="31" width="7" height="2.2" rx="1.1" fill="${C.sun}"/>
    <rect x="21" y="35" width="8" height="2.2" rx="1.1" fill="${C.sun}"/>
    <rect x="13" y="38.5" width="6" height="2.2" rx="1.1" fill="${C.sun}"/>`),
  // Le Flipper : la table en bois vue de haut, deux animaux-bumpers, la bille, les deux batteurs
  // La Pâtisserie : le gâteau à deux étages, ses coulures, une bougie allumée
  cartable: svg(`
    <path d="M18.5 12.5c0-3.6 2.4-6 5.5-6s5.5 2.4 5.5 6h-3.2c0-1.9-1-3-2.3-3s-2.3 1.1-2.3 3z" fill="${C.woodDark}"/>
    <rect x="7" y="13" width="34" height="28" rx="6" fill="${C.lilacDark}"/>
    <rect x="7" y="13" width="34" height="26" rx="6" fill="${C.lilac}"/>
    <path d="M7 19c0-3.3 2.7-6 6-6h22c3.3 0 6 2.7 6 6v8c0 3.3-2.7 5-6 5H13c-3.3 0-6-1.7-6-5z" fill="${C.pink}"/>
    <circle cx="16" cy="19.5" r="1.6" fill="${C.white}"/><circle cx="21" cy="22.5" r="1.6" fill="${C.white}"/><circle cx="27" cy="19.5" r="1.6" fill="${C.white}"/><circle cx="32" cy="22.5" r="1.6" fill="${C.white}"/>
    <rect x="13.5" y="28" width="6" height="7" rx="1.6" fill="${C.sun}"/>
    <rect x="28.5" y="28" width="6" height="7" rx="1.6" fill="${C.sun}"/>`),
  // Les Monuments : la Tour Eiffel sur son pré, une étincelle de « pimpé »
  monuments: svg(`
    <ellipse cx="24" cy="42" rx="19" ry="3.6" fill="${C.meadow}"/>
    <path d="M10 41c4-6 7.5-11 9.2-19h9.6c1.7 8 5.2 13 9.2 19h-6.4c-1.6-4.2-4-6.4-7.6-6.4s-6 2.2-7.6 6.4z" fill="${C.woodDark}"/>
    <path d="M12.8 41c3.6-5.4 6.4-10 8-16.6h6.4c1.6 6.6 4.4 11.2 8 16.6h-2.4c-1.8-4.6-4.6-8-8.8-8s-7 3.4-8.8 8z" fill="${C.wood}"/>
    <rect x="16.6" y="27.4" width="14.8" height="3" rx="1" fill="${C.woodDark}"/>
    <path d="M20.6 22.4 22.4 7h3.2l1.8 15.4z" fill="${C.wood}"/>
    <rect x="18.8" y="20.6" width="10.4" height="2.6" rx="1" fill="${C.woodDark}"/>
    <rect x="23" y="2.8" width="2" height="5.4" rx="1" fill="${C.woodDark}"/>
    <path d="M38 6l1.6 4.4L44 12l-4.4 1.6L38 18l-1.6-4.4L32 12l4.4-1.6z" fill="${C.sun}"/>
    <circle cx="9" cy="14" r="2.2" fill="${C.pink}"/>`),
  // La Poterie : un vase sur le plateau du tour, deux bandes de couleur, l'émail qui brille
  poterie: svg(`
    <ellipse cx="24" cy="42" rx="19" ry="3.8" fill="${C.iceDark}"/>
    <ellipse cx="24" cy="40.6" rx="17" ry="3.2" fill="${C.ice}"/>
    <path d="M16 40c-3-5-4-11-1-16 2-3 4-5 3.4-10h11.2c-.6 5 1.4 7 3.4 10 3 5 2 11-1 16z" fill="${C.mango}"/>
    <path d="M28 40c3-5 3.6-11 .8-16-1.6-3-3.2-5-2.6-10h3.4c-.6 5 1.4 7 3.4 10 3 5 2 11-1 16z" fill="${C.mangoDark}"/>
    <path d="M13.6 30.4h20.8v3.6H13.6z" fill="${C.sky}"/>
    <path d="M15.6 22.6h16.8v2.4H15.6z" fill="${C.coral}"/>
    <ellipse cx="24" cy="14" rx="6.2" ry="1.8" fill="${C.woodDark}"/>
    <path d="M18.6 21c-1.6 3-1.4 6 0 8.4" fill="none" stroke="${C.white}" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>`),
  // Le Château de sable : deux tours crénelées, la porte, un drapeau, la mer derrière
  chateau: svg(`
    <path d="M2 30c4-2 8 2 11 0s7-2 11 0 7 2 11 0 7-2 11 0v6H2z" fill="${C.sky}"/>
    <ellipse cx="24" cy="41" rx="21" ry="5" fill="${C.sun}"/>
    <path d="M9 40V24h3v2h2v-2h3v2h2v-2h3v16z" fill="${C.wood}"/>
    <path d="M26 40V24h3v2h2v-2h3v2h2v-2h3v16z" fill="${C.wood}"/>
    <path d="M17 40V18h3v2h2.5v-2h3v2H28v-2h3v22z" fill="${C.cream}"/>
    <path d="M28 18h3v22h-3z" fill="${C.wood}" opacity=".45"/>
    <path d="M21 40v-6a3 3 0 0 1 6 0v6z" fill="${C.woodDark}"/>
    <path d="M24 18V6" stroke="${C.ink}" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M24.6 6.2 33 9l-8.4 2.8z" fill="${C.coral}"/>`),
  // Le Salon de coiffure : une tête de dos, la tresse et son nœud, la brosse lilas
  coiffure: svg(`
    <path d="M9 22C9 12 15 6 22 6s13 6 13 16c0 7-5 12-13 12S9 29 9 22z" fill="${C.wood}"/>
    <path d="M9 22C9 12 15 6 22 6c-3 5-6 14-6 27-4.5-2-7-6-7-11z" fill="${C.woodDark}" opacity=".35"/>
    <path d="M22 24l5 3.6-5 4-5-4zM22 30l4.6 3.6-4.6 4-4.6-4zM22 36l3.6 3-3.6 3.4-3.6-3.4z" fill="${C.woodDark}"/>
    <path d="M22 40.5l-5.5-2.5v5zM22 40.5l5.5-2.5v5z" fill="${C.coral}"/><circle cx="22" cy="40.5" r="1.7" fill="${C.coralDark}"/>
    <rect x="33" y="10" width="9" height="16" rx="4.5" fill="${C.lilac}"/><path d="M35.800 25h3.4l1 15a2.7 2.7 0 0 1-5.4 0z" fill="${C.lilac}"/>
    <path d="M37.500 13.200l1.200 2.600 2.800.3-2.100 1.900.6 2.800-2.5-1.400-2.5 1.400.6-2.800-2.100-1.900 2.800-.3z" fill="${C.sun}"/>`),
  // La Cascade de Dominos : trois dominos qui tombent sur la table, le dernier d'or à clochette
  dominos: svg(`
    <ellipse cx="24" cy="41" rx="21" ry="5" fill="${C.wood}"/>
    <g transform="rotate(42 15 39)"><rect x="8" y="17" width="7" height="22" rx="2" fill="${C.coral}"/><rect x="9.5" y="27" width="4" height="2" rx="1" fill="${C.white}" opacity=".8"/></g>
    <g transform="rotate(21 26 39)"><rect x="19" y="16" width="7" height="23" rx="2" fill="${C.sky}"/><rect x="20.5" y="26.5" width="4" height="2" rx="1" fill="${C.white}" opacity=".8"/></g>
    <rect x="31" y="15" width="7" height="24" rx="2" fill="${C.sun}"/><rect x="32.5" y="26" width="4" height="2" rx="1" fill="${C.white}" opacity=".8"/>
    <circle cx="34.5" cy="11.5" r="3.4" fill="${C.mangoDark}"/><circle cx="33.4" cy="10.4" r="1" fill="${C.white}" opacity=".7"/>`),
  // L'Aquarium : le bac de verre, le sable, une algue, un poisson-peluche et ses bulles
  /* Le Courrier (26/11) : une enveloppe et son cachet de cire en cœur */
  courrier: svg(`
    <rect x="5" y="12" width="38" height="26" rx="3.5" fill="${C.sun}"/>
    <path d="M5 37l15-12M43 37L28 25" stroke="${C.mangoDark}" stroke-width="2.2" stroke-linecap="round" opacity=".55"/>
    <path d="M6.5 14.5L24 29l17.5-14.5" fill="none" stroke="${C.mangoDark}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="24" cy="29" r="7" fill="${C.coralDark}"/>
    <path d="M24 32.6c-3.2-2-4.6-3.6-4.6-5.3a2.3 2.3 0 0 1 4.6-.7 2.3 2.3 0 0 1 4.6.7c0 1.7-1.4 3.3-4.6 5.3z" fill="#9C1724"/>`),
  aquarium: svg(`
    <rect x="5" y="9" width="38" height="31" rx="4" fill="${C.ice}"/>
    <rect x="5" y="13" width="38" height="27" rx="3" fill="${C.sky}"/>
    <path d="M5 35c6-3 12-1 19-2s12-3 19 0v4a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z" fill="${C.sun}"/>
    <path d="M12 36c-2-5 2-8 0-13 3 3 4 8 2 13z" fill="${C.meadow}"/>
    <path d="M17 24c2.4-4 8.6-5.6 13-1.6l5-3.6-1.2 6 1.2 6-5-3.6c-4.4 4-10.6 2.4-13-1.6z" fill="${C.coral}"/>
    <path d="M20.4 20.6c2.4 1.6 3.4 5.4 2 8.6" fill="none" stroke="${C.pink}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="20.2" cy="24.4" r="1.4" fill="${C.ink}"/>
    <circle cx="13" cy="17" r="2" fill="${C.white}" opacity=".85"/><circle cx="16" cy="12.6" r="1.3" fill="${C.white}" opacity=".85"/>
    <rect x="3" y="7" width="42" height="4" rx="2" fill="${C.woodDark}"/>`),
  bakery: svg(`
    <ellipse cx="24" cy="42" rx="19" ry="3.6" fill="${C.wood}"/>
    <rect x="8" y="27" width="32" height="14" rx="3" fill="${C.pink}"/>
    <path d="M8 30c0-2 1-3 3-3h26c2 0 3 1 3 3v1c-1.5 0-1.5 4-3 4s-1.5-3-3-3-1.5 6-3 6-1.5-6-3-6-1.5 3-3 3-1.5-5-3-5-1.5 7-3 7-1.5-7-3-7-1.5 4-3 4-1.5-3-3-3z" fill="${C.white}"/>
    <rect x="14" y="17" width="20" height="11" rx="3" fill="${C.cream}"/>
    <path d="M14 20c0-2 1-3 3-3h14c2 0 3 1 3 3v1c-1.4 0-1.4 3-2.8 3s-1.4-2-2.8-2-1.4 4-2.8 4-1.4-4-2.8-4-1.4 2-2.8 2-1.4-3-2.8-3z" fill="${C.coral}"/>
    <rect x="22.6" y="9" width="2.8" height="8" rx="1" fill="${C.sky}"/>
    <path d="M24 2.5c2.4 3 2.8 4.6 0 6.5-2.8-1.9-2.4-3.5 0-6.5z" fill="${C.mango}"/>
  `),
  // La Cuisine (27/10) : la toque du chef, son bandeau, posée sur la planche
  cuisine: svg(`
    <ellipse cx="24" cy="42" rx="17" ry="3.4" fill="${C.wood}"/>
    <circle cx="15" cy="17" r="8" fill="${C.white}"/>
    <circle cx="24" cy="12" r="9.5" fill="${C.white}"/>
    <circle cx="33" cy="17" r="8" fill="${C.white}"/>
    <path d="M11.5 19h25l-2.5 14h-20z" fill="${C.white}"/>
    <path d="M18 23.5v6M24 22.5v7M30 23.5v6" stroke="${C.cream}" stroke-width="1.8" stroke-linecap="round"/>
    <rect x="13" y="31" width="22" height="8" rx="2.4" fill="${C.coral}"/>
  `),
  // La Ferme à construire : la grange rouge sur son pré, une clôture, une étincelle
  farmbuild: svg(`
    <ellipse cx="24" cy="40" rx="20" ry="5" fill="${C.meadow}"/>
    <path d="M9 39V22l11-9 11 9v17z" fill="${C.coral}"/>
    <path d="M6 23 20 11l14 12" fill="none" stroke="${C.coralDark}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="15" y="27" width="10" height="12" fill="${C.cream}"/>
    <path d="M15 27l10 12M25 27 15 39" stroke="${C.coral}" stroke-width="1.8"/>
    <g fill="${C.woodDark}"><rect x="33" y="29" width="2.6" height="11" rx=".8"/><rect x="40" y="29" width="2.6" height="11" rx=".8"/><rect x="31.5" y="31.5" width="12.5" height="2.2"/><rect x="31.5" y="36" width="12.5" height="2.2"/></g>
    <path d="M38 8l1.6 4.4L44 14l-4.4 1.6L38 20l-1.6-4.4L32 14l4.4-1.6z" fill="${C.sun}"/>
  `),
  // Devine mon dessin : une feuille, un chat dessiné au feutre, l'étincelle du devineur
  drawguess: svg(`
    <rect x="5" y="9" width="34" height="32" rx="3" fill="${C.cream}" transform="rotate(-5 22 25)"/>
    <path d="M14 19l1-7 5 5M30 19l-1-7-5 5" fill="none" stroke="${C.mango}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" transform="rotate(-5 22 25)"/>
    <circle cx="22" cy="25" r="9" fill="none" stroke="${C.mango}" stroke-width="2.6" transform="rotate(-5 22 25)"/>
    <circle cx="18.8" cy="24" r="1.4" fill="${C.ink}"/><circle cx="25" cy="23.4" r="1.4" fill="${C.ink}"/>
    <path d="M22 27.5l-1.4 1.4m1.4-1.4 1.6 1.2M13 27l5 .2m8-.8 5-.6" stroke="${C.ink}" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M38 4c1 5 2.8 7 8 9-5.2 2-7 4-8 9-1-5-2.8-7-8-9 5.2-2 7-4 8-9z" fill="${C.sun}"/>
    <path d="M34 44l3-9 10-10 4 4-10 10z" fill="${C.coral}" transform="translate(-8 -2)"/>
  `),
  // L'Animal qui répète : le cochon qui parle, bouche ouverte, ses ondes
  parrot: svg(`
    <path d="M9.5 17 12 6.5l8.5 6.5z" fill="${C.pink}"/>
    <path d="M34.5 17 32 6.5l-8.5 6.5z" fill="${C.pink}"/>
    <circle cx="22" cy="26" r="15" fill="${C.pink}"/>
    <circle cx="16.5" cy="21.5" r="2.3" fill="${C.ink}"/>
    <circle cx="27.5" cy="21.5" r="2.3" fill="${C.ink}"/>
    <ellipse cx="22" cy="28" rx="6.2" ry="4.4" fill="${C.coral}"/>
    <circle cx="19.8" cy="28" r="1.2" fill="${C.ink}"/>
    <circle cx="24.2" cy="28" r="1.2" fill="${C.ink}"/>
    <path d="M16.5 34.2q5.5 6.2 11 0z" fill="${C.ink}"/>
    <path d="M19.5 36.6q2.5 1.4 5 0" fill="none" stroke="${C.coralDark}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M39.5 20.5a8 8 0 0 1 0 11" fill="none" stroke="${C.sky}" stroke-width="3" stroke-linecap="round"/>
    <path d="M43.5 16.5a14 14 0 0 1 0 19" fill="none" stroke="${C.sky}" stroke-width="3" stroke-linecap="round"/>
  `),
  pinball: svg(`
    <path d="M8 45V19a16 16 0 0 1 32 0v26z" fill="${C.woodDark}"/>
    <path d="M11.5 43V19.5a12.5 12.5 0 0 1 25 0V43z" fill="${C.wood}"/>
    <circle cx="19" cy="18" r="5" fill="${C.meadow}"/>
    <circle cx="19" cy="18" r="2.4" fill="${C.cream}"/>
    <circle cx="30" cy="22" r="5" fill="${C.pink}"/>
    <circle cx="30" cy="22" r="2.4" fill="${C.cream}"/>
    <rect x="12.5" y="34" width="11" height="4.6" rx="2.3" transform="rotate(24 12.5 36.3)" fill="${C.coral}"/>
    <rect x="13.4" y="34.8" width="9" height="3" rx="1.5" transform="rotate(24 12.5 36.3)" fill="${C.cream}"/>
    <rect x="24.5" y="38.5" width="11" height="4.6" rx="2.3" transform="rotate(-24 35.5 36.3)" fill="${C.coral}"/>
    <rect x="25.6" y="39.3" width="9" height="3" rx="1.5" transform="rotate(-24 35.5 36.3)" fill="${C.cream}"/>
    <circle cx="24" cy="30" r="3.6" fill="${C.iceDark}"/>
    <circle cx="23.4" cy="29.4" r="3" fill="${C.white}"/>`),

  /* Les Aiguillages : un rail en bois qui bifurque, une flèche dorée et une petite locomotive rouge */
  aiguillages: svg(`
    <rect x="4" y="6" width="40" height="36" rx="8" fill="${C.meadow}"/>
    <path d="M4 26h16l16-12M20 26l16 11" fill="none" stroke="${C.wood}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M4 26h16l16-12M20 26l16 11" fill="none" stroke="${C.woodDark}" stroke-width="2" stroke-dasharray="3 3"/>
    <circle cx="20" cy="26" r="5.5" fill="${C.sun}" stroke="${C.mangoDark}" stroke-width="1.8"/>
    <path d="M18 27l5-4" stroke="${C.ink}" stroke-width="2.2" stroke-linecap="round"/>
    <rect x="7" y="18" width="11" height="8" rx="2" fill="${C.coral}"/>
    <rect x="12" y="14" width="6" height="6" rx="1.5" fill="${C.coralDark}"/>
    <circle cx="10" cy="27" r="2.2" fill="${C.ink}"/><circle cx="16" cy="27" r="2.2" fill="${C.ink}"/>`),

  /* ---------- Apprendre ---------- */
  clock: svg(`
    <circle cx="24" cy="24" r="17" fill="${C.cream}"/>
    <circle cx="24" cy="24" r="17" fill="none" stroke="${C.mango}" stroke-width="3.4"/>
    <path d="M24 13v11l8 5" stroke="${C.ink}" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="24" cy="24" r="2.2" fill="${C.coral}"/>`),

  /* Le Potager : la table en grille claire, un rectangle de trois rangées
     planté (une plante par rangée, comme dans le jeu) et le résultat en
     pastille corail dans son coin */
  potager: svg(`
    <rect x="5" y="5" width="38" height="38" rx="8" fill="${C.white}"/>
    ${[0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => `<rect x="${8.5 + j * 8}" y="${8.5 + i * 8}" width="7" height="7" rx="2" fill="${C.cream}"/>`).join('')).join('')}
    ${[[C.coral, 0], [C.sun, 1], [C.lilac, 2]].map(([col, i]) => [0, 1, 2].map(j => {
      const x = 12 + j * 8, y = 12 + Number(i) * 8
      return `<ellipse cx="${x}" cy="${y + 2.4}" rx="2.8" ry="1.2" fill="${C.woodDark}"/><rect x="${x - 0.5}" y="${y - 1}" width="1" height="3.2" fill="${C.meadowDark}"/><circle cx="${x}" cy="${y - 1.4}" r="2.1" fill="${col}"/>`
    }).join('')).join('')}
    <rect x="23" y="23" width="13" height="13" rx="4" fill="${C.coralDark}"/>
    <rect x="23" y="23" width="13" height="10.5" rx="4" fill="${C.coral}"/>`),

  market: svg(`
    <ellipse cx="17" cy="34" rx="12" ry="5" fill="${C.mangoDark}"/>
    <rect x="5" y="26" width="24" height="8" fill="${C.mangoDark}"/>
    <ellipse cx="17" cy="26" rx="12" ry="5" fill="${C.sun}"/>
    <ellipse cx="17" cy="26" rx="7" ry="2.8" fill="${C.mango}"/>
    <path d="M30 6h11v11L27 31 16 20z" fill="${C.coral}"/>
    <circle cx="36" cy="12" r="2.6" fill="${C.cream}"/>`),

  intrus: svg(`
    <circle cx="13" cy="17" r="6.5" fill="${C.sky}"/>
    <circle cx="30" cy="15" r="6.5" fill="${C.sky}"/>
    <circle cx="16" cy="33" r="6.5" fill="${C.sky}"/>
    <path d="M33 25l7 12H26z" fill="${C.coral}"/>
    <circle cx="33" cy="32" r="11" fill="none" stroke="${C.mango}" stroke-width="2.6"/>`),

  geo: svg(`
    <circle cx="24" cy="24" r="17" fill="${C.sky}"/>
    <path d="M11 18c5 3 9 2 12 5s-1 6 1 9 6 1 9-2" stroke="${C.meadow}" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M24 7c5 5 5 29 0 34M7 24h34" stroke="${C.white}" stroke-width="1.8" fill="none" opacity=".55"/>`),

  space: svg(`
    <path d="M24 6c6 5 9 12 9 20l-4 7H19l-4-7c0-8 3-15 9-20z" fill="${C.cream}"/>
    <circle cx="24" cy="21" r="4.5" fill="${C.sky}"/>
    <path d="M15 27l-6 7h7zM33 27l6 7h-7z" fill="${C.coral}"/>
    <path d="M20 33h8l-4 8z" fill="${C.mango}"/>
    <circle cx="9" cy="12" r="2" fill="${C.sun}"/>
    <circle cx="40" cy="17" r="1.6" fill="${C.sun}"/>`),

  patterns: svg(`
    <circle cx="12" cy="17" r="6" fill="${C.coral}"/>
    <rect x="21" y="11" width="12" height="12" rx="3" fill="${C.sky}"/>
    <circle cx="12" cy="34" r="6" fill="${C.coral}"/>
    <rect x="21" y="28" width="12" height="12" rx="3" fill="${C.cream}"/>
    <path d="M39 30v3M39 36v.1" stroke="${C.mango}" stroke-width="4" stroke-linecap="round"/>`),

  /* Le Tracteur : le tracteur rouge sur le damier du pré, une flèche devant
     lui, la vache qui attend au bout. */
  tracteur: svg(`
    <rect x="3" y="5" width="42" height="38" rx="6" fill="${C.meadow}"/>
    <path d="M3 18h42M3 31h42M17 5v38M31 5v38" stroke="${C.meadowDark}" stroke-width="1.6"/>
    <rect x="31" y="5" width="14" height="13" fill="${C.leaf}" opacity=".7"/>
    <circle cx="38" cy="11.5" r="4.6" fill="${C.white}"/><circle cx="36.4" cy="10.4" r="1.6" fill="${C.ink}"/><ellipse cx="38.6" cy="13.6" rx="2.6" ry="1.6" fill="${C.pink}"/>
    <path d="M24 23l5-5 5 5h-3v5h-4v-5z" fill="${C.white}"/>
    <rect x="8" y="29" width="13" height="8" rx="2" fill="${C.coral}"/>
    <rect x="15" y="24" width="7" height="7" rx="1.5" fill="${C.coralDark}"/><rect x="16.4" y="25.4" width="4.2" height="3.4" rx="1" fill="${C.ice}"/>
    <circle cx="11" cy="38" r="4.2" fill="${C.ink}"/><circle cx="11" cy="38" r="1.7" fill="${C.sun}"/>
    <circle cx="21.5" cy="39" r="3" fill="${C.ink}"/><circle cx="21.5" cy="39" r="1.2" fill="${C.sun}"/>`),

  /* Le Géoplan : la plaque à picots, une maison tendue en élastiques de couleur. */
  /* Un pion clair sur son échiquier : deux rangées de cases, le pion devant. */
  echecs: svg(`
    <rect x="5" y="27" width="38" height="16" rx="4" fill="${C.woodDark}"/>
    ${[0, 1, 2, 3].map(i => `<rect x="${7 + i * 8.5}" y="${i % 2 ? 35 : 29}" width="8.5" height="6" fill="${C.cream}"/>`).join('')}
    ${[0, 1, 2, 3].map(i => `<rect x="${7 + i * 8.5}" y="${i % 2 ? 29 : 35}" width="8.5" height="6" fill="${C.wood}"/>`).join('')}
    <circle cx="24" cy="12" r="6.5" fill="${C.cream}"/>
    <path d="M17 20h14l-3 3 4 12H16l4-12z" fill="${C.cream}"/>
    <path d="M24 5.5a6.5 6.5 0 0 1 0 13zM24 20h7l-3 3 4 12h-8z" fill="${C.mango}" opacity=".45"/>
    <rect x="13" y="34" width="22" height="5" rx="2.5" fill="${C.mangoDark}"/>`),

  geoplan: svg(`
    <rect x="4" y="6" width="40" height="38" rx="6" fill="${C.iceDark}"/>
    <rect x="4" y="5" width="40" height="37" rx="6" fill="${C.ice}"/>
    ${[11, 19, 27, 35].map(y => [11, 19, 27, 37].map(x => `<circle cx="${x}" cy="${y}" r="1.6" fill="${C.skyDark}"/>`).join('')).join('')}
    <path d="M11 35V19h26v16z" fill="none" stroke="${C.coral}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M11 19l13-10 13 10" fill="none" stroke="${C.mango}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M19 35v-8h8v8" fill="none" stroke="${C.meadowDark}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="24" cy="9" r="2" fill="${C.skyDark}"/>`),
  /* L'Atelier des Couleurs : un bécher rempli de peinture verte et trois gouttes primaires au-dessus */
  couleurs: svg(`
    <circle cx="15" cy="11" r="4.2" fill="${C.coral}"/>
    <circle cx="24" cy="8.5" r="4.2" fill="${C.sun}"/>
    <circle cx="33" cy="11" r="4.2" fill="${C.sky}"/>
    <path d="M14 19h20l3 18a5 5 0 0 1-5 5H16a5 5 0 0 1-5-5z" fill="${C.ice}" stroke="${C.skyDark}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M13 28h22l1.6 9a4 4 0 0 1-4 4H15.4a4 4 0 0 1-4-4z" fill="${C.meadow}"/>
    <ellipse cx="24" cy="28" rx="10.8" ry="2.6" fill="${C.leaf}"/>
    <rect x="12" y="17" width="24" height="3.2" rx="1.6" fill="${C.white}"/>`),
  // Le Tri des déchets : le bac jaune, couvercle entrouvert, une bouteille qui y entre
  tri: svg(`
    <ellipse cx="24" cy="44.5" rx="15" ry="2.5" fill="${C.ink}" opacity=".12"/>
    <path d="M11.5 19h25l-2.6 22.5H14.1z" fill="${C.mangoDark}"/>
    <path d="M11.5 19h22.4l-2.4 22.5H14.1z" fill="${C.sun}"/>
    <circle cx="16.5" cy="42.5" r="3" fill="${C.ink}"/><circle cx="31.5" cy="42.5" r="3" fill="${C.ink}"/>
    <rect x="9" y="12.5" width="28" height="5.5" rx="2.4" fill="${C.mango}" transform="rotate(-14 9 18)"/>
    <circle cx="23.5" cy="30" r="6.6" fill="${C.white}"/>
    <rect x="20.6" y="26.4" width="5.8" height="8.6" rx="2.2" fill="${C.sky}"/><rect x="22.1" y="24.4" width="2.8" height="2.6" rx="1" fill="${C.skyDark}"/>
    <g transform="rotate(32 33 9)"><rect x="29.5" y="4" width="7" height="12" rx="2.8" fill="${C.meadow}"/><rect x="31.3" y="1.6" width="3.4" height="3" rx="1" fill="${C.meadowDark}"/></g>`),

  /* Une plaque à picots vue de dessus : un cœur en perles à repasser, la
     moitié gauche posée, la droite en cours, l'axe lumineux entre les deux. */
  mirror: svg(`
    <rect x="4" y="7" width="40" height="38" rx="6" fill="${C.iceDark}"/>
    <rect x="4" y="6" width="40" height="37" rx="6" fill="${C.ice}"/>
    <circle cx="21" cy="12" r="1.1" fill="${C.iceDark}"/><circle cx="27" cy="12" r="1.1" fill="${C.iceDark}"/><circle cx="39" cy="12" r="1.1" fill="${C.iceDark}"/><circle cx="39" cy="18" r="1.1" fill="${C.iceDark}"/><circle cx="33" cy="24" r="1.1" fill="${C.iceDark}"/><circle cx="39" cy="24" r="1.1" fill="${C.iceDark}"/><circle cx="9" cy="30" r="1.1" fill="${C.iceDark}"/><circle cx="33" cy="30" r="1.1" fill="${C.iceDark}"/><circle cx="39" cy="30" r="1.1" fill="${C.iceDark}"/><circle cx="9" cy="36" r="1.1" fill="${C.iceDark}"/><circle cx="15" cy="36" r="1.1" fill="${C.iceDark}"/><circle cx="27" cy="36" r="1.1" fill="${C.iceDark}"/><circle cx="33" cy="36" r="1.1" fill="${C.iceDark}"/><circle cx="39" cy="36" r="1.1" fill="${C.iceDark}"/><circle cx="9" cy="42" r="1.1" fill="${C.iceDark}"/><circle cx="15" cy="42" r="1.1" fill="${C.iceDark}"/><circle cx="21" cy="42" r="1.1" fill="${C.iceDark}"/><circle cx="27" cy="42" r="1.1" fill="${C.iceDark}"/><circle cx="33" cy="42" r="1.1" fill="${C.iceDark}"/><circle cx="39" cy="42" r="1.1" fill="${C.iceDark}"/>
    <circle cx="9" cy="12" r="2.9" fill="${C.coral}"/><circle cx="9" cy="12" r="1" fill="${C.cream}"/><circle cx="15" cy="12" r="2.9" fill="${C.coral}"/><circle cx="15" cy="12" r="1" fill="${C.cream}"/><circle cx="33" cy="12" r="2.9" fill="${C.coral}"/><circle cx="33" cy="12" r="1" fill="${C.cream}"/><circle cx="9" cy="18" r="2.9" fill="${C.coral}"/><circle cx="9" cy="18" r="1" fill="${C.cream}"/><circle cx="15" cy="18" r="2.9" fill="${C.coral}"/><circle cx="15" cy="18" r="1" fill="${C.cream}"/><circle cx="21" cy="18" r="2.9" fill="${C.coral}"/><circle cx="21" cy="18" r="1" fill="${C.cream}"/><circle cx="27" cy="18" r="2.9" fill="${C.coral}"/><circle cx="27" cy="18" r="1" fill="${C.cream}"/><circle cx="33" cy="18" r="2.9" fill="${C.coral}"/><circle cx="33" cy="18" r="1" fill="${C.cream}"/><circle cx="9" cy="24" r="2.9" fill="${C.coral}"/><circle cx="9" cy="24" r="1" fill="${C.cream}"/><circle cx="15" cy="24" r="2.9" fill="${C.coral}"/><circle cx="15" cy="24" r="1" fill="${C.cream}"/><circle cx="21" cy="24" r="2.9" fill="${C.coral}"/><circle cx="21" cy="24" r="1" fill="${C.cream}"/><circle cx="27" cy="24" r="2.9" fill="${C.coral}"/><circle cx="27" cy="24" r="1" fill="${C.cream}"/><circle cx="15" cy="30" r="2.9" fill="${C.coral}"/><circle cx="15" cy="30" r="1" fill="${C.cream}"/><circle cx="21" cy="30" r="2.9" fill="${C.coral}"/><circle cx="21" cy="30" r="1" fill="${C.cream}"/><circle cx="27" cy="30" r="2.9" fill="${C.coral}"/><circle cx="27" cy="30" r="1" fill="${C.cream}"/><circle cx="21" cy="36" r="2.9" fill="${C.coral}"/><circle cx="21" cy="36" r="1" fill="${C.cream}"/>
    <rect x="23" y="4" width="2.4" height="41" rx="1.2" fill="${C.sun}"/>`),

  letters: svg(`
    <rect x="5" y="13" width="20" height="22" rx="4" fill="${C.cream}"/>
    <rect x="26" y="16" width="17" height="19" rx="4" fill="${C.meadow}"/>
    <path d="M11 30l4-12 4 12M12.5 26h5" stroke="${C.coral}" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M31 30V20h4a3 3 0 0 1 0 6h-4h4.4a3 3 0 0 1 0 6z" fill="${C.cream}"/>`),

  /* Une enveloppe et son tampon : le point d'exclamation dépasse du rabat. */
  sentences: svg(`
    <rect x="4" y="12" width="34" height="25" rx="3" fill="${C.cream}"/>
    <path d="M4 15l17 12 17-12v-1a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" fill="${C.meadow}"/>
    <path d="M4 37l13-11 4 3 4-3 13 11z" fill="${C.meadowDark}" opacity=".45"/>
    <rect x="27" y="6" width="18" height="18" rx="3" fill="${C.coralDark}"/>
    <rect x="27" y="4" width="18" height="18" rx="3" fill="${C.coral}"/>
    <rect x="34" y="7.5" width="4" height="8" rx="2" fill="${C.white}"/>
    <circle cx="36" cy="18.5" r="2.1" fill="${C.white}"/>`),

  /* ---------- Créer ---------- */
  dressup: svg(`
    <path d="M19 7h10l7 5-4 5-2-1.6V22l6 18a30 30 0 0 1-24 0l6-18v-6.6L16 17l-4-5z" fill="${C.coral}"/>
    <path d="M18 22h12l1.6 5H16.4z" fill="${C.coralDark}" opacity=".55"/>
    <circle cx="24" cy="13" r="1.7" fill="${C.cream}"/>
    <circle cx="24" cy="19" r="1.7" fill="${C.cream}"/>`),

  // Un collier de perles, un cœur en pendentif
  bijoux: svg(`
    <path d="M8 8c0 18 7 26 16 26s16-8 16-26" fill="none" stroke="${C.mango}" stroke-width="3" stroke-linecap="round"/>
    ${([[9.5, 15, C.cream], [11.5, 21.5, C.lilac], [15, 27, C.cream], [19.5, 31, C.pink], [28.5, 31, C.pink], [33, 27, C.cream], [36.5, 21.5, C.lilac], [38.5, 15, C.cream]] as [number, number, string][])
      .map(([x, y, f]) => `<circle cx="${x}" cy="${y}" r="3.6" fill="${f}"/>`).join('')}
    <path d="M24 44c-6-4.2-8.5-7-8.5-10.2a4.2 4.2 0 0 1 8.5-1.6 4.2 4.2 0 0 1 8.5 1.6c0 3.2-2.5 6-8.5 10.2z" fill="${C.coral}"/>
    <path d="M18.6 33.4a2.2 2.2 0 0 1 3.4-1" fill="none" stroke="${C.white}" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`),

  piano: svg(`
    <rect x="6" y="12" width="36" height="26" rx="4" fill="${C.cream}"/>
    <path d="M15 12v26M24 12v26M33 12v26" stroke="${C.woodDark}" stroke-width="1.6"/>
    <rect x="11" y="12" width="6" height="15" rx="2" fill="${C.ink}"/>
    <rect x="21" y="12" width="6" height="15" rx="2" fill="${C.ink}"/>
    <rect x="30" y="12" width="6" height="15" rx="2" fill="${C.ink}"/>
    <rect x="6" y="8" width="36" height="5" rx="2.5" fill="${C.coral}"/>`),

  fireworks: svg(`
    <circle cx="24" cy="24" r="3.4" fill="${C.sun}"/>
    <path d="M24 6v8M24 34v8M6 24h8M34 24h8M11 11l6 6M31 31l6 6M37 11l-6 6M17 31l-6 6"
      stroke="${C.coral}" stroke-width="3.4" stroke-linecap="round"/>
    <circle cx="24" cy="8" r="2.2" fill="${C.mango}"/>
    <circle cx="8" cy="24" r="2.2" fill="${C.lilac}"/>
    <circle cx="40" cy="24" r="2.2" fill="${C.sky}"/>
    <circle cx="24" cy="40" r="2.2" fill="${C.meadow}"/>`),

  coloring: svg(`
    <path d="M30 6l12 12-16 16-12-12z" fill="${C.mango}"/>
    <path d="M30 6l12 12-8 8-12-12z" fill="${C.sun}"/>
    <path d="M14 22l12 12-9 5-8-8z" fill="${C.cream}"/>
    <path d="M9 31l8 8-9 3z" fill="${C.ink}"/>
    <circle cx="38" cy="38" r="4.5" fill="${C.coral}"/>
    <circle cx="29" cy="42" r="3" fill="${C.sky}"/>`),

  pizza: svg(`
    <path d="M24 5c10 0 19 8 19 19 0 13-9 19-19 19S5 37 5 24C5 13 14 5 24 5z" fill="${C.wood}"/>
    <path d="M24 10c8 0 14 6 14 14 0 10-6 14-14 14s-14-4-14-14c0-8 6-14 14-14z" fill="${C.sun}"/>
    <circle cx="19" cy="20" r="3" fill="${C.coralDark}"/>
    <circle cx="30" cy="24" r="3" fill="${C.coralDark}"/>
    <circle cx="22" cy="31" r="3" fill="${C.coralDark}"/>
    <circle cx="31" cy="15" r="2.2" fill="${C.meadow}"/>
    <circle cx="15" cy="28" r="2.2" fill="${C.meadow}"/>`),

  /* 1, 2, 3… Soleil ! (27/10) : l'épouvantail de dos, bras en croix, son chapeau de paille ;
     devant, le chemin et le chat qui s'est figé */
  soleil: svg(`
    <circle cx="38" cy="10" r="6" fill="${C.sun}"/>
    <path d="M22 44 26 26h-4z" fill="${C.wood}" opacity=".55"/>
    <rect x="22.6" y="14" width="2.8" height="22" rx="1.2" fill="${C.woodDark}"/>
    <rect x="9" y="17" width="30" height="3" rx="1.5" fill="${C.woodDark}"/>
    <path d="M15 16.5h18l-1.5 11h-15z" fill="${C.coral}"/>
    <path d="M24 16.5h9l-1.5 11H24z" fill="${C.coralDark}"/>
    <path d="M9 18.5 5.5 16v5zM39 18.5l3.5-2.5v5z" fill="${C.sun}"/>
    <circle cx="24" cy="11.5" r="4.4" fill="${C.cream}"/>
    <ellipse cx="24" cy="7.6" rx="8" ry="2" fill="${C.sun}"/>
    <path d="M19.5 7.6c0-4 2-5.6 4.5-5.6s4.5 1.6 4.5 5.6z" fill="${C.sun}"/>
    <rect x="19.6" y="5.6" width="8.8" height="1.6" fill="${C.coralDark}"/>
    <path d="M14 46c0-6 3.5-9.5 7-9.5s7 3.5 7 9.5z" fill="${C.mango}"/>
    <path d="M15.4 38.4 14.6 34l3.4 2.6zM26.6 38.4l.8-4.4-3.4 2.6z" fill="${C.mango}"/>
    <path d="M28 44c4 0 5-3 3.5-5" fill="none" stroke="${C.mangoDark}" stroke-width="2.4" stroke-linecap="round"/>`),

  /* Le Jeu des différences (27/10) : deux petites fermes rondes côte à côte, une grange
     rouge et une grange bleue — et le cercle doré autour de celle qui change */
  differences: svg(`
    <ellipse cx="13" cy="33" rx="11" ry="7" fill="${C.meadowDark}"/>
    <ellipse cx="13" cy="31" rx="11" ry="7" fill="${C.meadow}"/>
    <path d="M7 31v-7l6-5 6 5v7z" fill="${C.coral}"/>
    <path d="M5.6 24.6 13 18.4l7.4 6.2" fill="none" stroke="${C.coralDark}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="11" y="26" width="4" height="5" fill="${C.cream}"/>
    <ellipse cx="35" cy="33" rx="11" ry="7" fill="${C.meadowDark}"/>
    <ellipse cx="35" cy="31" rx="11" ry="7" fill="${C.meadow}"/>
    <path d="M29 31v-7l6-5 6 5v7z" fill="${C.sky}"/>
    <path d="M27.6 24.6 35 18.4l7.4 6.2" fill="none" stroke="${C.skyDark}" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="33" y="26" width="4" height="5" fill="${C.cream}"/>
    <circle cx="35" cy="25" r="11" fill="none" stroke="${C.sun}" stroke-width="3"/>
    <circle cx="35" cy="25" r="11" fill="none" stroke="${C.white}" stroke-width="1" stroke-dasharray="2 3" opacity=".8"/>`),

  /* Le Labyrinthe à bille (27/10) : le plateau de bois incliné, ses murets, un trou cerclé
     de métal, le trou doré, la bille d'acier qui brille */
  bille: svg(`
    <path d="M6 12 42 8l2 30-40 4z" fill="${C.woodDark}"/>
    <path d="M9 14.5 39.5 11l1.6 24.6L7 39z" fill="${C.wood}"/>
    <path d="M18 13.6 18.6 27M18.6 27 30 25.8M30 25.8l.3-13.7M24 38.2l-.4-6.6" stroke="${C.woodDark}" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="13" cy="31.5" r="3.6" fill="${C.ink}"/>
    <circle cx="13" cy="31.5" r="3.6" fill="none" stroke="#B9C2CB" stroke-width="1.4"/>
    <circle cx="35" cy="31" r="3.8" fill="${C.mangoDark}"/>
    <circle cx="35" cy="31" r="3.8" fill="none" stroke="${C.sun}" stroke-width="1.6"/>
    <circle cx="24" cy="19.5" r="4.6" fill="#AEB8C2"/>
    <circle cx="24" cy="19.5" r="4.6" fill="none" stroke="#6E7882" stroke-width="1"/>
    <circle cx="22.4" cy="17.8" r="1.6" fill="${C.white}"/>`),

  /* Le Pont du tracteur (5/12) : deux berges, la rivière, un pont de planches
     en triangles, le petit tracteur rouge dessus, son godet plein de foin */
  pont: svg(`
    <path d="M2 24h9.5l1 22H2zM46 24h-9.5l-1 22H46z" fill="#8A5A34"/>
    <path d="M2 22h10v3H2zM36 22h10v3H36z" fill="${C.meadowDark}"/>
    <rect x="12" y="37" width="24" height="9" fill="${C.sky}"/>
    <path d="M13 39.5h22" stroke="${C.white}" stroke-width="1.4" stroke-linecap="round" opacity=".8"/>
    <path d="M12.5 26 18 33.5 24 26l6 7.5 5.5-7.5M18 33.5h12" fill="none" stroke="${C.woodDark}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="10" y="22.4" width="28" height="3.6" rx="1" fill="${C.wood}"/>
    <circle cx="18" cy="33.5" r="1.4" fill="#4A4F57"/><circle cx="30" cy="33.5" r="1.4" fill="#4A4F57"/>
    <rect x="15" y="9" width="6.5" height="7" rx="1" fill="${C.coralDark}"/>
    <rect x="16.2" y="10.3" width="4" height="3.4" rx=".6" fill="${C.ice}"/>
    <rect x="15" y="14.5" width="13" height="5" rx="1.6" fill="${C.coral}"/>
    <path d="M27 15.5l4.5 2" stroke="${C.mangoDark}" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M30.5 14.5h5l-.8 5.2h-4.2z" fill="${C.mango}"/>
    <path d="M31 14.6c.8-1.6 3.4-1.8 4.3 0z" fill="${C.sun}"/>
    <circle cx="18" cy="19.2" r="3.3" fill="${C.ink}"/><circle cx="18" cy="19.2" r="1.3" fill="${C.sun}"/>
    <circle cx="26.2" cy="20.4" r="2.1" fill="${C.ink}"/><circle cx="26.2" cy="20.4" r=".8" fill="${C.sun}"/>`),
  /* Le Mikado (5/12) : le tas de baguettes peintes, pointues, deux bagues blanches ;
     la dorée à spirale bleu nuit posée dessus */
  mikado: svg(`
    <ellipse cx="24" cy="41" rx="19" ry="3.6" fill="${C.ink}" opacity=".14"/>
    ${baguette(5, 37, 41, 13, '#D2442F')}
    ${baguette(7, 14, 43, 35, '#2F6FC4')}
    ${baguette(3, 27, 45, 25, '#3A9A52')}
    ${baguette(17, 5, 29, 44, '#E8A61C')}
    ${baguette(9, 43, 38, 6, '#C99A22', true)}`)
}

/** Une baguette de Mikado de (x1, y1) à (x2, y2) : pointue aux deux bouts,
    deux bagues blanches, ou la spirale bleu nuit de la dorée. */
function baguette(x1: number, y1: number, x2: number, y2: number, col: string, doree = false): string {
  const l = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / l, uy = (y2 - y1) / l, nx = -uy, ny = ux
  const r = 1.7, tip = 4
  const at = (t: number, s: number) => `${(x1 + ux * t + nx * s).toFixed(1)} ${(y1 + uy * t + ny * s).toFixed(1)}`
  const corps = `<path d="M${at(0, 0)}L${at(tip, r)}L${at(l - tip, r)}L${at(l, 0)}L${at(l - tip, -r)}L${at(tip, -r)}z" fill="${col}"/>`
  const trait = (t: number, c: string, w: number, pente = 0) =>
    `<path d="M${at(t - pente, r)}L${at(t + pente, -r)}" stroke="${c}" stroke-width="${w}"/>`
  if (doree) {
    let s = ''
    for (let t = tip + 2; t < l - tip - 1; t += 4) s += trait(t, '#1B2C66', 1.3, 1.2)
    return corps + s
  }
  return corps + trait(l * 0.18, C.white, 2) + trait(l * 0.82, C.white, 2)
}

/** Les trois univers de l'accueil, dessinés eux aussi. */
/** La boîte aux lettres de l'accueil (le Courrier, 7/12) : son poteau, sa boîte
    ronde, sa porte, et le drapeau levé quand une lettre l'attend. */
export const boiteBadge = (leve: boolean) => svg(`
  <rect x="22" y="30" width="5" height="16" rx="1.5" fill="#8A5A3C"/>
  <path d="M6 20a9 9 0 0 1 18 0v13H6z" fill="${C.coralDark}"/>
  <path d="M15 11h17a10 10 0 0 1 10 10v12H24V20a9 9 0 0 0-9-9z" fill="${C.coral}"/>
  <rect x="9" y="23" width="12" height="3" rx="1.5" fill="#7A2620" opacity=".5"/>
  ${leve
    ? `<rect x="37" y="5" width="3" height="17" rx="1.5" fill="${C.mangoDark}"/><path d="M40 5h7l-2.4 3.8L47 12.6h-7z" fill="${C.sun}"/>`
    : `<rect x="34" y="23" width="12" height="3" rx="1.5" fill="${C.mangoDark}"/>`}`)

export const WORLD_BADGE: Record<string, string> = {
  jouer: svg(`<path d="M27 4 10 27h11l-3 17 20-24H27z" fill="${C.mango}"/>`),
  apprendre: svg(`
    <path d="M6 10c6-3 12-3 18 1v30c-6-4-12-4-18-1z" fill="${C.sky}"/>
    <path d="M42 10c-6-3-12-3-18 1v30c6-4 12-4 18-1z" fill="${C.skyDark}"/>`),
  creer: svg(`
    <path d="M24 6c10 0 18 7 18 15 0 6-5 8-9 8h-4c-3 0-5 2-5 4 0 3 2 3 2 6 0 2-2 3-4 3-9 0-16-8-16-18S14 6 24 6z" fill="${C.cream}"/>
    <circle cx="16" cy="17" r="3" fill="${C.coral}"/>
    <circle cx="26" cy="13" r="3" fill="${C.mango}"/>
    <circle cx="34" cy="20" r="3" fill="${C.sky}"/>
    <circle cx="15" cy="27" r="3" fill="${C.meadow}"/>`)
}
