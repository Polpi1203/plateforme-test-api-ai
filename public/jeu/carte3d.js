// La carte en 3D : une route de montagne, onze étapes, et Marcel qui avance.
// Three.js (dans public/vendor/). Si la 3D n'est pas possible, on renvoie null
// et la page affiche la carte à plat.

import * as THREE from '/vendor/three.min.js'

const COULEURS = {
  fait: 0x1f7a4d,
  ouvert: 0xe51f48,
  ferme: 0x9aa3ad,
  herbe: 0x8cbf6a,
  herbeFonce: 0x6fa553,
  route: 0x3d3a37,
  roche: 0x7d8796,
  neige: 0xf7f7f2,
  sapin: 0x2f6b3c,
  tronc: 0x6b4a33,
  lac: 0x4f9fd6,
}

// Le tracé de la route (x, z), du bas de la carte vers le garage.
const TRACE = [
  [-11, 11], [-5, 12], [1, 10], [7, 8.5], [9.5, 4], [5, 1], [-1, 1.5], [-7, 0], [-9.5, -4.5], [-5, -8], [2, -8.5], [8, -11],
]

export function creerCarte3D(conteneur, { stations, position, depuis, surClic }) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true })
  } catch {
    return null
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  conteneur.append(renderer.domElement)
  const etiquettes = document.createElement('div')
  etiquettes.className = 'carte3d-etiquettes'
  conteneur.append(etiquettes)

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0xcfe6f5)
  scene.fog = new THREE.Fog(0xcfe6f5, 45, 95)
  const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 260)

  scene.add(new THREE.HemisphereLight(0xeaf6ff, 0x6c8f4e, 1.6))
  const soleil = new THREE.DirectionalLight(0xfff2dc, 2.2)
  soleil.position.set(14, 22, 10)
  soleil.castShadow = true
  soleil.shadow.mapSize.set(1024, 1024)
  Object.assign(soleil.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 60 })
  scene.add(soleil)

  const mat = (couleur, extra = {}) => new THREE.MeshStandardMaterial({ color: couleur, flatShading: true, roughness: 0.9, ...extra })
  const aleatoire = graine(7)

  // --- Le sol, un peu bosselé ---------------------------------------------------------------
  const sol = new THREE.PlaneGeometry(110, 110, 60, 60)
  sol.rotateX(-Math.PI / 2)
  const p = sol.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const z = p.getZ(i)
    const loin = Math.max(0, Math.hypot(x, z) - 18)
    p.setY(i, (aleatoire() - 0.5) * 0.35 + loin * 0.25)
  }
  sol.computeVertexNormals()
  const solMesh = new THREE.Mesh(sol, mat(COULEURS.herbe))
  solMesh.receiveShadow = true
  scene.add(solMesh)

  // Le lac de la Gruyère, en tout petit.
  const lac = new THREE.Mesh(new THREE.CircleGeometry(3.4, 9), mat(COULEURS.lac, { roughness: 0.3 }))
  lac.rotation.x = -Math.PI / 2
  lac.position.set(1.5, 0.08, 5.5)
  scene.add(lac)

  // --- La route -----------------------------------------------------------------------------
  const courbe = new THREE.CatmullRomCurve3(TRACE.map(([x, z]) => new THREE.Vector3(x, 0.12, z)), false, 'catmullrom', 0.4)
  scene.add(ruban(courbe, 1.5, mat(COULEURS.route)))
  const tirets = courbe.getSpacedPoints(160)
  for (let i = 0; i < tirets.length - 1; i += 3) {
    const a = tirets[i]
    const b = tirets[i + 1]
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.02, a.distanceTo(b) * 0.9), mat(0xf4f1ea))
    t.position.copy(a).lerp(b, 0.5).setY(0.16)
    t.lookAt(b.x, 0.16, b.z)
    scene.add(t)
  }

  // --- Les montagnes et les sapins ---------------------------------------------------------
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + aleatoire() * 0.3
    const rayon = 34 + aleatoire() * 8
    const hauteur = 10 + aleatoire() * 12
    montagne(angle, rayon, hauteur)
  }
  function montagne(angle, rayon, hauteur) {
    const g = new THREE.Group()
    const base = 4 + hauteur * 0.45
    const roche = new THREE.Mesh(new THREE.ConeGeometry(base, hauteur, 6), mat(COULEURS.roche))
    roche.position.y = hauteur / 2
    const neige = new THREE.Mesh(new THREE.ConeGeometry(base * 0.36, hauteur * 0.36, 6), mat(COULEURS.neige))
    neige.position.y = hauteur * 0.82 + 0.02
    g.add(roche, neige)
    g.position.set(Math.cos(angle) * rayon, 0, Math.sin(angle) * rayon)
    g.rotation.y = aleatoire() * Math.PI
    scene.add(g)
  }
  const points = courbe.getSpacedPoints(300)
  let poses = 0
  for (let essai = 0; essai < 400 && poses < 70; essai++) {
    const x = (aleatoire() - 0.5) * 38
    const z = (aleatoire() - 0.5) * 38
    if (points.some((q) => Math.hypot(q.x - x, q.z - z) < 2.2) || Math.hypot(x - 1.5, z - 5.5) < 4) continue
    sapin(x, z, 0.7 + aleatoire() * 0.7)
    poses++
  }
  function sapin(x, z, s) {
    const g = new THREE.Group()
    const tronc = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.6, 5), mat(COULEURS.tronc))
    tronc.position.y = 0.3
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.4, 6), mat(COULEURS.sapin))
    c1.position.y = 1.2
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.1, 6), mat(COULEURS.sapin))
    c2.position.y = 1.8
    g.add(tronc, c1, c2)
    g.traverse((o) => (o.castShadow = true))
    g.position.set(x, 0, z)
    g.scale.setScalar(s)
    scene.add(g)
  }

  // --- Les étapes ---------------------------------------------------------------------------
  const tStations = stations.map((_, i) => trouverT(courbe, i, stations.length))
  const cliquables = []
  const pulsations = []
  const infosEtiquettes = []
  stations.forEach((s, i) => {
    const pos = courbe.getPointAt(tStations[i])
    const g = new THREE.Group()
    g.position.set(pos.x, 0, pos.z)
    const couleur = COULEURS[s.etat]
    const socle = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.2, 0.3, 10), mat(couleur))
    socle.position.y = 0.15
    socle.receiveShadow = true
    g.add(socle)
    if (s.boss) {
      g.add(garage(s.etat))
    } else {
      const mat2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.2, 5), mat(0xdedede))
      mat2.position.set(0.7, 1.1, -0.3)
      const drapeau = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.48, 0.04), mat(couleur))
      drapeau.position.set(1.08, 1.95, -0.3)
      mat2.castShadow = drapeau.castShadow = true
      g.add(mat2, drapeau)
    }
    if (s.etat === 'ouvert') pulsations.push(socle)
    g.traverse((o) => {
      if (o.isMesh) {
        o.userData.id = s.id
        o.userData.ouvert = s.etat !== 'ferme'
        cliquables.push(o)
      }
    })
    scene.add(g)
    const div = document.createElement('div')
    div.className = `carte3d-etiquette ${s.etat}${s.boss ? ' boss' : ''}`
    div.innerHTML = `<b>${s.boss ? 'BOSS' : s.id}</b> ${s.titre}${s.etoiles !== undefined && s.etat === 'fait' ? ` <span class="e">${'★'.repeat(s.etoiles)}${'☆'.repeat(3 - s.etoiles)}</span>` : ''}${s.etat === 'ferme' ? ' 🔒' : ''}`
    div.addEventListener('click', () => s.etat !== 'ferme' && surClic(s.id))
    etiquettes.append(div)
    infosEtiquettes.push({ div, point: new THREE.Vector3(pos.x, s.boss ? 4.4 : 2.7, pos.z) })
  })

  function garage(etat) {
    const g = new THREE.Group()
    const murs = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.8, 2.4), mat(0xf3ece0))
    murs.position.set(0, 1.2, -1.6)
    const toit = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 2.2, 1.2, 4, 1), mat(0xb31434))
    toit.rotation.y = Math.PI / 4
    toit.scale.set(1.05, 1, 0.8)
    toit.position.set(0, 2.7, -1.6)
    const porte = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 0.05), mat(etat === 'fait' ? 0x1f7a4d : 0x2b2b2b))
    porte.position.set(0, 0.9, -0.38)
    const enseigne = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.36, 0.06), mat(0xe51f48))
    enseigne.position.set(0, 1.85, -0.36)
    g.add(murs, toit, porte, enseigne)
    g.traverse((o) => (o.castShadow = true))
    return g
  }

  // --- Marcel -------------------------------------------------------------------------------
  const marcel = bonhomme()
  scene.add(marcel.groupe)
  let tCourant = tStations[Math.max(0, Math.min(depuis ?? position, stations.length - 1))]
  const tCible = tStations[Math.max(0, Math.min(position, stations.length - 1))]
  placer(tCourant, 0)
  const vitesse = (tCible - tCourant) / 3.5 // au plus 3,5 secondes de marche

  function placer(t, phase) {
    const pos = courbe.getPointAt(t)
    const devant = courbe.getPointAt(Math.min(1, t + 0.002))
    const cote = courbe.getTangentAt(t).cross(new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(-0.15)
    marcel.groupe.position.set(pos.x + cote.x, 0.3 + Math.abs(Math.sin(phase * 2)) * 0.08, pos.z + cote.z)
    if (devant.distanceTo(pos) > 0.0001) marcel.groupe.lookAt(devant.x + cote.x, marcel.groupe.position.y, devant.z + cote.z)
  }

  // --- La caméra : on tourne autour à la souris -------------------------------------------------
  const cible = new THREE.Vector3(0, 0, 0)
  let theta = 0.5
  let phi = 0.95
  let distance = 30
  let derniere = null
  let bouge = 0
  const canvas = renderer.domElement
  const surPression = (e) => {
    derniere = { x: e.clientX, y: e.clientY }
    bouge = 0
    canvas.setPointerCapture(e.pointerId)
  }
  const surDeplacement = (e) => {
    if (derniere) {
      const dx = e.clientX - derniere.x
      const dy = e.clientY - derniere.y
      bouge += Math.abs(dx) + Math.abs(dy)
      theta -= dx * 0.006
      phi = Math.max(0.45, Math.min(1.35, phi - dy * 0.005))
      derniere = { x: e.clientX, y: e.clientY }
    } else survol(e)
  }
  const surRelache = (e) => {
    if (derniere && bouge < 6) cliquer(e)
    derniere = null
  }
  const surMolette = (e) => {
    e.preventDefault()
    distance = Math.max(14, Math.min(44, distance + e.deltaY * 0.02))
  }
  canvas.addEventListener('pointerdown', surPression)
  canvas.addEventListener('pointermove', surDeplacement)
  canvas.addEventListener('pointerup', surRelache)
  canvas.addEventListener('wheel', surMolette, { passive: false })

  const rayon = new THREE.Raycaster()
  const souris = new THREE.Vector2()
  function viser(e) {
    const r = canvas.getBoundingClientRect()
    souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
    rayon.setFromCamera(souris, camera)
    return rayon.intersectObjects(cliquables, false)[0]?.object
  }
  function survol(e) {
    const o = viser(e)
    canvas.style.cursor = o && o.userData.ouvert ? 'pointer' : 'grab'
  }
  function cliquer(e) {
    const o = viser(e)
    if (o && o.userData.ouvert) surClic(o.userData.id)
  }

  // --- Taille ------------------------------------------------------------------------------
  function redimensionner() {
    const l = conteneur.clientWidth
    const hgt = conteneur.clientHeight
    renderer.setSize(l, hgt, false)
    canvas.style.width = l + 'px'
    canvas.style.height = hgt + 'px'
    camera.aspect = l / hgt
    distance = Math.max(distance, l < 700 ? 38 : 28)
    camera.updateProjectionMatrix()
  }
  const obs = new ResizeObserver(redimensionner)
  obs.observe(conteneur)
  redimensionner()

  // --- L'animation --------------------------------------------------------------------------
  const horloge = new THREE.Clock()
  let marche = 0
  let image
  const v = new THREE.Vector3()
  function boucle() {
    image = requestAnimationFrame(boucle)
    const dt = Math.min(horloge.getDelta(), 0.05)
    const temps = horloge.elapsedTime

    // Marcel marche jusqu'à l'étape en cours.
    if (tCourant < tCible - 0.0005) {
      tCourant = Math.min(tCible, tCourant + dt * Math.max(0.05, vitesse))
      marche += dt * 9
      placer(tCourant, marche)
      marcel.jambes(Math.sin(marche) * 0.6)
    } else {
      marcel.jambes(0)
      marcel.groupe.position.y = 0.3 + Math.sin(temps * 2) * 0.03
      marcel.salut(Math.sin(temps * 3) * 0.5 + 0.4)
    }
    for (const s of pulsations) s.scale.setScalar(1 + Math.sin(temps * 4) * 0.06)

    if (!derniere) theta += dt * 0.02
    const suivi = v.copy(marcel.groupe.position).multiplyScalar(0.35)
    cible.lerp(suivi, 0.05)
    camera.position.set(cible.x + distance * Math.sin(phi) * Math.sin(theta), distance * Math.cos(phi), cible.z + distance * Math.sin(phi) * Math.cos(theta))
    camera.lookAt(cible)
    renderer.render(scene, camera)

    const l = conteneur.clientWidth
    const hgt = conteneur.clientHeight
    for (const { div, point } of infosEtiquettes) {
      v.copy(point).project(camera)
      const visible = v.z < 1
      div.style.display = visible ? '' : 'none'
      div.style.transform = `translate(-50%, -100%) translate(${((v.x + 1) / 2) * l}px, ${((1 - v.y) / 2) * hgt}px)`
    }
  }
  boucle()

  return {
    detruire() {
      cancelAnimationFrame(image)
      obs.disconnect()
      canvas.removeEventListener('pointerdown', surPression)
      canvas.removeEventListener('pointermove', surDeplacement)
      canvas.removeEventListener('pointerup', surRelache)
      canvas.removeEventListener('wheel', surMolette)
      scene.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose?.()
      })
      renderer.dispose()
    },
  }
}

// Marcel en 3D : des cubes et des sphères.
function bonhomme() {
  const m = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.8 })
  const groupe = new THREE.Group()
  const jambeG = new THREE.Group()
  const jambeD = new THREE.Group()
  const jg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.22), m(0x23456e))
  jg.position.y = -0.27
  const jd = jg.clone()
  jambeG.add(jg)
  jambeD.add(jd)
  jambeG.position.set(-0.13, 0.55, 0)
  jambeD.position.set(0.13, 0.55, 0)
  const corps = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 0.38), m(0x2f5d94))
  corps.position.y = 0.86
  const tete = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), m(0xf2c4a0))
  tete.position.y = 1.42
  const casquette = new THREE.Mesh(new THREE.SphereGeometry(0.285, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m(0xe51f48))
  casquette.position.y = 1.47
  const visiere = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.24), m(0xb31434))
  visiere.position.set(0, 1.5, 0.27)
  const brasG = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), m(0x2f5d94))
  brasG.position.set(-0.42, 0.88, 0)
  const brasD = new THREE.Group()
  const bd = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.5, 0.18), m(0x2f5d94))
  bd.position.y = -0.22
  const cle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.06), m(0x9aa3ad))
  cle.position.set(0, -0.5, 0.08)
  brasD.add(bd, cle)
  brasD.position.set(0.42, 1.1, 0)
  groupe.add(jambeG, jambeD, corps, tete, casquette, visiere, brasG, brasD)
  groupe.traverse((o) => (o.castShadow = true))
  groupe.scale.setScalar(1.15)
  return {
    groupe,
    jambes(a) {
      jambeG.rotation.x = a
      jambeD.rotation.x = -a
    },
    salut(a) {
      brasD.rotation.z = a
    },
  }
}

// Un ruban plat qui suit une courbe : la route.
function ruban(courbe, largeur, materiau) {
  const n = 240
  const positions = []
  const indices = []
  const haut = new THREE.Vector3(0, 1, 0)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const p = courbe.getPointAt(t)
    const cote = courbe.getTangentAt(t).cross(haut).normalize().multiplyScalar(largeur / 2)
    positions.push(p.x + cote.x, 0.1, p.z + cote.z, p.x - cote.x, 0.1, p.z - cote.z)
    if (i < n) {
      const a = i * 2
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  const mesh = new THREE.Mesh(g, materiau)
  mesh.material.side = THREE.DoubleSide
  mesh.receiveShadow = true
  return mesh
}

// Les étapes sont réparties régulièrement le long de la route.
function trouverT(courbe, i, n) {
  return 0.03 + (i / (n - 1)) * 0.94
}

function graine(s) {
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
