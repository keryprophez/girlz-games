/* @version 2026-12-03 18:25 */
import type { GameContext, GameDef } from '../core/types'
import { sfx, preloadSfx, cry, preloadCries, type AnimalVoice } from '../core/sfx'
import { tone } from '../core/audio'
import { confetti } from '../core/fx'
import { critterPortraits } from '../core/portraits'
import { FARM, type CritterKind } from '../core/critters'
import { comeBack, recall, type Item, type Recall } from '../core/facts'
import { visible, handNow } from '../core/hand'
import {
  cutChoices, fractionSpeech, isEqualFraction, neededSlices, poolFor, ROUNDS, starsFor,
  type Food, type FractionQ
} from '../core/fractions'

/* 🥧 LE GOÛTER À PARTAGER (Apprendre) — les fractions par le geste !
   - Partage (Fleur, Éclair) : des animaux de la ferme s'assoient autour de la
     table ; on choisit la découpe (ou on tranche au doigt !) pour faire autant
     de parts égales que d'amis, puis chaque part file dans une assiette.
   - Fractions & équivalences (Fleur, Éclair, Flamme) : une carte montre la
     fraction en grand et la voix dit uniquement son nom (« trois quarts ! »,
     « un demi ! ») ; on touche les parts à servir sur le plat (un second
     toucher la remet), puis la coche verte valide.
   Aucune lecture requise, aucune sanction (règle 2). La mémoire (`recall('gouter')`)
   ramène une manche ratée trois questions plus loin. */

const CRY_OF: Partial<Record<CritterKind, AnimalVoice>> = {
  cow: 'vache', pig: 'cochon', chick: 'poule', duck: 'canard', sheep: 'mouton', horse: 'cheval', cat: 'chat', dog: 'chien'
}
const FRIENDS: CritterKind[] = ['rabbit', 'chick', 'cat', 'duck', 'pig', 'sheep', 'cow', 'dog']

interface State {
  ctx: GameContext
  root: HTMLElement
  running: boolean
  memo: Recall
  queue: Item<FractionQ>[]
  round: number
  misses: number
  rmiss: number
  /** Nombre de parts actuellement découpées (1 = entier pas encore coupé en mode `partage`). */
  cuts: number
  /** Indices des parts sélectionnées / servies. */
  picked: Set<number>
  /** Portraits 3D rendus des animaux. */
  portraits: Record<string, string>
  /** Animaux assis autour de cette manche. */
  guests: CritterKind[]
  busy: boolean
  canvas: HTMLCanvasElement
  g: CanvasRenderingContext2D
  slash: { pts: { x: number; y: number }[]; t: number } | null
  raf: number
}

let me_: State | null = null

/* ---------- Dessin HD du plat (tarte, pizza, tablette de chocolat) ---------- */

function drawFood(me: State) {
  const cv = me.canvas, g = me.g
  const W = cv.width, H = cv.height
  g.clearRect(0, 0, W, H)
  const q = me.queue[me.round]?.fact
  if (!q) return
  const cx = W / 2, cy = H / 2
  const R = Math.min(W, H) * 0.39
  const cuts = me.cuts

  if (q.food === 'chocolat') {
    const bw = R * 2.15, bh = R * 1.28
    const cols = cuts <= 2 ? cuts : cuts === 3 ? 3 : cuts / 2
    const rows = cuts <= 3 ? 1 : 2
    const cw = bw / cols, ch = bh / rows
    const x0 = cx - bw / 2, y0 = cy - bh / 2

    // Plateau bois clair
    g.save()
    g.shadowColor = 'rgba(69,54,42,.22)'; g.shadowBlur = 18; g.shadowOffsetY = 8
    g.fillStyle = '#F7EFE2'
    g.beginPath(); g.roundRect(x0 - 22, y0 - 22, bw + 44, bh + 44, 28); g.fill()
    g.restore()

    for (let i = 0; i < cuts; i++) {
      const col = i % cols, row = Math.floor(i / cols)
      const sel = me.picked.has(i)
      const ox = x0 + col * cw, oy = y0 + row * ch
      const lift = sel ? -12 : 0
      const pad = cuts > 1 ? 4 : 0
      g.save()
      g.translate(0, lift)
      g.shadowColor = sel ? 'rgba(94,201,123,.48)' : 'rgba(58,34,18,.28)'
      g.shadowBlur = sel ? 18 : 8
      g.shadowOffsetY = sel ? 10 : 4
      const grad = g.createLinearGradient(ox, oy, ox + cw, oy + ch)
      grad.addColorStop(0, sel ? '#7D4B2A' : '#6A3D20')
      grad.addColorStop(1, sel ? '#583016' : '#4A2711')
      g.fillStyle = grad
      g.beginPath(); g.roundRect(ox + pad, oy + pad, cw - pad * 2, ch - pad * 2, 12); g.fill()
      // Biseau intérieur façon vrai carré de chocolat
      g.shadowColor = 'transparent'
      g.strokeStyle = sel ? '#A8F0BC' : 'rgba(255,224,188,.26)'
      g.lineWidth = sel ? 4 : 2.5
      g.beginPath(); g.roundRect(ox + pad + 9, oy + pad + 9, cw - pad * 2 - 18, ch - pad * 2 - 18, 7); g.stroke()
      if (sel) {
        g.strokeStyle = '#48B86A'
        g.lineWidth = 4.5
        g.beginPath(); g.roundRect(ox + pad, oy + pad, cw - pad * 2, ch - pad * 2, 12); g.stroke()
      }
      g.restore()
    }
  } else {
    // Grande assiette ronde
    g.save()
    g.shadowColor = 'rgba(69,54,42,.2)'; g.shadowBlur = 22; g.shadowOffsetY = 9
    g.fillStyle = '#FFFDF9'
    g.beginPath(); g.arc(cx, cy, R + 22, 0, Math.PI * 2); g.fill()
    g.shadowColor = 'transparent'
    g.strokeStyle = '#E8DFD2'; g.lineWidth = 4
    g.beginPath(); g.arc(cx, cy, R + 10, 0, Math.PI * 2); g.stroke()
    g.restore()

    const step = (Math.PI * 2) / cuts
    for (let i = 0; i < cuts; i++) {
      const a0 = -Math.PI / 2 + i * step
      const a1 = a0 + step
      const mid = (a0 + a1) / 2
      const sel = me.picked.has(i)
      const shift = sel ? 16 : cuts > 1 ? 3.5 : 0
      const px = cx + Math.cos(mid) * shift, py = cy + Math.sin(mid) * shift

      g.save()
      g.translate(px, py)
      g.beginPath()
      if (cuts === 1) {
        g.arc(0, 0, R, 0, Math.PI * 2)
      } else {
        g.moveTo(0, 0)
        g.arc(0, 0, R, a0, a1)
        g.closePath()
      }
      g.save()
      g.shadowColor = sel ? 'rgba(72,184,106,.45)' : 'rgba(69,54,42,.18)'
      g.shadowBlur = sel ? 18 : 6
      g.fillStyle = q.food === 'tarte' ? '#E4A95B' : '#E2A451'
      g.fill()
      g.restore()

      g.clip()
      // Intérieur (crème & fraises pour tarte, tomate & fromage pour pizza)
      if (q.food === 'tarte') {
        g.fillStyle = '#FFF3C4'
        g.beginPath(); g.arc(0, 0, R * 0.87, 0, Math.PI * 2); g.fill()
        // Fraises illustrées sur la part
        const fr = cuts <= 2 ? 4 : cuts <= 4 ? 2 : 1
        for (let k = 0; k < fr; k++) {
          const ang = a0 + step * ((k + 0.5) / fr)
          const dist = R * (k % 2 ? 0.42 : 0.62)
          const fx = Math.cos(ang) * dist, fy = Math.sin(ang) * dist
          g.fillStyle = '#E84258'
          g.beginPath(); g.arc(fx, fy, R * 0.14, 0, Math.PI * 2); g.fill()
          g.fillStyle = '#FF8FA0'
          g.beginPath(); g.arc(fx - 4, fy - 4, R * 0.045, 0, Math.PI * 2); g.fill()
          g.fillStyle = '#48B86A'
          g.beginPath(); g.ellipse(fx, fy - R * 0.12, R * 0.07, R * 0.035, 0, 0, Math.PI * 2); g.fill()
        }
      } else {
        g.fillStyle = '#E6513C'
        g.beginPath(); g.arc(0, 0, R * 0.86, 0, Math.PI * 2); g.fill()
        g.fillStyle = '#FFE484'
        g.beginPath(); g.arc(0, 0, R * 0.78, 0, Math.PI * 2); g.fill()
        const tp = cuts <= 2 ? 4 : cuts <= 4 ? 2 : 1
        for (let k = 0; k < tp; k++) {
          const ang = a0 + step * ((k + 0.5) / tp)
          const dist = R * (k % 2 ? 0.36 : 0.58)
          const fx = Math.cos(ang) * dist, fy = Math.sin(ang) * dist
          g.fillStyle = '#D93B2B'
          g.beginPath(); g.arc(fx, fy, R * 0.12, 0, Math.PI * 2); g.fill()
          g.fillStyle = '#3E9E4E'
          g.beginPath(); g.ellipse(fx + R * 0.11, fy + 4, R * 0.08, R * 0.045, ang, 0, Math.PI * 2); g.fill()
        }
      }
      g.restore()

      // Contour de la part (doré ou vert vif si sélectionnée)
      g.save()
      g.translate(px, py)
      g.beginPath()
      if (cuts === 1) g.arc(0, 0, R, 0, Math.PI * 2)
      else { g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath() }
      g.strokeStyle = sel ? '#34B361' : 'rgba(130,82,36,.42)'
      g.lineWidth = sel ? 6 : 2.5
      g.stroke()
      g.restore()
    }
  }

  // Trait de couteau fugitif quand on coupe au doigt
  if (me.slash && me.slash.pts.length > 1) {
    g.save()
    g.strokeStyle = `rgba(255,255,255,${Math.max(0, me.slash.t * 2.4)})`
    g.lineWidth = 7
    g.lineCap = 'round'
    g.beginPath()
    me.slash.pts.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)))
    g.stroke()
    g.restore()
  }
}

/** Quelle part (0..cuts-1) est sous le point (x, y) du canvas ? −1 hors du plat. */
function hitSlice(me: State, x: number, y: number): number {
  const q = me.queue[me.round]?.fact
  if (!q) return -1
  const W = me.canvas.width, H = me.canvas.height
  const cx = W / 2, cy = H / 2
  const R = Math.min(W, H) * 0.39
  const cuts = me.cuts
  if (q.food === 'chocolat') {
    const bw = R * 2.15, bh = R * 1.28
    const x0 = cx - bw / 2, y0 = cy - bh / 2
    if (x < x0 || x > x0 + bw || y < y0 || y > y0 + bh) return -1
    const cols = cuts <= 2 ? cuts : cuts === 3 ? 3 : cuts / 2
    const rows = cuts <= 3 ? 1 : 2
    const col = Math.min(cols - 1, Math.floor((x - x0) / (bw / cols)))
    const row = Math.min(rows - 1, Math.floor((y - y0) / (bh / rows)))
    return row * cols + col
  }
  const dx = x - cx, dy = y - cy
  if (Math.hypot(dx, dy) > R + 20) return -1
  if (cuts === 1) return 0
  let ang = Math.atan2(dy, dx) + Math.PI / 2
  if (ang < 0) ang += Math.PI * 2
  return Math.min(cuts - 1, Math.floor(ang / ((Math.PI * 2) / cuts)))
}

/** Icône SVG d'un plat coupé en `n` parts (pour les boutons de découpe, zéro chiffre requis). */
function cutIconSVG(n: number, food: Food): string {
  if (food === 'chocolat') {
    const cols = n <= 3 ? n : n / 2, rows = n <= 3 ? 1 : 2
    const lines: string[] = []
    for (let c = 1; c < cols; c++) lines.push(`<line x1="${6 + c * 36 / cols}" y1="12" x2="${6 + c * 36 / cols}" y2="36"/>`)
    if (rows === 2) lines.push('<line x1="6" y1="24" x2="42" y2="24"/>')
    return `<svg viewBox="0 0 48 48" width="44" height="44"><rect x="6" y="12" width="36" height="24" rx="5" fill="#6A3D20" stroke="#452410" stroke-width="2"/><g stroke="#FFF3DF" stroke-width="2">${lines.join('')}</g></svg>`
  }
  const lines: string[] = []
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / n
    lines.push(`<line x1="24" y1="24" x2="${(24 + Math.cos(a) * 18).toFixed(1)}" y2="${(24 + Math.sin(a) * 18).toFixed(1)}"/>`)
  }
  return `<svg viewBox="0 0 48 48" width="44" height="44"><circle cx="24" cy="24" r="18" fill="#F2B863" stroke="#C98332" stroke-width="2"/><circle cx="24" cy="24" r="14" fill="${food === 'tarte' ? '#FFE8A8' : '#FFD86B'}"/><g stroke="#8F4C1E" stroke-width="2">${lines.join('')}</g></svg>`
}

function paintDots(me: State) {
  const el = me.root.querySelector<HTMLElement>('.gt-dots')!
  el.innerHTML = me.queue.map((_, i) => `<i class="sn-dot${i < me.round ? ' on' : ''}${i === me.round ? ' cur' : ''}"></i>`).join('')
}

function paintGuests(me: State) {
  const q = me.queue[me.round]?.fact
  const host = me.root.querySelector<HTMLElement>('.gt-guests')!
  if (!q) return
  if (q.kind === 'partage') {
    const ready = me.cuts === q.cuts
    host.innerHTML = me.guests.map((k, i) => `
      <div class="gt-guest${ready ? ' happy' : ''}">
        ${me.portraits[k] ? `<img src="${me.portraits[k]}" alt="" draggable="false">` : ''}
        <span class="gt-plate${i < me.picked.size ? ' full' : ''}"></span>
      </div>`).join('')
  } else {
    const k = me.guests[0]
    host.innerHTML = `
      <div class="gt-ask">
        <div class="gt-guest big">${me.portraits[k] ? `<img src="${me.portraits[k]}" alt="" draggable="false">` : ''}</div>
        <button class="gt-frac" id="gtSpeak" aria-label="${fractionSpeech(q.num, q.den)}">
          <b>${q.num}</b><i></i><b>${q.den}</b>
        </button>
      </div>`
    host.querySelector<HTMLElement>('#gtSpeak')!.onclick = () => {
      sfx('select', { vol: 0.4 })
      me.ctx.say(fractionSpeech(q.num, q.den))
    }
  }
}

function paintBar(me: State) {
  const q = me.queue[me.round]?.fact
  const bar = me.root.querySelector<HTMLElement>('.gt-bar')!
  if (!q) return
  if (q.kind === 'partage') {
    const opts = cutChoices(q.cuts)
    bar.innerHTML = opts.map(n => `
      <span class="tool-item">
        <button class="sn-tool gt-cut${me.cuts === n ? ' sel' : ''}" data-n="${n}" aria-label="${n} parts">${cutIconSVG(n, q.food)}</button>
        <i class="tool-cap">${n} parts</i>
      </span>`).join('')
    bar.querySelectorAll<HTMLElement>('.gt-cut').forEach(b => {
      b.onclick = () => tryCut(me, +b.dataset.n!, b)
    })
  } else {
    bar.innerHTML = `
      <div class="gt-count"><b>${me.picked.size}</b> / ${me.cuts}</div>
      <button class="bigbtn primary gt-ok" id="gtOk" ${me.picked.size === 0 ? 'disabled' : ''}>✔ Servir</button>`
    bar.querySelector<HTMLElement>('#gtOk')!.onclick = () => checkFraction(me)
  }
}

function celebrate(me: State) {
  me.busy = true
  const ok = me.rmiss === 0
  me.memo.note(me.queue[me.round], ok)
  if (!ok) comeBack(me.queue, me.round)
  sfx('confirm', { vol: 0.7 })
  const voice = CRY_OF[me.guests[0]]
  if (voice) cry(voice, { vol: 0.7 })
  confetti()
  me.root.querySelectorAll('.gt-guest').forEach(el => el.classList.add('joy'))
  me.ctx.after(1350, () => {
    if (!me.running) return
    me.round++
    if (me.round >= me.queue.length) {
      me.ctx.finish({
        title: 'Tout le monde s’est régalé !',
        msg: `Tu as réussi ${me.queue.length} goûters à partager`,
        stars: starsFor(me.misses)
      })
      return
    }
    startRound(me)
  })
}

function tryCut(me: State, n: number, btn?: HTMLElement) {
  const q = me.queue[me.round]?.fact
  if (!q || q.kind !== 'partage' || me.busy) return
  me.cuts = n
  me.picked.clear()
  sfx('slice', { vol: 0.65 })
  drawFood(me)
  if (n === q.cuts) {
    for (let i = 0; i < n; i++) me.picked.add(i)
    drawFood(me)
    paintGuests(me)
    paintBar(me)
    celebrate(me)
  } else {
    me.rmiss++
    me.misses++
    sfx('error', { vol: 0.25 })
    btn?.classList.add('non')
    me.ctx.after(450, () => btn?.classList.remove('non'))
    paintGuests(me)
    paintBar(me)
  }
}

function checkFraction(me: State) {
  const q = me.queue[me.round]?.fact
  if (!q || q.kind === 'partage' || me.busy) return
  if (isEqualFraction(me.picked.size, me.cuts, q.num, q.den)) {
    celebrate(me)
    return
  }
  me.rmiss++
  me.misses++
  sfx('error', { vol: 0.28 })
  const card = me.root.querySelector<HTMLElement>('.gt-frac')
  card?.classList.add('non')
  me.ctx.after(500, () => card?.classList.remove('non'))
}

function startRound(me: State) {
  const q = me.queue[me.round].fact
  me.busy = false
  me.rmiss = 0
  me.picked.clear()
  me.cuts = q.kind === 'partage' ? 1 : q.cuts
  const nGuests = q.kind === 'partage' ? q.cuts : 1
  const shuffled = [...FRIENDS].sort(() => Math.random() - 0.5)
  me.guests = shuffled.slice(0, nGuests)
  paintDots(me)
  paintGuests(me)
  paintBar(me)
  drawFood(me)
  if (q.kind !== 'partage') {
    me.ctx.after(350, () => { if (me.running) me.ctx.say(fractionSpeech(q.num, q.den)) })
  }
  handNow()
}

export const gouter: GameDef = {
  id: 'gouter', name: 'Le Goûter', icon: '🥧', sq: 'sq-peach', cat: 'reflexion', music: 'meadow',
  subtitle: 'Coupe en parts égales et sers la bonne fraction !',
  // La main : ne donne jamais la réponse — montre les boutons de coupe, ou une part à toucher
  hand: root => {
    const me = me_
    if (!me || me.busy) return null
    const q = me.queue[me.round]?.fact
    if (!q) return null
    if (q.kind === 'partage') {
      const btns = [...root.querySelectorAll<HTMLElement>('.gt-cut')]
      return btns.length ? { choose: btns } : null
    }
    if (me.picked.size === 0) return { tap: visible(root, '.gt-canvas')[0] ?? { fx: 0.5, fy: 0.55 } }
    const ok = visible(root, '#gtOk')[0]
    return ok ? { tap: ok } : null
  },
  mount(c) {
    c.root.innerHTML = `
      <div class="arena gt-arena">
        <div class="mem-dots gt-dots"></div>
        <div class="gt-guests"></div>
        <div class="gt-board"><canvas class="gt-canvas" width="640" height="440"></canvas></div>
        <div class="gt-bar"></div>
      </div>`
    preloadSfx(['slice', 'pluck', 'select', 'confirm', 'error'])
    preloadCries(Object.values(CRY_OF).filter((v): v is AnimalVoice => !!v))
    const memo = recall('gouter')
    const queue = memo.series<FractionQ>(poolFor(c.tier), ROUNDS)
    const canvas = c.root.querySelector<HTMLCanvasElement>('.gt-canvas')!
    const me: State = {
      ctx: c, root: c.root, running: true, memo, queue, round: 0, misses: 0, rmiss: 0,
      cuts: 1, picked: new Set(), portraits: {}, guests: [], busy: false,
      canvas, g: canvas.getContext('2d')!, slash: null, raf: 0
    }
    me_ = me

    void critterPortraits([...FARM], 136).then(urls => {
      if (!me.running) return
      me.portraits = urls
      paintGuests(me)
    })

    // Toucher une part (fraction) ou glisser à travers le plat (partage)
    const toCanvas = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      return { x: ((e.clientX - r.left) / Math.max(1, r.width)) * canvas.width, y: ((e.clientY - r.top) / Math.max(1, r.height)) * canvas.height }
    }
    let slicing: { id: number; pts: { x: number; y: number }[] } | null = null
    const onDown = (e: PointerEvent) => {
      if (me.busy) return
      const q = me.queue[me.round]?.fact
      if (!q) return
      const p = toCanvas(e)
      if (q.kind === 'partage') {
        slicing = { id: e.pointerId, pts: [p] }
        return
      }
      const idx = hitSlice(me, p.x, p.y)
      if (idx < 0) return
      if (me.picked.has(idx)) { me.picked.delete(idx); tone(420, 0.08, 'sine', 0.06) }
      else { me.picked.add(idx); sfx('pluck', { vol: 0.55, rate: 0.95 + me.picked.size * 0.08 }) }
      drawFood(me)
      paintBar(me)
    }
    const onMove = (e: PointerEvent) => {
      if (!slicing || slicing.id !== e.pointerId) return
      slicing.pts.push(toCanvas(e))
      me.slash = { pts: [...slicing.pts], t: 0.4 }
      drawFood(me)
    }
    const onUp = (e: PointerEvent) => {
      if (!slicing || slicing.id !== e.pointerId) return
      const pts = slicing.pts
      slicing = null
      const q = me.queue[me.round]?.fact
      if (!q || q.kind !== 'partage' || pts.length < 2) return
      const a = pts[0], b = pts[pts.length - 1]
      if (Math.hypot(b.x - a.x, b.y - a.y) < 110) return
      // Un grand coup de couteau double les parts (1 → 2 → 4 → 8) ou coupe droit au bon nombre si impair
      const next = me.cuts === 1 ? (q.cuts === 3 ? 3 : 2) : Math.min(8, me.cuts * 2)
      tryCut(me, next)
    }
    canvas.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)

    const tick = () => {
      if (!me.running) return
      if (me.slash) {
        me.slash.t -= 0.02
        if (me.slash.t <= 0) me.slash = null
        drawFood(me)
      }
      me.raf = requestAnimationFrame(tick)
    }
    me.raf = requestAnimationFrame(tick)
    startRound(me)

    if ((window as unknown as { __BOT?: boolean }).__BOT) {
      ;(window as unknown as { __gt: unknown }).__gt = {
        get round() { return me.round },
        get total() { return me.queue.length },
        get busy() { return me.busy },
        get q() { return me.queue[me.round]?.fact ?? null },
        get picked() { return me.picked.size },
        solve() {
          const q = me.queue[me.round]?.fact
          if (!q || me.busy) return false
          if (q.kind === 'partage') { tryCut(me, q.cuts); return true }
          me.picked.clear()
          const need = neededSlices(q)
          for (let i = 0; i < need; i++) me.picked.add(i)
          drawFood(me)
          paintBar(me)
          checkFraction(me)
          return true
        }
      }
    }

    return () => {
      me.running = false
      cancelAnimationFrame(me.raf)
      canvas.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      if (me_ === me) me_ = null
      delete (window as { __gt?: unknown }).__gt
    }
  }
}
