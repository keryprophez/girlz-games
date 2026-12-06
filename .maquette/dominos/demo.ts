// LA MAQUETTE de la Cascade de Dominos (jetable, hors de l'app) : trois moments au format de la
// tablette (?s=construire | cascade | fin). Les dominos de la cascade et de la fin sont posés par
// la VRAIE physique (cannon-es), sans aucun coup de pouce : c'est aussi le premier essai de la chute.
import '../../src/styles/global.css'
import { createStage, loadPhysics, woodTex } from '../../src/core/three3d'
import { critterKit } from '../../src/core/critters'
import { ICON } from '../../src/core/icons'
import { meButton, paintMe, trashButton } from '../../src/core/mine'
import { confetti } from '../../src/core/fx'

const S = new URLSearchParams(location.search).get('s') ?? 'construire'
const DOM_H = 0.92, DOM_W = 0.44, DOM_T = 0.15, PAS = 0.5, R = 6.2
const COULEURS = ['#FF6B81', '#FFA94D', '#FFD43B', '#5EC97B', '#4FB8E7', '#B197FC', '#F58FB8']
const OR = '#F5BE32'

/* --- L'habillage (les classes du Château de sable, la barre de la coquille) --- */
const I = (b: string, s = 34) => `<svg viewBox="0 0 48 48" width="${s}" height="${s}">${b}</svg>`
const ICO = {
  tracer: I('<g transform="rotate(-18 24 26)"><rect x="6" y="20" width="5" height="15" rx="1.5" fill="#FF6B81"/><rect x="15" y="20" width="5" height="15" rx="1.5" fill="#FFD43B"/><rect x="24" y="20" width="5" height="15" rx="1.5" fill="#5EC97B"/><rect x="33" y="20" width="5" height="15" rx="1.5" fill="#4FB8E7"/></g><path d="M38 40c-2-6-6-8-6-12a3 3 0 0 1 6 0v3l1-6a3 3 0 0 1 6 1l-1 9c0 3-2 5-4 5z" fill="#FFE2C8" stroke="#45362A" stroke-width="2" stroke-linejoin="round"/>'),
  cloche: I('<path d="M24 7c-7 0-11 6-11 13v8l-4 6h30l-4-6v-8c0-7-4-13-11-13z" fill="#FFD43B" stroke="#C98A10" stroke-width="2.5" stroke-linejoin="round"/><circle cx="24" cy="38" r="4" fill="#C98A10"/><path d="M8 14a8 8 0 0 1 3-6M40 14a8 8 0 0 0-3-6" stroke="#45362A" stroke-width="2.6" stroke-linecap="round" fill="none"/>'),
  animal: I('<ellipse cx="24" cy="27" rx="13" ry="12" fill="#FFFFFF" stroke="#45362A" stroke-width="2.5"/><ellipse cx="24" cy="33" rx="9" ry="6" fill="#F7B6C2" stroke="#45362A" stroke-width="2"/><circle cx="20.5" cy="33" r="1.4" fill="#45362A"/><circle cx="27.5" cy="33" r="1.4" fill="#45362A"/><circle cx="19" cy="23" r="2" fill="#45362A"/><circle cx="29" cy="23" r="2" fill="#45362A"/><path d="M12 18c-4-1-6 1-6 3 3 1 5 0 7-1M36 18c4-1 6 1 6 3-3 1-5 0-7-1" fill="#45362A"/><path d="M16 14l-2-5M32 14l2-5" stroke="#E9D5A6" stroke-width="4" stroke-linecap="round"/><path d="M27 17a5 4 0 1 0 7 4" fill="#45362A"/>'),
  motifs: I('<path d="M24 24m0 0a2 2 0 0 1 4 0a6 6 0 0 1-10 3a10 10 0 0 1 15-12a14 14 0 0 1-3 20a18 18 0 0 1-22-6" fill="none" stroke="#B197FC" stroke-width="4.5" stroke-linecap="round"/>'),
  gomme: I('<path d="M9 31 26 12a3 3 0 0 1 4 0l9 9a3 3 0 0 1 0 4L24 41H16z" fill="#FF9EB5" stroke="#45362A" stroke-width="2.4" stroke-linejoin="round"/><path d="M9 31l9 10" stroke="#45362A" stroke-width="2.4"/><path d="M17 23l10 10" stroke="#45362A" stroke-width="2.4"/><path d="M24 41h16" stroke="#45362A" stroke-width="2.4" stroke-linecap="round"/>'),
  annuler: I('<path d="M18 14 8 23l10 9" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M9 23h18c7 0 12 4.5 12 10s-4.5 9-11 9h-5" fill="none" stroke="#45362A" stroke-width="4.5" stroke-linecap="round"/>'),
  pousser: I('<rect x="25" y="9" width="8" height="28" rx="2" fill="#fff" transform="rotate(18 29 37)"/><path d="M6 27h9l3-4c1.5-2 4.5-1 4 1.5l-1 3h4a2.5 2.5 0 0 1 0 5h-1a2.5 2.5 0 0 1-1 4.5h-2a2.4 2.4 0 0 1-2 3.5H8z" fill="#FFE2C8" stroke="#2F6B3F" stroke-width="2" stroke-linejoin="round"/>', 52),
  relever: I('<path d="M37 26a13 13 0 1 1-4-10" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M36 8v10H26" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="21" y="18" width="6" height="15" rx="1.5" fill="#FFD43B"/>', 52),
  arcenciel: I('<path d="M7 34a17 17 0 0 1 34 0" fill="none" stroke="#FF6B81" stroke-width="5"/><path d="M12 34a12 12 0 0 1 24 0" fill="none" stroke="#FFD43B" stroke-width="5"/><path d="M17 34a7 7 0 0 1 14 0" fill="none" stroke="#4FB8E7" stroke-width="5"/>', 32)
}
const outil = (id: string, ico: string, cap: string, sel = false) =>
  `<span class="tool-item"><button class="sn-tool dm-tool${sel ? ' sel' : ''}" id="${id}" aria-label="${cap}">${ico}</button><i class="tool-cap">${cap}</i></span>`

document.getElementById('app')!.innerHTML = `
<style>
  .dm-wrap{position:fixed!important;inset:0!important;max-width:none!important;max-height:none!important;height:100%!important;border-radius:0!important;background:#F4EAE0;touch-action:none;overflow:hidden}
  .dm-scene{position:absolute;inset:0}
  .dm-tools{position:absolute;left:16px;top:84px;z-index:6;display:flex;flex-direction:column;gap:9px;background:rgba(255,250,244,.88);border-radius:26px;padding:12px 10px;box-shadow:0 6px 20px rgba(69,54,42,.16)}
  .dm-tool{width:58px;height:58px}
  .dm-tool.sel{background:linear-gradient(135deg,var(--mango),var(--coral))}
  .dm-annuler{margin-top:6px;background:#FFF4E0}
  .dm-me{right:18px;top:84px}
  .dm-reset{right:18px;top:176px}
  .dm-pal{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:6;display:flex;gap:10px;align-items:center;background:rgba(255,250,244,.92);border-radius:26px;padding:10px 16px;box-shadow:0 6px 20px rgba(69,54,42,.18)}
  .dm-c{width:46px;height:46px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 6px rgba(69,54,42,.25)}
  .dm-c.sel{outline:4px solid var(--mango);outline-offset:2px}
  .dm-arc{background:#fff;display:grid;place-items:center}
  .dm-or{background:radial-gradient(circle at 35% 30%,#FFE68A,#F5BE32 60%,#C98A10)}
  .dm-sep{width:2px;height:36px;background:rgba(69,54,42,.15);border-radius:2px}
  .dm-big{position:absolute;right:22px;bottom:18px;z-index:6}
  .dm-big .sn-tool{width:104px;height:104px}
  .dm-go{background:linear-gradient(135deg,#5EC97B,#3BAA5E)!important}
  .dm-rel{background:linear-gradient(135deg,#FFA94D,#FF7B6B)!important}
  .dm-doigt{position:absolute;z-index:5;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:rgba(255,255,255,.55);border:3px solid #fff;box-shadow:0 0 0 6px rgba(255,255,255,.25)}
  .dm-wrap[data-s="cascade"] .dm-tools,.dm-wrap[data-s="cascade"] .dm-pal,.dm-wrap[data-s="cascade"] .dm-me,.dm-wrap[data-s="cascade"] .dm-reset,.dm-wrap[data-s="cascade"] .dm-big,
  .dm-wrap[data-s="fin"] .dm-tools,.dm-wrap[data-s="fin"] .dm-pal,.dm-wrap[data-s="fin"] .dm-me,.dm-wrap[data-s="fin"] .dm-reset{display:none}
</style>
<section class="screen play active">
  <div class="playbar">
    <button class="pbtn" aria-label="Menu">${ICON.home}</button>
    <span class="playbar-right"><button class="pbtn" aria-label="Son">${ICON.sound}</button><button class="pbtn" aria-label="Pause">${ICON.pause}</button><button class="pbtn" aria-label="Rejouer">${ICON.replay}</button></span>
  </div>
  <div class="gameroot"><div class="arena g3-arena dm-wrap" data-s="${S}">
    <div class="dm-scene"></div>
    <div class="dm-tools">
      ${outil('dmTracer', ICO.tracer, 'Tracer', true)}
      ${outil('dmCloche', ICO.cloche, 'Clochette')}
      ${outil('dmAnimal', ICO.animal, 'Animal')}
      ${outil('dmMotifs', ICO.motifs, 'Motifs')}
      ${outil('dmGomme', ICO.gomme, 'Gomme')}
      <span class="tool-item"><button class="sn-tool dm-tool dm-annuler" aria-label="Annuler">${ICO.annuler}</button><i class="tool-cap">Annuler</i></span>
    </div>
    ${meButton('dmMe', 'dm-me', 'Changer')}
    ${trashButton('dmReset', 'dm-reset', 'Tout effacer')}
    <div class="dm-pal">
      <button class="dm-c dm-arc sel" aria-label="Arc-en-ciel">${ICO.arcenciel}</button>
      <span class="dm-sep"></span>
      ${COULEURS.map(c => `<button class="dm-c" style="background:${c}" aria-label="Couleur"></button>`).join('')}
    </div>
    ${S === 'fin'
      ? `<span class="tool-item dm-big"><button class="sn-tool dm-rel" aria-label="Relever">${ICO.relever}</button><i class="tool-cap">Relever</i></span>`
      : `<span class="tool-item dm-big"><button class="sn-tool dm-go" aria-label="Pousser">${ICO.pousser}</button><i class="tool-cap">Pousser</i></span>`}
  </div></div>
</section>`
paintMe(document.body, 'dmMe', 'jade')

/* --- Le chemin : un grand serpentin d'un bout à l'autre de la table, un domino tous les 0,45 m --- */
type P = { x: number; z: number; a: number; c: string; or: boolean }
const ETAPES: [number, number][] = [[-4.9, 3.0], [-2.6, 4.3], [-0.2, 3.3], [1.2, 1.4], [0.2, -0.4], [-2.2, -0.6], [-3.8, -2.2], [-2.2, -4.2], [0.8, -4.4], [3.2, -3.2], [4.4, -1.0], [4.5, 1.2]]
function chemin(T: typeof import('three')): P[] {
  const courbe = new T.CatmullRomCurve3(ETAPES.map(([x, z]) => new T.Vector3(x, 0, z)), false, 'centripetal')
  const dense = courbe.getSpacedPoints(1600).map(v => ({ x: v.x, z: v.z }))
  const out: P[] = []
  let last = dense[0], acc = 0
  out.push({ x: last.x, z: last.z, a: 0, c: '', or: false })
  for (let i = 1; i < dense.length; i++) {
    acc += Math.hypot(dense[i].x - dense[i - 1].x, dense[i].z - dense[i - 1].z)
    if (acc >= 0.45) { out.push({ x: dense[i].x, z: dense[i].z, a: 0, c: '', or: false }); acc = 0; last = dense[i] }
  }
  out.forEach((p, i) => {
    const q = out[Math.min(out.length - 1, i + 1)], o = out[Math.max(0, i - 1)]
    p.a = Math.atan2(q.z - o.z, q.x - o.x)
    p.or = i > 0 && i % 9 === 0
    p.c = p.or ? OR : COULEURS[i % COULEURS.length]
  })
  return out
}

;(async () => {
  const [T, C] = await loadPhysics()
  const RB = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
  const scene = document.querySelector<HTMLElement>('.dm-scene')!
  const stage = await createStage(scene, {
    sky: '#BFE6F7', fov: 38, cam: [0, 12.2, 11.4], target: [0, 0, 0],
    hemi: ['#FFF9EE', '#9E7D58', 1.05],
    sun: { pos: [7, 15, 8], color: '#FFF4DC', intensity: 2.3, area: 9, far: 40 },
    fill: 0.45, exposure: 1.04
  })
  // Le tapis, la grande table ronde en bois, son rebord
  const tapis = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: 0x9BD26E, roughness: 0.95 }))
  tapis.rotation.x = -Math.PI / 2; tapis.position.y = -0.34; tapis.receiveShadow = true
  const table = new T.Mesh(new T.CylinderGeometry(R + 1.15, R + 1.25, 0.34, 72), new T.MeshStandardMaterial({ map: woodTex(T, '#D8AE76', 3), roughness: 0.62 }))
  table.position.y = -0.17; table.receiveShadow = true
  const rebord = new T.Mesh(new T.TorusGeometry(R + 0.42, 0.14, 12, 72), new T.MeshStandardMaterial({ color: 0xFFF3D9, roughness: 0.5 }))
  rebord.rotation.x = Math.PI / 2; rebord.position.y = 0.06; rebord.castShadow = true
  stage.scene.add(tapis, table, rebord)

  const tout = chemin(T)
  const poses = S === 'construire' ? tout.slice(0, Math.round(tout.length * 0.68)) : tout
  const n = poses.length
  const geo = new RB.RoundedBoxGeometry(DOM_T, DOM_H, DOM_W, 3, 0.03)
  const mat = new T.MeshStandardMaterial({ roughness: 0.32, metalness: 0.04 })
  const mesh = new T.InstancedMesh(geo, mat, n)
  mesh.castShadow = true; mesh.receiveShadow = true
  const col = new T.Color()
  poses.forEach((p, i) => mesh.setColorAt(i, col.set(p.c)))
  stage.scene.add(mesh)
  const clochettes = poses.filter(p => p.or).length
  const grelot = new T.InstancedMesh(new T.SphereGeometry(0.11, 16, 12), new T.MeshStandardMaterial({ color: 0xFFD95A, metalness: 0.7, roughness: 0.25 }), clochettes)
  grelot.castShadow = true
  stage.scene.add(grelot)

  // La vache au bout du chemin, qui attend
  const kit = critterKit(T)
  const vache = kit.make('cow', 1.3)
  const fin = tout[tout.length - 1]
  // Un peu après le dernier domino : il tombe juste devant elle
  vache.obj.position.set(fin.x + Math.cos(fin.a) * 1.55, 0, fin.z + Math.sin(fin.a) * 1.55)
  vache.obj.rotation.y = 0.35
  stage.scene.add(vache.obj)

  // La vraie physique : posés debout, le premier poussé, rien d'autre
  const world = new C.World({ gravity: new C.Vec3(0, -22, 0) })
  world.broadphase = new C.SAPBroadphase(world)
  ;(world.solver as import('cannon-es').GSSolver).iterations = 12
  const mSol = new C.Material('sol'), mDom = new C.Material('dom')
  world.addContactMaterial(new C.ContactMaterial(mSol, mDom, { friction: 0.6, restitution: 0 }))
  // Frottement NUL entre dominos : la seule façon (essais du 4/12) que la chaîne se propage sans aide
  world.addContactMaterial(new C.ContactMaterial(mDom, mDom, { friction: 0, restitution: 0 }))
  const sol = new C.Body({ mass: 0, material: mSol }); sol.addShape(new C.Plane()); sol.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(sol)
  const forme = new C.Box(new C.Vec3(DOM_T / 2, DOM_H / 2, DOM_W / 2))
  const corps = poses.map(p => {
    const b = new C.Body({ mass: 1, material: mDom, sleepSpeedLimit: 0.15, sleepTimeLimit: 0.6 })
    b.addShape(forme); b.position.set(p.x, DOM_H / 2, p.z); b.quaternion.setFromEuler(0, -p.a, 0)
    world.addBody(b); return b
  })
  const tombe = (b: import('cannon-es').Body) => { const v = b.quaternion.vmult(new C.Vec3(0, 1, 0)); return v.y < 0.7 }
  const info = { n, tombes: 0, pas: 0, ms: 0, finie: false }
  if (S !== 'construire') {
    const d = poses[0]
    corps[0].angularVelocity.set(Math.sin(d.a) * 4.5, 0, -Math.cos(d.a) * 4.5)
    const t0 = performance.now(), but = S === 'cascade' ? 0.55 : 1
    for (let k = 0; k < 120 * 25; k++) { // 25 s simulées au plus
      world.step(1 / 120)
      info.pas = k + 1
      info.tombes = corps.filter(tombe).length
      if (info.tombes >= Math.ceil(n * but) && (S === 'cascade' || corps.every(b => b.velocity.length() < 0.05))) break
    }
    info.ms = Math.round(performance.now() - t0)
    info.finie = info.tombes === n
  }
  // Les dominos tels que la physique les a laissés
  const o = new T.Object3D()
  let g = 0
  corps.forEach((b, i) => {
    o.position.set(b.position.x, b.position.y, b.position.z)
    o.quaternion.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
    o.updateMatrix(); mesh.setMatrixAt(i, o.matrix)
    if (poses[i].or) {
      const h = new T.Vector3(0, DOM_H / 2 + 0.13, 0).applyQuaternion(o.quaternion)
      o.position.add(h); o.updateMatrix(); grelot.setMatrixAt(g++, o.matrix)
    }
  })
  mesh.instanceMatrix.needsUpdate = true; grelot.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere(); grelot.computeBoundingSphere()

  const cam = stage.camera
  if (S === 'construire') {
    // Le doigt au bout du tracé
    const bout = poses[n - 1], v = new T.Vector3(bout.x + Math.cos(bout.a) * 0.5, 0.2, bout.z + Math.sin(bout.a) * 0.5)
    stage.renderer.render(stage.scene, cam)
    v.project(cam)
    const el = document.createElement('div'); el.className = 'dm-doigt'
    el.style.left = ((v.x + 1) / 2 * innerWidth) + 'px'; el.style.top = ((1 - v.y) / 2 * innerHeight) + 'px'
    document.querySelector('.dm-wrap')!.append(el)
  } else if (S === 'cascade') {
    // La caméra basse, juste derrière le front de la vague
    // La caméra au-dessus du front de la vague, de côté, assez plongeante pour ne voir que la table
    const front = corps.findIndex(b => !tombe(b)), f = poses[Math.max(0, front)]
    const dx = Math.cos(f.a), dz = Math.sin(f.a), px = -dz * Math.sign(dx || 1), pz = dx * Math.sign(dx || 1)
    cam.position.set(f.x - dx * 2.2 + px * 3.6, 4.4, f.z - dz * 2.2 + pz * 3.6)
    cam.lookAt(f.x + dx * 0.6, 0.2, f.z + dz * 0.6)
  } else {
    // La vache qui saute de surprise ; la caméra sur elle et la fin du chemin
    vache.obj.position.y = 0.42; vache.obj.rotation.z = -0.16
    const v = vache.obj.position
    cam.position.set(v.x - 4.2, 5.2, v.z + 4.6)
    cam.lookAt(v.x - 1.1, 0.3, v.z - 0.2)
    confetti()
  }
  stage.start(() => { kit.blink(vache, 0.016) })
  ;(window as unknown as { __info: unknown }).__info = info
  console.log('INFO', JSON.stringify(info))
  setTimeout(() => { (window as unknown as { __ready: boolean }).__ready = true }, 400)
})().catch(e => { console.error(e); (window as unknown as { __ready: boolean }).__ready = true })
