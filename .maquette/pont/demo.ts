/* @version 2026-12-05 14:05 */
// LA MAQUETTE du Pont du tracteur (jetable, hors de l'app) : trois vues fixes
// au format de la tablette. ?vue=construire | traverser | casser
import '../../src/styles/global.css'
import { createStage, woodTex, type Stage, type T3 } from '../../src/core/three3d'
import { pieceKit } from '../../src/core/farm3d'
import { critterKit } from '../../src/core/critters'
import { particles } from '../../src/core/scene3d'
import { ICON, heartsHTML } from '../../src/core/icons'
import { HAND_SVG } from '../../src/core/hand'
import { buildSim, lattice, pegPos, pegKey, H, L, type Peg, type Sim } from './physique'

type Vue = 'construire' | 'traverser' | 'casser'
const vue = (new URLSearchParams(location.search).get('vue') || 'construire') as Vue
const W = window as unknown as { __ready?: boolean }

/* ---------- Ce que montre chaque vue ---------- */
const deck = (n: number): [Peg, Peg][] => Array.from({ length: n }, (_, k) => [[0, k], [0, k + 1]] as [Peg, Peg])
const PLAN: Record<Vue, { n: number; spans: [Peg, Peg][]; ghost?: [Peg, Peg]; budget: number; hearts: number; round: number }> = {
  // Deux planches posées, la troisième au bout du doigt ; deux jambes de force restent à poser
  construire: { n: 3, spans: [[[0, 0], [0, 1]], [[0, 1], [0, 2]]], ghost: [[0, 2], [0, 3]], budget: 7, hearts: 3, round: 0 },
  // Le tablier seul sur trois planches : il plie, il tient… de justesse
  traverser: { n: 3, spans: deck(3), budget: 5, hearts: 3, round: 1 },
  // Quatre planches sans appui : ça casse
  casser: { n: 4, spans: deck(4), budget: 6, hearts: 3, round: 2 }
}

/* ---------- Textures ---------- */
function earthTex(T: T3) {
  const c = document.createElement('canvas'); c.width = c.height = 512
  const g = c.getContext('2d')!
  const grad = g.createLinearGradient(0, 0, 0, 512)
  grad.addColorStop(0, '#8A5A34'); grad.addColorStop(0.5, '#74492A'); grad.addColorStop(1, '#5E3B24')
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512)
  // Des strates et des cailloux : la coupe de la berge
  for (let i = 0; i < 7; i++) {
    g.strokeStyle = `rgba(${i % 2 ? '255,220,170' : '40,22,10'},.10)`; g.lineWidth = 10 + Math.random() * 14
    const y = 40 + i * 70 + Math.random() * 20
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 18, 340, y - 18, 512, y + 6); g.stroke()
  }
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, r = 2.5 + Math.random() * 6
    g.fillStyle = ['#8E7B68', '#9F8C78', '#76665A'][i % 3]
    g.beginPath(); g.ellipse(x, y, r * 1.3, r, Math.random() * 3, 0, 7); g.fill()
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.5, r * 0.35, 0, 0, 7); g.fill()
  }
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(0.35, 0.35)
  return t
}

/* ---------- La rivière et ses berges, en coupe ---------- */
function canyon(stage: Stage, n: number) {
  const { T, scene } = stage
  const earth = stage.keep(earthTex(T))
  const capMat = new T.MeshStandardMaterial({ map: earth, roughness: 0.95 })
  const sideMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })
  const DEPTH = 30, FRONT = 0.8
  const bank = (dir: 1 | -1) => {
    // Le profil : le dessus à H/2, la paroi qui descend en pente jusqu'à l'ancrage du dessous, puis à pic
    const x0 = dir === 1 ? 0 : n * L
    const pts: [number, number][] = [[-16, H / 2], [0, H / 2], [0.03, -0.06], [0.5, -0.87], [0.58, -1.9], [0.7, -9], [-16, -9]]
    const shape = new T.Shape(pts.map(([x, y]) => new T.Vector2(x0 + dir * x, y)))
    const geo = new T.ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false })
    // L'herbe sur le dessus, la roche sur la paroi (une couleur par face)
    const nrm = geo.attributes.normal, col = new Float32Array(nrm.count * 3)
    geo.computeVertexNormals()
    for (let i = 0; i < nrm.count; i++) {
      const up = geo.attributes.normal.getY(i) > 0.6
      const c = new T.Color(up ? 0x5E9E3A : 0x8C7A66)
      col.set([c.r, c.g, c.b], i * 3)
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3))
    const m = new T.Mesh(geo, [capMat, sideMat])
    m.position.z = FRONT - DEPTH
    m.receiveShadow = true; m.castShadow = true
    scene.add(m)
  }
  bank(1); bank(-1)
  const lipMat = new T.MeshStandardMaterial({ color: 0x5E9E3A, roughness: 0.9 })
  for (const [x0, x1] of [[-16, 0.02], [n * L - 0.02, n * L + 16]]) {
    const lip = new T.Mesh(new T.BoxGeometry(x1 - x0, 0.16, 0.14), lipMat)
    lip.position.set((x0 + x1) / 2, H / 2 - 0.07, FRONT + 0.04)
    scene.add(lip)
  }
  // L'eau entre les deux parois
  const water = new T.Mesh(new T.BoxGeometry(n * L - 1.0, 1.4, DEPTH), new T.MeshStandardMaterial({ color: 0x1F7FC4, roughness: 0.1, metalness: 0.05, transparent: true, opacity: 0.9 }))
  water.position.set(n * L / 2, -2.15 - 0.7, FRONT - DEPTH / 2)
  scene.add(water)
  const foam = new T.Mesh(new T.BoxGeometry(n * L - 1.0, 0.05, 0.05), new T.MeshBasicMaterial({ color: 0xE8F7FF }))
  foam.position.set(n * L / 2, -2.15, FRONT)
  scene.add(foam)
  // Le fond du lit, sous l'eau
  const bed = new T.Mesh(new T.BoxGeometry(n * L, 5, DEPTH), new T.MeshStandardMaterial({ map: earth, roughness: 1 }))
  bed.position.set(n * L / 2, -3.55 - 2.5, FRONT - DEPTH / 2)
  scene.add(bed)
  // Le pré au loin
  const far = new T.Mesh(new T.PlaneGeometry(200, 120), new T.MeshStandardMaterial({ color: 0x6FAE45, roughness: 1 }))
  far.rotation.x = -Math.PI / 2; far.position.set(n / 2, H / 2 - 0.02, FRONT - DEPTH - 60)
  scene.add(far)
  for (const [x, z, r, h] of [[-14, -46, 16, 5], [6, -58, 22, 7], [24, -44, 15, 4.5], [-30, -60, 20, 6]]) {
    const hill = new T.Mesh(new T.SphereGeometry(1, 24, 12), new T.MeshStandardMaterial({ color: 0x7DB656, roughness: 1 }))
    hill.scale.set(r, h, r * 0.6); hill.position.set(x, -0.5, z)
    scene.add(hill)
  }
}

/* ---------- Les planches ---------- */
const WOOD = 0xC9965F, ORANGE = 0xFF9A3C, RED = 0xFF3B30
function stressColor(T: T3, s: number) {
  const c = new T.Color(WOOD)
  if (s < 0.45) return c
  if (s < 0.75) return c.lerp(new T.Color(ORANGE), (s - 0.45) / 0.3)
  return new T.Color(ORANGE).lerp(new T.Color(RED), Math.min(1, (s - 0.75) / 0.2))
}

interface PlankView { g: import('three').Group; mats: import('three').MeshStandardMaterial[]; a: Peg; b: Peg }

function plankView(stage: Stage, wood: import('three').Texture, road: boolean, ghost = false): PlankView {
  const { T } = stage
  const g = new T.Group()
  const mats: import('three').MeshStandardMaterial[] = []
  const mat = () => {
    const m = new T.MeshStandardMaterial({ map: wood, color: 0xFFFFFF, roughness: 0.75, transparent: ghost, opacity: ghost ? 0.8 : 1, emissive: ghost ? 0x6A4A10 : 0x000000 })
    mats.push(m); return m
  }
  if (road) {
    const m = new T.Mesh(new T.BoxGeometry(L * 0.98, H, 1.24), mat())
    m.castShadow = m.receiveShadow = !ghost
    g.add(m)
  } else {
    for (const z of [-0.56, 0.56]) {
      const m = new T.Mesh(new T.BoxGeometry(L * 0.96, 0.1, 0.12), mat())
      m.position.z = z
      m.castShadow = !ghost
      g.add(m)
    }
  }
  stage.scene.add(g)
  return { g, mats, a: [0, 0], b: [0, 0] }
}

/* ---------- La maquette ---------- */
async function main() {
  const plan = PLAN[vue]
  const n = plan.n
  const arena = document.getElementById('arena')!
  const [T, C] = await Promise.all([import('three'), import('cannon-es')])
  const stage = await createStage(arena, {
    sky: '#9ED4F2', fog: [26, 80], fov: 30,
    hemi: ['#DCEFFF', '#5E8A44', 1.0],
    sun: { pos: [-3 + n / 2, 10, 9], color: '#FFF0D2', intensity: 2.4, area: 10, far: 40 }, fill: 0.5, exposure: 1.0
  })
  void T
  canyon(stage, n)
  const kit = await pieceKit(stage.T, stage)
  const crit = critterKit(stage.T)
  // Le décor, derrière le pont
  const put = (id: Parameters<typeof kit.make>[0], x: number, z: number, s: number, ry = 0) => {
    const p = kit.make(id); p.g.position.set(x, H / 2, z); p.g.scale.setScalar(s); p.g.rotation.y = ry; stage.scene.add(p.g); return p.g
  }
  put('appleTree', -4.2, -3.2, 0.62, 0.4); put('bush', -1.7, -3.6, 0.42, 1); put('bush', -6.5, -2.2, 0.5, 2)
  put('haystack', n + 3.4, -3.3, 0.5, 0.6); put('barn', n + 6.6, -8.5, 0.62, -0.5); put('appleTree', n + 1.2, -6.5, 0.55, 1.3)
  put('bush', n + 1.4, -2.6, 0.38, 0.2)
  // L'animal qui attend de l'autre côté
  const cow = crit.make('cow', 0.95)
  cow.obj.position.set(n * L + 1.9, H / 2, 0.1)
  cow.obj.rotation.y = -0.75
  stage.scene.add(cow.obj)

  // Le treillis : les chevilles libres (points pâles) et les ancrages (boulons dans la roche)
  const { pegs, anchors } = lattice(n)
  const isAnchor = new Set(anchors.map(pegKey))
  const used = new Set<string>()
  for (const [a, b] of plan.spans) { used.add(pegKey(a)); used.add(pegKey(b)) }
  if (vue === 'construire') {
    const dot = new T.CircleGeometry(0.075, 20)
    const dotMat = new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.8, depthWrite: false })
    const ring = new T.RingGeometry(0.1, 0.135, 28)
    const ringMat = new T.MeshBasicMaterial({ color: 0xFFFFFF, transparent: true, opacity: 0.5, depthWrite: false })
    for (const p of pegs) {
      if (isAnchor.has(pegKey(p))) continue
      const q = pegPos(...p)
      const d = new T.Mesh(dot, dotMat); d.position.set(q.x, q.y, 0.7); stage.scene.add(d)
      const r = new T.Mesh(ring, ringMat); r.position.set(q.x, q.y, 0.7); stage.scene.add(r)
    }
    // La cheville visée par le doigt : elle s'allume
    const tq = pegPos(...plan.ghost![1])
    const glow = new T.Mesh(new T.RingGeometry(0.14, 0.22, 32), new T.MeshBasicMaterial({ color: 0xFFD34D, transparent: true, opacity: 0.95, depthWrite: false }))
    glow.position.set(tq.x, tq.y, 0.72); stage.scene.add(glow)
  }
  const boltMat = new T.MeshStandardMaterial({ color: 0x6E7A86, metalness: 0.7, roughness: 0.35 })
  const boltGeo = new T.CylinderGeometry(0.15, 0.15, 0.08, 6); boltGeo.rotateX(Math.PI / 2)
  const nutGeo = new T.CylinderGeometry(0.06, 0.06, 0.12, 12); nutGeo.rotateX(Math.PI / 2)
  for (const p of anchors) {
    const q = pegPos(...p)
    const b = new T.Mesh(boltGeo, boltMat); b.position.set(q.x, q.y, 0.84); stage.scene.add(b)
    const u = new T.Mesh(nutGeo, new T.MeshStandardMaterial({ color: 0xFFC533, metalness: 0.4, roughness: 0.4 })); u.position.set(q.x, q.y, 0.88); stage.scene.add(u)
  }

  // Les planches et la physique
  const wood = stage.keep(woodTex(T, '#C99A5F'))
  wood.wrapS = wood.wrapT = T.RepeatWrapping
  const sim: Sim = buildSim(C, n, plan.spans, anchors)
  const views = sim.planks.map(p => { const v = plankView(stage, wood, p.road); v.a = p.a; v.b = p.b; return v })
  const pinGeo = new T.CylinderGeometry(0.08, 0.08, 0.06, 14); pinGeo.rotateX(Math.PI / 2); pinGeo.translate(0, 0, 0.66)
  const pinMat = new T.MeshStandardMaterial({ color: 0x4A4F57, metalness: 0.6, roughness: 0.4 })
  const pinMeshes = [...used].map(key => { const m = new T.Mesh(pinGeo, pinMat); stage.scene.add(m); return { key, m } })
  let ghost: PlankView | null = null
  if (plan.ghost) {
    ghost = plankView(stage, wood, true, true)
    const pa = pegPos(...plan.ghost[0]), pb = pegPos(...plan.ghost[1])
    // Au bout du doigt, un peu en avant de la cheville visée
    ghost.g.position.set((pa.x + pb.x) / 2 - 0.04, (pa.y + pb.y) / 2 + 0.05, 0)
    ghost.g.rotation.z = 0.08
  }

  // Le tracteur, au bout du châssis de la physique
  const tractor = new T.Group()
  const model = kit.make('tractor').g
  model.scale.setScalar(0.55)
  model.position.y = -0.55
  tractor.add(model)
  stage.scene.add(tractor)

  // On joue la physique jusqu'au moment de la photo
  const GAIN = vue === 'traverser' ? 3 : 1   // le pli, montré plus fort qu'il n'est
  if (vue === 'traverser') {
    let best = 0, bestT = 0
    // Une première fois pour trouver le moment le plus tendu, une seconde pour s'y arrêter
    const probe = buildSim(C, n, plan.spans, anchors)
    while (probe.t < 4 && probe.chassis.position.x < n * L) { probe.step(true); const s = Math.max(...probe.planks.map(p => p.stress)); if (s > best) { best = s; bestT = probe.t } }
    while (sim.t < bestT) sim.step(true)
  } else if (vue === 'casser') {
    while (sim.t < 5 && sim.chassis.position.y > -1.45) sim.step(true)
  }

  const fx = particles(stage, 500)
  const roadY = (x: number) => {
    // La flèche du tablier sous le tracteur (pour le pli montré plus fort)
    for (const p of sim.planks) if (p.road && !p.broken) {
      const b = p.body, dx = x - b.position.x
      if (Math.abs(dx) <= L / 2 + 0.01) return b.position.y + dx * Math.tan(2 * Math.atan2(b.quaternion.z, b.quaternion.w))
    }
    return 0
  }
  const sync = () => {
    sim.planks.forEach((p, i) => {
      const v = views[i], b = p.body
      const ang = 2 * Math.atan2(b.quaternion.z, b.quaternion.w)
      const pa = pegPos(...p.a), pb = pegPos(...p.b)
      const rest = { x: (pa.x + pb.x) / 2, y: (pa.y + pb.y) / 2, a: Math.atan2(pb.y - pa.y, pb.x - pa.x) }
      const k = p.broken ? 1 : GAIN
      v.g.position.set(rest.x + (b.position.x - rest.x) * k, rest.y + (b.position.y - rest.y) * k, 0)
      v.g.rotation.z = rest.a + (ang - rest.a) * k
      // L'eau arrête ce qui tombe : la planche flotte
      if (v.g.position.y < -2.15) { v.g.position.y = -2.12; v.g.rotation.z *= 0.2 }
      const s = vue === 'casser' && !p.broken ? Math.min(1, p.stress) : p.stress
      for (const m of v.mats) {
        m.color.copy(stressColor(T, s))
        m.emissive.setHex(s > 0.8 ? RED : 0).multiplyScalar(s > 0.8 ? (s - 0.8) * 1.4 : 0)
      }
    })
    // Les chevilles : au bout des planches qui y tiennent encore
    for (const { key, m } of pinMeshes) {
      const [r, k] = key.split(',').map(Number)
      let sx = 0, sy = 0, cnt = 0
      sim.planks.forEach((p, i) => {
        if (p.broken) return
        for (const [peg, s] of [[p.a, -1], [p.b, 1]] as const) if (pegKey(peg) === key) {
          const g = views[i].g
          sx += g.position.x + Math.cos(g.rotation.z) * s * L / 2; sy += g.position.y + Math.sin(g.rotation.z) * s * L / 2; cnt++
        }
      })
      if (!cnt) { const q = pegPos(r, k); m.position.set(q.x, q.y, 0); m.visible = !isAnchor.has(key) ? false : true; continue }
      m.position.set(sx / cnt, sy / cnt, 0)
    }
    const c = sim.chassis
    const ang = 2 * Math.atan2(c.quaternion.z, c.quaternion.w)
    const lift = GAIN > 1 ? (GAIN - 1) * roadY(c.position.x) : 0
    tractor.position.set(c.position.x, c.position.y + lift, 0)
    tractor.rotation.z = ang * (GAIN > 1 ? 1.6 : 1)
  }
  sync()

  if (vue === 'casser') {
    // La grande gerbe d'eau, et des éclats de bois
    const c = sim.chassis.position
    fx.burst({ x: c.x + 0.2, y: -2.1, z: 0.5 }, { count: 160, color: [0xFFFFFF, 0xCFEFFF, 0x8FD3FF], speed: 5.5, spread: 0.45, life: 1.4, size: 1.1, gravity: 9 })
    for (const p of sim.planks) if (p.broken) fx.burst({ x: p.body.position.x, y: p.body.position.y, z: 0.6 }, { count: 14, color: [0xC99A5F, 0xE8C28A, 0x8A6236], speed: 2.6, life: 1.2, size: 0.16, gravity: 6 })
    for (let i = 0; i < 9; i++) fx.update(1 / 60)
  }
  if (vue === 'traverser') {
    // De la sciure qui tombe des jointures les plus tendues
    for (const p of sim.planks) if (p.stress > 0.7) fx.burst({ x: p.body.position.x + 0.45, y: p.body.position.y * 3 - 0.1, z: 0.65 }, { count: 10, color: [0xE8C28A, 0xC99A5F], speed: 0.9, life: 1.4, size: 0.1, gravity: 3, dir: { x: 0, y: -1, z: 0 } })
    for (let i = 0; i < 20; i++) fx.update(1 / 60)
  }

  // Le cadrage : la rivière entière, le tracteur à gauche, l'animal à droite
  const cam = stage.camera
  const x0 = -3.4, x1 = n * L + 3.2, y0 = -2.8, y1 = 1.5
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2 + 0.15
  const tanV = Math.tan(cam.fov * Math.PI / 360)
  const dist = Math.max((y1 - y0) / 2 / tanV, (x1 - x0) / 2 / (tanV * cam.aspect)) * 1.04
  const el = 0.16
  cam.position.set(cx, cy + Math.sin(el) * dist, Math.cos(el) * dist)
  cam.lookAt(cx, cy, 0)
  cam.updateMatrixWorld()
  if (stage.sun) { stage.sun.target.position.set(cx, -1, 0); stage.scene.add(stage.sun.target) }

  hud(plan, stage)
  if (vue === 'construire' && ghost) {
    const pb = pegPos(...plan.ghost![1])
    const p = new T.Vector3(pb.x, pb.y, 0.7).project(cam)
    const r = arena.getBoundingClientRect()
    const hand = document.getElementById('hand')!
    hand.innerHTML = HAND_SVG
    hand.style.transform = `translate(${r.left + (p.x + 1) / 2 * r.width - 23}px, ${r.top + (1 - p.y) / 2 * r.height - 3}px)`
    hand.hidden = false
  }
  stage.start(() => {})
  setTimeout(() => { W.__ready = true }, 600)
}

/* ---------- Ce qui est en DOM : la pile de planches, les cœurs, les manches, « Partir » ---------- */
const PLANK_ICON = `<svg viewBox="0 0 20 64" aria-hidden="true"><rect x="2" y="1" width="16" height="62" rx="4" fill="#C99A5F" stroke="#7A5232" stroke-width="2"/><path d="M7 8v48M13 12v40" stroke="#A97A48" stroke-width="1.6" stroke-linecap="round"/><circle cx="10" cy="7" r="2.2" fill="#4A4F57"/><circle cx="10" cy="57" r="2.2" fill="#4A4F57"/></svg>`
function hud(plan: typeof PLAN[Vue], _stage: Stage) {
  const left = plan.budget - plan.spans.length - (plan.ghost ? 1 : 0)
  const pile = document.getElementById('pile')!
  pile.innerHTML = Array.from({ length: plan.budget }, (_, i) => `<i class="po-pl${i < left ? '' : ' used'}">${PLANK_ICON}</i>`).join('')
  const hearts = vue === 'casser' ? plan.hearts - 1 : plan.hearts
  document.getElementById('lives')!.innerHTML = heartsHTML(hearts, plan.hearts)
  if (vue === 'casser') document.getElementById('lives')!.classList.add('lost')
  document.getElementById('dots')!.innerHTML = Array.from({ length: 6 }, (_, i) => `<i class="sn-dot${i < plan.round ? ' on' : ''}${i === plan.round ? ' cur' : ''}"></i>`).join('')
  const go = document.getElementById('go')!
  go.innerHTML = ICON.play
  go.classList.toggle('on', vue === 'construire')
  document.getElementById('goItem')!.hidden = vue !== 'construire'
  pile.parentElement!.hidden = vue === 'casser'
}

main().catch(e => { console.error(e); document.body.dataset.erreur = String(e) })
