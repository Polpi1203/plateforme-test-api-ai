// La carte en 3D : la Suisse romande en maquette, de Genève à Fribourg.
// Les lacs, le Jura, les Alpes, les villes, les onze clients de la tournée,
// et la camionnette de l'agence qui roule de client en client.
//
// Three.js (dans public/vendor/). Si la 3D n'est pas possible, on renvoie null
// et la page affiche la liste des étapes.
//
// C'est une maquette de jeu, pas une carte exacte : les rivages sont approchés,
// les reliefs sont dessinés à la main et leur hauteur est exagérée quatre fois.

import * as THREE from '/vendor/three.min.js'
import { ETAPES } from './tournee.js'

// =============================================================================================
// La géographie : des longitudes et latitudes, converties en kilomètres (1 unité = 1 km)
// =============================================================================================

const LON0 = 6.7
const LAT0 = 46.6
const KX = 76.6 // km par degré de longitude, à cette latitude
const KZ = 111.2 // km par degré de latitude
const EXAG = 4 // les reliefs sont exagérés quatre fois
const xz = ([lon, lat]) => [(lon - LON0) * KX, -(lat - LAT0) * KZ]
const ll = (pts) => pts.map(xz)

// Le bord de la maquette (en km)
const X0 = -52
const X1 = 48
const Z0 = -50
const Z1 = 51
const NX = 144
const NZ = 146
const PX = (X1 - X0) / (NX - 1)
const PZ = (Z1 - Z0) / (NZ - 1)

// Les lacs. niveau = altitude de l'eau au-dessus du Léman, en km.
const LACS = [
  {
    nom: 'Léman',
    niveau: 0,
    pts: ll([
      [6.146, 46.21], [6.15, 46.255], [6.165, 46.283], [6.193, 46.315], [6.24, 46.38], [6.29, 46.425], [6.34, 46.458], [6.4, 46.472],
      [6.46, 46.48], [6.497, 46.506], [6.56, 46.51], [6.63, 46.505], [6.686, 46.5], [6.729, 46.487], [6.78, 46.474], [6.843, 46.46],
      [6.858, 46.452], [6.89, 46.441], [6.912, 46.432], [6.927, 46.414], [6.928, 46.397], [6.89, 46.388], [6.86, 46.384], [6.805, 46.392],
      [6.725, 46.407], [6.65, 46.405], [6.59, 46.402], [6.53, 46.398], [6.48, 46.375], [6.43, 46.365], [6.385, 46.345], [6.355, 46.35],
      [6.326, 46.372], [6.304, 46.362], [6.27, 46.33], [6.245, 46.302], [6.222, 46.276], [6.205, 46.25], [6.178, 46.22], [6.162, 46.203],
    ]),
  },
  {
    nom: 'Neuchâtel',
    niveau: 0.057,
    pts: ll([
      [6.64, 46.784], [6.645, 46.808], [6.7, 46.834], [6.722, 46.849], [6.758, 46.867], [6.775, 46.892], [6.815, 46.917], [6.85, 46.934],
      [6.862, 46.947], [6.88, 46.966], [6.905, 46.982], [6.93, 46.989], [6.96, 46.997], [6.985, 47.004], [7.025, 47.01], [7.035, 46.985],
      [7.02, 46.962], [6.955, 46.922], [6.905, 46.89], [6.85, 46.851], [6.785, 46.818], [6.74, 46.8], [6.66, 46.782],
    ]),
  },
  {
    nom: 'Morat',
    niveau: 0.057,
    pts: ll([[7.118, 46.93], [7.1, 46.912], [7.062, 46.902], [7.025, 46.912], [7.03, 46.93], [7.065, 46.95], [7.105, 46.962], [7.125, 46.948]]),
  },
  {
    nom: 'Gruyère',
    niveau: 0.305,
    pts: ll([[7.088, 46.615], [7.105, 46.62], [7.112, 46.65], [7.12, 46.68], [7.122, 46.705], [7.108, 46.724], [7.096, 46.712], [7.094, 46.685], [7.086, 46.655], [7.08, 46.63]]),
  },
  {
    nom: 'Joux',
    niveau: 0.632,
    pts: ll([[6.222, 46.603], [6.255, 46.628], [6.29, 46.653], [6.31, 46.664], [6.305, 46.65], [6.27, 46.621], [6.236, 46.598]]),
  },
]
for (const lac of LACS) {
  const xs = lac.pts.map((p) => p[0])
  const zs = lac.pts.map((p) => p[1])
  lac.boite = { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }
}

// Le pied du Jura (le Jura est au nord-ouest de cette ligne) et le front des Alpes (au sud-est).
const JURA = ll([[5.9, 46.2], [6.1, 46.38], [6.2, 46.45], [6.32, 46.55], [6.44, 46.65], [6.53, 46.74], [6.62, 46.83], [6.7, 46.866], [6.8, 46.921], [6.88, 46.986], [6.96, 47.036], [7.1, 47.12], [7.35, 47.27]])
const ALPES = ll([
  [5.9, 46.08], [6.1, 46.12], [6.22, 46.18], [6.32, 46.26], [6.42, 46.31], [6.55, 46.355], [6.68, 46.372], [6.8, 46.378], [6.87, 46.372],
  [6.95, 46.4], [6.945, 46.43], [6.925, 46.47], [6.97, 46.52], [7.03, 46.555], [7.1, 46.57], [7.2, 46.62], [7.3, 46.67], [7.5, 46.74],
])
// La vallée du Rhône, creusée dans les Alpes, et les rivières dessinées par-dessus.
const RHONE_VALLEE = ll([[6.89, 46.392], [6.925, 46.36], [6.955, 46.325], [6.975, 46.29], [7.0, 46.26], [7.005, 46.22], [7.03, 46.17], [7.07, 46.1]])
const RIVIERES = [
  RHONE_VALLEE,
  ll([[6.142, 46.206], [6.12, 46.201], [6.09, 46.19], [6.05, 46.175], [6.0, 46.16]]),
  ll([[7.108, 46.722], [7.12, 46.745], [7.135, 46.77], [7.158, 46.79], [7.168, 46.812], [7.18, 46.84], [7.2, 46.88], [7.21, 46.92], [7.23, 46.97], [7.25, 47.06]]),
  ll([[6.5, 46.7], [6.53, 46.724], [6.58, 46.752], [6.63, 46.774], [6.645, 46.783]]),
  ll([[7.035, 46.997], [7.06, 47.02], [7.09, 47.045], [7.12, 47.07]]),
]

// Les villes : [nom, lon, lat, rayon en km, nombre de maisons, grande ville]
const VILLES = [
  ['Genève', 6.14, 46.2, 3.1, 330, true],
  ['Lausanne', 6.63, 46.53, 2.5, 290, true],
  ['Fribourg', 7.16, 46.8, 1.9, 160, false],
  ['Neuchâtel', 6.93, 47.0, 1.6, 140, false],
  ['Vevey', 6.85, 46.468, 1.2, 95, false],
  ['Montreux', 6.912, 46.44, 1.2, 95, false],
  ['Yverdon', 6.645, 46.774, 1.5, 120, false],
  ['Nyon', 6.235, 46.39, 1.1, 75, false],
  ['Bulle', 7.057, 46.619, 1.2, 85, false],
  ['Morges', 6.495, 46.515, 1.0, 65, false],
  ['Thonon', 6.48, 46.366, 1.3, 85, false],
  ['Évian', 6.59, 46.395, 0.9, 50, false],
  ['Rolle', 6.338, 46.465, 0.6, 30, false],
  ['Gruyères', 7.082, 46.586, 0.35, 16, false],
  ['Auvernier', 6.878, 46.977, 0.5, 24, false],
  ['Estavayer', 6.852, 46.845, 0.55, 28, false],
  ['Payerne', 6.938, 46.82, 0.8, 45, false],
  ['Morat', 7.123, 46.925, 0.55, 28, false],
  ['Aigle', 6.968, 46.318, 0.7, 36, false],
  ['Châtel-Saint-Denis', 6.9, 46.527, 0.6, 24, false],
  ['Orbe', 6.532, 46.725, 0.6, 28, false],
  ['Romont', 6.918, 46.696, 0.5, 20, false],
  ['Annemasse', 6.245, 46.197, 1.1, 60, false],
].map(([nom, lon, lat, rayon, maisons, grande]) => {
  const [x, z] = xz([lon, lat])
  return { nom, x, z, rayon, maisons, grande }
})

// La route de la tournée : départ de l'agence à Lausanne, puis vers chaque client.
// Chaque tronçon se termine sur l'étape correspondante.
const TRONCONS = {
  1: [[6.66, 46.535], [6.72, 46.53], [6.78, 46.515], [6.83, 46.51], [6.875, 46.525], [6.91, 46.555], [6.96, 46.595], [7.01, 46.614]],
  2: [[7.074, 46.604]],
  3: [[7.06, 46.592], [7.01, 46.6], [6.96, 46.588], [6.925, 46.56], [6.9, 46.53], [6.895, 46.5], [6.905, 46.468]],
  4: [[6.89, 46.452], [6.865, 46.461]],
  5: [[6.85, 46.49], [6.87, 46.53], [6.92, 46.58], [6.98, 46.63], [7.03, 46.67], [7.07, 46.71], [7.1, 46.75], [7.13, 46.785]],
  6: [[7.165, 46.805]],
  7: [[7.17, 46.83], [7.15, 46.87], [7.145, 46.92], [7.14, 46.955], [7.11, 46.985], [7.06, 47.015], [7.03, 47.021], [6.99, 47.017], [6.95, 47.006], [6.91, 46.992]],
  8: [[6.85, 46.953], [6.815, 46.93], [6.78, 46.905], [6.745, 46.881], [6.7, 46.851], [6.66, 46.829], [6.635, 46.812], [6.624, 46.792]],
  9: [[6.647, 46.771]],
  10: [[6.64, 46.763], [6.6, 46.745], [6.55, 46.71], [6.52, 46.66], [6.5, 46.6], [6.48, 46.55], [6.44, 46.517], [6.38, 46.49], [6.32, 46.47], [6.28, 46.44], [6.25, 46.41]],
  11: [[6.215, 46.37], [6.192, 46.34], [6.17, 46.31], [6.15, 46.28], [6.138, 46.245], [6.134, 46.218]],
}

// Les noms posés sur la carte
const NOMS = [
  ['Lac Léman', 6.52, 46.44, 'lac'],
  ['Lac de Neuchâtel', 6.8, 46.873, 'lac'],
  ['Lac de Morat', 7.075, 46.93, 'lac petit'],
  ['Jura', 6.36, 46.7, 'relief'],
  ['Alpes', 7.16, 46.38, 'relief'],
  ['Préalpes', 7.25, 46.6, 'relief petit'],
  ['France', 6.4, 46.235, 'pays'],
  ['Lausanne · l’agence', 6.633, 46.525, 'depart'],
]

// =============================================================================================
// Petits outils : bruit, distances, couleurs
// =============================================================================================

function hache(i, j) {
  let n = (Math.imul(i | 0, 374761393) + Math.imul(j | 0, 668265263)) | 0
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  n ^= n >>> 16
  return (n >>> 0) / 4294967296
}
function bruit(x, z) {
  const i = Math.floor(x)
  const j = Math.floor(z)
  const fx = x - i
  const fz = z - j
  const u = fx * fx * (3 - 2 * fx)
  const v = fz * fz * (3 - 2 * fz)
  const a = hache(i, j)
  const b = hache(i + 1, j)
  const c = hache(i, j + 1)
  const d = hache(i + 1, j + 1)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
function fbm(x, z, octaves = 4) {
  let s = 0
  let amp = 0.5
  let f = 1
  let total = 0
  for (let k = 0; k < octaves; k++) {
    s += amp * bruit(x * f + k * 17.3, z * f - k * 9.1)
    total += amp
    amp *= 0.5
    f *= 2.03
  }
  return s / total
}
function cretes(x, z) {
  let s = 0
  let amp = 0.5
  let f = 1
  let total = 0
  for (let k = 0; k < 4; k++) {
    const n = 1 - Math.abs(2 * bruit(x * f + 5.2 * k, z * f + 1.7 * k) - 1)
    s += amp * n * n
    total += amp
    amp *= 0.5
    f *= 2.1
  }
  return s / total
}
const lisse = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
const borne = (x, a, b) => Math.min(b, Math.max(a, x))

function distSegment(x, z, ax, az, bx, bz) {
  const dx = bx - ax
  const dz = bz - az
  const t = borne(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1)
  return Math.hypot(x - (ax + t * dx), z - (az + t * dz))
}
// Distance à une ligne, positive à droite du sens de la ligne (au sud quand elle va vers l'est).
function distLigne(pts, x, z) {
  let best = Infinity
  let signe = 1
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i]
    const [bx, bz] = pts[i + 1]
    const d = distSegment(x, z, ax, az, bx, bz)
    if (d < best) {
      best = d
      signe = (bx - ax) * (z - az) - (bz - az) * (x - ax) >= 0 ? 1 : -1
    }
  }
  return best * signe
}
// Distance au rivage d'un lac : négative dans l'eau.
function distLac(lac, x, z) {
  const b = lac.boite
  const dehors = Math.max(b.x0 - x, x - b.x1, b.z0 - z, z - b.z1, 0)
  if (dehors > 4) return dehors
  const p = lac.pts
  let d = Infinity
  let dedans = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, zi] = p[i]
    const [xj, zj] = p[j]
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) dedans = !dedans
    d = Math.min(d, distSegment(x, z, xi, zi, xj, zj))
  }
  return dedans ? -d : d
}

// =============================================================================================
// Le relief
// =============================================================================================

// Altitude (km au-dessus du Léman) d'un point, et ce qui l'entoure.
function relief(x, z, info) {
  let hk = 0.1 + 0.28 * fbm(x / 16 + 11, z / 16 - 7) + 0.1 * fbm(x / 5, z / 5)
  const dj = -distLigne(JURA, x, z)
  const da = distLigne(ALPES, x, z)
  if (dj > -2) {
    const phase = ((dj - 4) * Math.PI * 2) / 7.5 + (fbm(x / 14 + 2, z / 14 - 6) - 0.5) * 5
    const crete = (0.55 + 0.3 * Math.cos(phase)) * (1 - 0.35 * lisse(9, 20, dj))
    hk += lisse(-1.5, 3, dj) * crete * (0.85 + 0.3 * fbm(x / 9 - 3, z / 9 + 5)) + 0.1 * fbm(x / 3, z / 3) * lisse(0, 3, dj)
  }
  if (da > -1.5) {
    const dc = Math.min(da, 16)
    hk += 0.75 * (lisse(-0.5, 4.5, da) * (0.9 + dc * 0.05) + cretes(x / 6, z / 6) * lisse(0, 6, da) * (0.45 + dc * 0.04))
  }
  const dv = Math.abs(distLigne(RHONE_VALLEE, x, z))
  if (dv < 4.5) hk = 0.03 + (hk - 0.03) * lisse(1.2, 4.5, dv)
  let sd = 99
  let lac = -1
  for (let i = 0; i < LACS.length; i++) {
    const d = distLac(LACS[i], x, z)
    if (d < sd) {
      sd = d
      lac = i
    }
  }
  if (lac >= 0 && sd < 2.5) {
    const n = LACS[lac].niveau
    if (sd < 0) hk = n - 0.006 - Math.min(-sd, 3) * 0.035
    else {
      const t = lisse(0, 2.5, sd)
      hk = (n + 0.012) * (1 - t) + Math.max(hk, n + 0.012 + 0.03 * sd) * t
    }
  }
  if (info) {
    info.dj = dj
    info.da = da
    info.sd = sd
    info.lac = lac
  }
  return hk
}

const C = (hex) => new THREE.Color(hex)
const TEINTES = {
  neige: C(0xf3f6f9),
  neigeOmbre: C(0xdfe7ef),
  roches: [C(0x8a8378), C(0x7a7268), C(0x9a9083), C(0x857c70)],
  alpage: C(0x8fae62),
  foret: C(0x3f6f40),
  foretSombre: C(0x335e37),
  paturage: C(0x86ad5c),
  sable: C(0xdccfa2),
  ville: C(0xc9c1b1),
  vigne: [C(0xb39a55), C(0x9c8a4a), C(0xa79552)],
  champs: [C(0x9cc46b), C(0x8fbd5e), C(0xa9cc72), C(0x86b052), C(0xb8cf7d), C(0xc4b67c), C(0x9fbf63), C(0x92b85c)],
  hautFond: C(0x8fcfc4),
  fond: C(0x1f5683),
}

function estForet(x, z, y, dj, da) {
  if (da > 0.5) return y < 4.3 && fbm(x / 4 + 20, z / 4) > 0.4
  if (dj > 0.3) return fbm(x / 4 - 9, z / 4 + 2) > 0.47
  return fbm(x / 7 + 3, z / 7 - 4) > 0.63
}
function estVigne(x, z, sd, lac, dj) {
  const lon = x / KX + LON0
  const lat = LAT0 - z / KZ
  if (lac === 0 && lat > 46.45 && lon > 6.66 && lon < 6.84 && sd > 0.25 && sd < 2.8) return true // Lavaux
  if (lac === 0 && lat > 46.42 && lon > 6.28 && lon < 6.49 && sd > 0.8 && sd < 4) return true // La Côte
  if (lac === 1 && lon > 6.72 && lon < 6.99 && dj > -2.8 && sd > 0.25 && sd < 2.6) return true // Neuchâtel
  if (lac === 2 && lat > 46.94 && sd > 0.2 && sd < 1.5) return true // le Vully
  return false
}
function villeProche(x, z) {
  for (const v of VILLES) if (Math.hypot(x - v.x, z - v.z) < v.rayon * 0.62) return true
  return false
}

function teinteSol(x, z, y, ny, sd, lac, dj, da, graine) {
  const hk = y / EXAG
  if (lac >= 0 && sd < 0.3 && hk < LACS[lac].niveau + 0.001) {
    return TEINTES.hautFond.clone().lerp(TEINTES.fond, borne((LACS[lac].niveau - hk) / 0.1, 0, 1))
  }
  const n1 = fbm(x / 3.1, z / 3.1)
  const neige = (da > 0.5 ? 6.9 : 5.3) + (n1 - 0.5) * 1.6
  if (y > neige && ny > 0.5) return ny > 0.78 ? TEINTES.neige : TEINTES.neigeOmbre
  if (da > 1.5 && (y > 5.3 + (n1 - 0.5) * 1.4 || (ny < 0.5 && y > 2.6))) return TEINTES.roches[(graine * 4) | 0]
  if (lac >= 0 && sd < 0.45 && hk < LACS[lac].niveau + 0.05) return TEINTES.sable
  if (villeProche(x, z)) return TEINTES.ville
  if (estVigne(x, z, sd, lac, dj)) return TEINTES.vigne[(graine * 3) | 0]
  if (estForet(x, z, y, dj, da)) return graine > 0.5 ? TEINTES.foret : TEINTES.foretSombre
  if (da > 1 && y > 3.6) return TEINTES.alpage
  if (dj > 0.5) return TEINTES.paturage
  const pi = Math.floor(x / 2.3 + fbm(x / 2, z / 2) * 0.8)
  const pj = Math.floor(z / 1.9 + fbm(z / 2, x / 2) * 0.8)
  return TEINTES.champs[(hache(pi, pj) * TEINTES.champs.length) | 0]
}

// =============================================================================================
// La carte
// =============================================================================================

export function creerCarte3D(conteneur, { stations, position, depuis, surClic }) {
  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  } catch {
    return null
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  conteneur.append(renderer.domElement)
  const calque = document.createElement('div')
  calque.className = 'carte3d-etiquettes'
  conteneur.append(calque)

  const scene = new THREE.Scene()
  scene.background = degradeCiel()
  scene.fog = new THREE.Fog(0xdcecf6, 170, 330)
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 600)

  // --- La lumière : un soleil d'après-midi, au sud-ouest --------------------------------------
  scene.add(new THREE.HemisphereLight(0xe4f1ff, 0x5b6e45, 1.25))
  const soleil = new THREE.DirectionalLight(0xfff0d6, 2.7)
  soleil.position.set(-45, 70, 38)
  soleil.target.position.set(0, 0, 0)
  soleil.castShadow = true
  soleil.shadow.mapSize.set(2048, 2048)
  Object.assign(soleil.shadow.camera, { left: -78, right: 78, top: 78, bottom: -78, near: 10, far: 200 })
  soleil.shadow.bias = -0.0004
  soleil.shadow.normalBias = 0.04
  scene.add(soleil, soleil.target)

  const materiaux = new Map()
  const mat = (couleur, extra = {}) => {
    const cle = couleur + JSON.stringify(extra)
    if (!materiaux.has(cle)) materiaux.set(cle, new THREE.MeshStandardMaterial({ color: couleur, flatShading: true, roughness: 0.85, ...extra }))
    return materiaux.get(cle)
  }
  const hasard = graine(20261209)

  // --- Le terrain ----------------------------------------------------------------------------
  const H = new Float32Array(NX * NZ)
  const SD = new Float32Array(NX * NZ)
  const LAC = new Int8Array(NX * NZ)
  const DJ = new Float32Array(NX * NZ)
  const DA = new Float32Array(NX * NZ)
  const info = {}
  for (let j = 0; j < NZ; j++) {
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i
      const x = X0 + i * PX
      const z = Z0 + j * PZ
      let y = relief(x, z, info) * EXAG
      if (info.sd > 0.7) y += (hache(i * 3 + 1, j * 5 + 2) - 0.5) * 0.08
      H[k] = y
      SD[k] = info.sd
      LAC[k] = info.lac
      DJ[k] = info.dj
      DA[k] = info.da
    }
  }
  const diagonale = (i, j) => hache(i * 7 + 3, j * 13 + 1) > 0.5

  // La hauteur exacte du terrain dessiné, n'importe où (pour poser la route, les maisons…).
  function sol(x, z) {
    const fi = borne((x - X0) / PX, 0, NX - 1.0001)
    const fj = borne((z - Z0) / PZ, 0, NZ - 1.0001)
    const i = Math.floor(fi)
    const j = Math.floor(fj)
    const u = fi - i
    const v = fj - j
    const h00 = H[j * NX + i]
    const h10 = H[j * NX + i + 1]
    const h01 = H[(j + 1) * NX + i]
    const h11 = H[(j + 1) * NX + i + 1]
    if (diagonale(i, j)) {
      if (u + v < 1) return h00 + (h10 - h00) * u + (h01 - h00) * v
      return h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v)
    }
    if (u > v) return h00 + (h10 - h00) * u + (h11 - h10) * v
    return h00 + (h11 - h01) * u + (h01 - h00) * v
  }
  function niveauEau(x, z) {
    for (const lac of LACS) if (distLac(lac, x, z) < 0) return lac.niveau * EXAG
    return null
  }
  const surface = (x, z) => Math.max(sol(x, z), niveauEau(x, z) ?? -99)

  // Un ruban posé sur le terrain : la route, les rivières. Chaque bord suit le sol.
  function ruban(points, largeur, materiau, dessus) {
    const pos = []
    const idx = []
    for (let q = 0; q < points.length; q++) {
      const [ax, az] = points[Math.max(0, q - 1)]
      const [bx, bz] = points[Math.min(points.length - 1, q + 1)]
      const l = Math.hypot(bx - ax, bz - az) || 1
      const sx = (-(bz - az) / l) * (largeur / 2)
      const sz = ((bx - ax) / l) * (largeur / 2)
      const [x, z] = points[q]
      pos.push(x + sx, surface(x + sx, z + sz) + dessus, z + sz, x - sx, surface(x - sx, z - sz) + dessus, z - sz)
      if (q < points.length - 1) {
        const a = q * 2
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
    const m = new THREE.Mesh(g, materiau)
    m.receiveShadow = true
    return m
  }

  {
    const pos = []
    const col = []
    const a = new THREE.Vector3()
    const b = new THREE.Vector3()
    const c = new THREE.Vector3()
    const n = new THREE.Vector3()
    const tri = (k1, k2, k3) => {
      const ks = [k1, k2, k3]
      const p = ks.map((k) => [X0 + (k % NX) * PX, H[k], Z0 + Math.floor(k / NX) * PZ])
      a.set(...p[0])
      b.set(...p[1])
      c.set(...p[2])
      n.subVectors(c, b).cross(a.clone().sub(b)).normalize()
      if (n.y < 0) n.negate()
      const cx = (p[0][0] + p[1][0] + p[2][0]) / 3
      const cy = (p[0][1] + p[1][1] + p[2][1]) / 3
      const cz = (p[0][2] + p[1][2] + p[2][2]) / 3
      let kmin = k1
      for (const k of ks) if (SD[k] < SD[kmin]) kmin = k
      const sd = (SD[k1] + SD[k2] + SD[k3]) / 3
      const dj = (DJ[k1] + DJ[k2] + DJ[k3]) / 3
      const da = (DA[k1] + DA[k2] + DA[k3]) / 3
      const g = hache(k1 * 3 + k2, k3)
      const t = teinteSol(cx, cz, cy, n.y, Math.min(sd, SD[kmin] + 0.35), LAC[kmin], dj, da, g)
      const varie = 0.94 + 0.12 * hache(k2, k1 + 7)
      // Les trois sommets dans le sens qui fait regarder la face vers le haut
      const ordre = (b.clone().sub(a)).cross(c.clone().sub(a)).y > 0 ? [0, 1, 2] : [0, 2, 1]
      for (const o of ordre) {
        pos.push(...p[o])
        col.push(t.r * varie, t.g * varie, t.b * varie)
      }
    }
    for (let j = 0; j < NZ - 1; j++) {
      for (let i = 0; i < NX - 1; i++) {
        const k00 = j * NX + i
        const k10 = k00 + 1
        const k01 = k00 + NX
        const k11 = k01 + 1
        if (diagonale(i, j)) {
          tri(k00, k10, k01)
          tri(k10, k11, k01)
        } else {
          tri(k00, k10, k11)
          tri(k00, k11, k01)
        }
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    const terrain = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95 }))
    terrain.receiveShadow = true
    terrain.castShadow = true
    scene.add(terrain)
  }

  // Les flancs de la maquette, comme une tranche de terre.
  {
    const pos = []
    const col = []
    const terre = C(0x7b5c40)
    const herbe = C(0x5d4632)
    const bas = -4.5
    const bord = (points) => {
      for (let q = 0; q < points.length - 1; q++) {
        const [x1, z1] = points[q]
        const [x2, z2] = points[q + 1]
        const y1 = Math.max(sol(x1, z1), niveauEau(x1, z1) ?? -99)
        const y2 = Math.max(sol(x2, z2), niveauEau(x2, z2) ?? -99)
        const m1 = y1 - 0.5
        const m2 = y2 - 0.5
        const quad = (ya1, ya2, yb1, yb2, couleur) => {
          pos.push(x1, ya1, z1, x2, ya2, z2, x2, yb2, z2, x1, ya1, z1, x2, yb2, z2, x1, yb1, z1)
          for (let r = 0; r < 6; r++) col.push(couleur.r, couleur.g, couleur.b)
        }
        quad(y1, y2, m1, m2, herbe)
        quad(m1, m2, bas, bas, terre)
      }
    }
    const ligne = (xa, za, xb, zb, n) => Array.from({ length: n + 1 }, (_, q) => [xa + ((xb - xa) * q) / n, za + ((zb - za) * q) / n])
    bord(ligne(X0, Z1, X1, Z1, NX - 1))
    bord(ligne(X1, Z1, X1, Z0, NZ - 1))
    bord(ligne(X1, Z0, X0, Z0, NX - 1))
    bord(ligne(X0, Z0, X0, Z1, NZ - 1))
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    g.computeVertexNormals()
    scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1, side: THREE.DoubleSide })))
  }

  // --- L'eau ---------------------------------------------------------------------------------
  const eau = new THREE.MeshStandardMaterial({ color: 0x3b8fd0, transparent: true, opacity: 0.8, roughness: 0.12, metalness: 0.15 })
  for (const lac of LACS) {
    const forme = new THREE.Shape(elargir(lac.pts, 0.55).map(([x, z]) => new THREE.Vector2(x, -z)))
    const g = new THREE.ShapeGeometry(forme)
    g.rotateX(-Math.PI / 2)
    const m = new THREE.Mesh(g, eau)
    m.position.y = lac.niveau * EXAG
    m.receiveShadow = true
    scene.add(m)
  }
  const dansCarte = ([x, z]) => x > X0 + 0.3 && x < X1 - 0.3 && z > Z0 + 0.3 && z < Z1 - 0.3
  for (const r of RIVIERES) scene.add(ruban(echantillonner(r, 0.3).filter(dansCarte), 0.32, mat(0x4f9bd4, { roughness: 0.3 }), 0.05))

  // --- La forêt, les vignes ------------------------------------------------------------------
  {
    const sapins = []
    const feuillus = []
    for (let j = 0; j < NZ - 1; j++) {
      for (let i = 0; i < NX - 1; i++) {
        for (let essai = 0; essai < 2; essai++) {
          const x = X0 + (i + hache(i * 5 + essai, j * 3)) * PX
          const z = Z0 + (j + hache(i * 7, j * 11 + essai)) * PZ
          const k = j * NX + i
          const y = sol(x, z)
          if (SD[k] < 0.5 || villeProche(x, z)) continue
          const foret = estForet(x, z, y, DJ[k], DA[k])
          const p = hache(i * 13 + essai, j * 17)
          if (foret ? p > 0.55 : p > 0.02) continue
          if (y > 5 + (fbm(x / 3.1, z / 3.1) - 0.5) * 1.2) continue
          const montagne = DJ[k] > 0.3 || DA[k] > 0.5
          const s = 0.75 + hache(j, i * 3 + essai) * 0.55
          ;(montagne || hache(i, j + essai) > 0.45 ? sapins : feuillus).push([x, y, z, s])
        }
      }
    }
    const sapinG = new THREE.ConeGeometry(0.3, 0.95, 6)
    sapinG.translate(0, 0.42, 0)
    const feuilluG = new THREE.IcosahedronGeometry(0.32, 0)
    feuilluG.translate(0, 0.38, 0)
    scene.add(instances(sapinG, sapins, [0x2f5f38, 0x376b3d, 0x2b5532, 0x40733f]))
    scene.add(instances(feuilluG, feuillus, [0x6f8f3c, 0x8a8a3e, 0x7a9a45, 0x9a7f3a]))

    // Des rangs de vigne sur les coteaux
    const rangs = []
    for (let q = 0; q < 2600 && rangs.length < 700; q++) {
      const x = X0 + hasard() * (X1 - X0)
      const z = Z0 + hasard() * (Z1 - Z0)
      const i = Math.round((x - X0) / PX)
      const j = Math.round((z - Z0) / PZ)
      const k = j * NX + i
      if (!estVigne(x, z, SD[k], LAC[k], DJ[k])) continue
      rangs.push([x, sol(x, z), z, 1])
    }
    const rangG = new THREE.BoxGeometry(0.5, 0.08, 0.06)
    rangG.translate(0, 0.05, 0)
    scene.add(instances(rangG, rangs, [0x5d4a2a, 0x6b5530], false))
  }

  // --- Les villes ----------------------------------------------------------------------------
  {
    const maisons = []
    const toits = []
    const tours = []
    for (const v of VILLES) {
      let posees = 0
      for (let essai = 0; essai < v.maisons * 4 && posees < v.maisons; essai++) {
        const r = v.rayon * Math.pow(hasard(), 0.75)
        const a = hasard() * Math.PI * 2
        const x = v.x + Math.cos(a) * r
        const z = v.z + Math.sin(a) * r
        const y = sol(x, z)
        if (niveauEau(x, z) !== null || y < 0.1) continue
        if (Math.abs(sol(x + 0.15, z) - sol(x - 0.15, z)) > 0.35) continue
        const centre = 1 - r / v.rayon
        if (v.grande && centre > 0.55 && hasard() < 0.35) {
          tours.push({ x, y, z, l: 0.3 + hasard() * 0.15, h: 0.5 + hasard() * 0.6 * centre, a })
        } else {
          const l = 0.2 + hasard() * 0.14
          const h = 0.16 + hasard() * 0.1
          maisons.push({ x, y, z, l, h, a })
          toits.push({ x, y: y + h, z, l, h: 0.16 + hasard() * 0.06, a })
        }
        posees++
      }
    }
    const boite = new THREE.BoxGeometry(1, 1, 1)
    boite.translate(0, 0.5, 0)
    const toit = new THREE.ConeGeometry(0.74, 1, 4)
    toit.rotateY(Math.PI / 4)
    toit.translate(0, 0.5, 0)
    scene.add(batiments(boite, maisons, [0xf4efe6, 0xefe3cc, 0xe8d9c0, 0xf6f1ea, 0xe9e2d8, 0xf1d9b5, 0xe4d6c4]))
    scene.add(batiments(toit, toits, [0xb4553a, 0xa3472f, 0x8e3b2a, 0x6d6a6a, 0xc0643e, 0x9c4a33]))
    scene.add(batiments(boite, tours, [0xd9dde2, 0xc9d3dc, 0xe6e1d8, 0xbfc9d3]))
  }

  // --- Les monuments ------------------------------------------------------------------------
  const animes = []
  const poser = (objet, lon, lat, { echelle = 1, rotation = 0, surEau = false } = {}) => {
    const [x, z] = xz([lon, lat])
    objet.position.set(x, surEau ? (niveauEau(x, z) ?? 0) : sol(x, z) - 0.02, z)
    objet.scale.setScalar(echelle)
    objet.rotation.y = rotation
    objet.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    scene.add(objet)
    return objet
  }
  // Genève : le jet d'eau
  {
    const g = new THREE.Group()
    const jet = new THREE.Mesh(new THREE.ConeGeometry(0.16, 4.2, 8, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, emissive: 0xbfdcff, emissiveIntensity: 0.35 }))
    jet.position.y = 2.1
    const panache = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }))
    panache.position.y = 4.15
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.06, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }))
    g.add(jet, panache, base)
    poser(g, 6.158, 46.211, { surEau: true })
    jet.castShadow = panache.castShadow = false
    animes.push((t) => {
      jet.scale.set(1, 0.96 + Math.sin(t * 5) * 0.04, 1)
      panache.scale.setScalar(1 + Math.sin(t * 3.3) * 0.12)
      panache.position.y = 4.1 + Math.sin(t * 5) * 0.08
    })
  }
  // Lausanne : la cathédrale et l'agence
  {
    const g = new THREE.Group()
    g.add(boiteM([1.2, 0.55, 0.5], [0, 0.27, 0], 0xcbbfa8))
    g.add(boiteM([0.32, 1.1, 0.32], [0.5, 0.55, 0], 0xc2b59c))
    g.add(coneM(0.26, 0.55, 4, [0.5, 1.37, 0], 0x5f7f78))
    g.add(boiteM([0.36, 0.7, 0.36], [-0.35, 0.35, 0], 0xc2b59c))
    g.add(coneM(0.3, 0.38, 4, [-0.35, 0.89, 0], 0x5f7f78))
    poser(g, 6.636, 46.523, { echelle: 1.3, rotation: 0.2 })
    const agence = new THREE.Group()
    agence.add(boiteM([0.9, 1.0, 0.7], [0, 0.5, 0], 0x2a3140))
    agence.add(boiteM([0.92, 0.12, 0.72], [0, 0.82, 0], 0xe51f48))
    agence.add(boiteM([0.86, 0.06, 0.66], [0, 1.03, 0], 0xf4f1ea))
    poser(agence, 6.618, 46.518, { echelle: 1.3 })
  }
  // Vevey : la fourchette dans le lac
  {
    const g = new THREE.Group()
    const metal = { metalness: 0.85, roughness: 0.25 }
    g.add(boiteM([0.12, 2.0, 0.08], [0, 1.0, 0], 0xd5d9de, metal))
    g.add(boiteM([0.5, 0.14, 0.08], [0, 2.05, 0], 0xd5d9de, metal))
    for (let q = 0; q < 4; q++) g.add(boiteM([0.06, 0.7, 0.06], [-0.21 + q * 0.14, 2.45, 0], 0xd5d9de, metal))
    g.rotation.z = 0.06
    poser(g, 6.842, 46.457, { surEau: true, echelle: 1.1, rotation: 0.5 })
  }
  // Montreux : le château de Chillon, sur son rocher
  {
    const g = new THREE.Group()
    g.add(cylindreM(0.7, 0.85, 0.3, 8, [0, 0.05, 0], 0x8b8a84))
    g.add(boiteM([1.1, 0.42, 0.55], [0, 0.4, 0], 0xd8d0bf))
    g.add(boiteM([0.3, 0.9, 0.3], [0.05, 0.6, 0], 0xd8d0bf))
    g.add(coneM(0.25, 0.4, 4, [0.05, 1.25, 0], 0x8e3b2a))
    for (const [x, z] of [[-0.5, 0.2], [0.5, 0.2], [-0.45, -0.22], [0.5, -0.22]]) {
      g.add(cylindreM(0.11, 0.11, 0.6, 8, [x, 0.5, z], 0xd8d0bf))
      g.add(coneM(0.15, 0.3, 8, [x, 0.95, z], 0x8e3b2a))
    }
    poser(g, 6.925, 46.412, { surEau: true, echelle: 1.25, rotation: -0.9 })
  }
  // Châteaux : Gruyères, Yverdon, Nyon, Neuchâtel
  poser(chateau(0xe6dccb, 0x8e3b2a), 7.083, 46.584, { echelle: 1.1, rotation: 0.4 })
  poser(chateau(0xd9cdb6, 0x7a3626), 6.643, 46.779, { echelle: 1.1 })
  poser(chateau(0xf3efe7, 0x9c4a33), 6.238, 46.384, { echelle: 1.1, rotation: 0.3 })
  poser(chateau(0xe3c98f, 0x8e3b2a), 6.928, 46.993, { echelle: 1.0, rotation: -0.4 })
  // Fribourg : la cathédrale et le pont sur la Sarine
  {
    const g = new THREE.Group()
    g.add(boiteM([0.9, 0.5, 0.45], [0, 0.25, 0], 0xa7a08f))
    g.add(boiteM([0.38, 1.6, 0.38], [0.45, 0.8, 0], 0x9e977f))
    g.add(boiteM([0.3, 0.12, 0.3], [0.45, 1.66, 0], 0x8b846f))
    poser(g, 7.162, 46.806, { echelle: 1.3 })
    const pont = new THREE.Group()
    pont.add(boiteM([2.4, 0.1, 0.25], [0, 0.6, 0], 0xd6d3cc))
    for (const x of [-0.8, 0, 0.8]) pont.add(boiteM([0.12, 0.6, 0.2], [x, 0.3, 0], 0xd6d3cc))
    poser(pont, 7.168, 46.812, { rotation: 0.6 })
  }
  // Bulle : le garage
  {
    const g = new THREE.Group()
    g.add(boiteM([1.2, 0.55, 0.8], [0, 0.27, 0], 0xf3ece0))
    g.add(boiteM([1.24, 0.12, 0.84], [0, 0.6, 0], 0xb31434))
    g.add(boiteM([0.5, 0.36, 0.04], [0, 0.2, 0.41], 0x2b2b2b))
    g.add(boiteM([0.9, 0.14, 0.05], [0, 0.48, 0.42], 0xe51f48))
    poser(g, 7.05, 46.623, { echelle: 1.2, rotation: 0.3 })
  }
  // Yverdon : les bains thermaux (une piscine fumante)
  {
    const g = new THREE.Group()
    g.add(boiteM([1.0, 0.25, 0.7], [0, 0.12, 0], 0xece6da))
    g.add(boiteM([0.8, 0.04, 0.5], [0, 0.26, 0], 0x5ec7d9))
    poser(g, 6.665, 46.768, { echelle: 1.1 })
  }

  // --- La route de la tournée ----------------------------------------------------------------
  // Une étape ajoutée à la main (sans position dans tournee.js) se pose à côté de la précédente.
  const POSITIONS = {}
  stations.forEach((s, i) => {
    const avant = i > 0 ? POSITIONS[stations[i - 1].id] : ETAPES.depart
    POSITIONS[s.id] = ETAPES[s.id] ?? { ville: 'Sur la route', client: s.titre, lon: avant.lon + 0.03, lat: avant.lat + 0.02 }
  })
  const ordre = stations.map((s) => s.id)
  const passages = [xz([ETAPES.depart.lon, ETAPES.depart.lat])]
  const indexEtapes = []
  for (const id of ordre) {
    for (const p of TRONCONS[id] ?? []) passages.push(xz(p))
    const e = POSITIONS[id]
    passages.push(xz([e.lon, e.lat]))
    indexEtapes.push(passages.length - 1)
  }
  const courbe = new THREE.CatmullRomCurve3(passages.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal')
  const longueur = courbe.getLength()
  const nPoints = Math.ceil(longueur / 0.25)
  const route = courbe.getSpacedPoints(nPoints).map((p) => [p.x, p.z])
  // La distance parcourue (en km) jusqu'à chaque point, et jusqu'à chaque étape
  const cumul = [0]
  for (let q = 1; q < route.length; q++) cumul.push(cumul[q - 1] + Math.hypot(route[q][0] - route[q - 1][0], route[q][1] - route[q - 1][1]))
  const kmEtape = indexEtapes.map((idx) => {
    const [ex, ez] = passages[idx]
    let best = 0
    let d = Infinity
    for (let q = 0; q < route.length; q++) {
      const dd = Math.hypot(route[q][0] - ex, route[q][1] - ez)
      if (dd < d) {
        d = dd
        best = q
      }
    }
    return cumul[best]
  })
  scene.add(ruban(route, 0.62, mat(0x6e6457, { roughness: 1 }), 0.06))
  scene.add(ruban(route, 0.38, mat(0xfff3d2, { roughness: 1 }), 0.09))
  const faite = ruban(route, 0.22, mat(0xe51f48, { roughness: 0.8, emissive: 0x5a0010 }), 0.12)
  scene.add(faite)
  const montrerFaite = (km) => {
    let q = 0
    while (q < cumul.length - 1 && cumul[q] < km) q++
    faite.geometry.setDrawRange(0, q * 6)
  }

  // --- Les étapes ----------------------------------------------------------------------------
  const cliquables = []
  const pulsations = []
  const reperes = []
  const COUL = { fait: 0x1f9a5a, ouvert: 0xe51f48, ferme: 0x9aa3ad }
  stations.forEach((s, i) => {
    const e = POSITIONS[s.id]
    const [x, z] = xz([e.lon, e.lat])
    const y = sol(x, z)
    const g = new THREE.Group()
    g.position.set(x, y, z)
    const couleur = COUL[s.etat]
    const socle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.14, 16), mat(couleur))
    socle.position.y = 0.07
    const mat2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6), mat(0xf4f1ea))
    mat2.position.y = 1.25
    const tete = new THREE.Mesh(s.boss ? new THREE.OctahedronGeometry(0.62, 0) : new THREE.SphereGeometry(0.5, 18, 12), mat(couleur, { flatShading: !!s.boss, roughness: 0.45 }))
    tete.position.y = 2.75
    g.add(socle, mat2, tete)
    g.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true
        o.userData.id = s.id
        o.userData.ouvert = s.etat !== 'ferme'
        cliquables.push(o)
      }
    })
    if (s.etat === 'ouvert') {
      const anneau = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.05, 32), new THREE.MeshBasicMaterial({ color: 0xe51f48, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }))
      anneau.rotation.x = -Math.PI / 2
      anneau.position.y = 0.1
      g.add(anneau)
      pulsations.push({ tete, anneau })
    }
    scene.add(g)
    reperes.push({ s, e, i, tete, groupe: g, point: new THREE.Vector3(x, y + 2.75, z) })
  })

  // --- La camionnette ------------------------------------------------------------------------
  const camion = camionnette()
  scene.add(camion.groupe)
  const indexDepart = borne(depuis ?? position, 0, stations.length - 1)
  const indexArrivee = borne(position, 0, stations.length - 1)
  const recul = 2.6 // la camionnette se gare juste avant le client
  const kmDepart = depuis < 0 ? 0 : Math.max(0, kmEtape[indexDepart] - recul)
  const kmArrivee = Math.max(0, kmEtape[indexArrivee] - recul)
  let km = kmDepart
  const tousFaits = stations.every((s) => s.etat === 'fait')
  montrerFaite(tousFaits ? cumul[cumul.length - 1] : km)

  function pointRoute(k) {
    let q = 0
    let lo = 0
    let hi = cumul.length - 1
    while (lo < hi) {
      const m = (lo + hi) >> 1
      if (cumul[m] < k) lo = m + 1
      else hi = m
    }
    q = Math.max(1, lo)
    const t = (k - cumul[q - 1]) / (cumul[q] - cumul[q - 1] || 1)
    const x = route[q - 1][0] + (route[q][0] - route[q - 1][0]) * t
    const z = route[q - 1][1] + (route[q][1] - route[q - 1][1]) * t
    return [x, z]
  }
  const devant = new THREE.Vector3()
  function placerCamion(k, temps, roule) {
    const [x, z] = pointRoute(k)
    const [x2, z2] = pointRoute(Math.min(cumul[cumul.length - 1], k + 0.6))
    const [x0, z0] = pointRoute(Math.max(0, k - 0.6))
    const y = Math.max(sol(x, z), 0.05) + 0.12
    camion.groupe.position.set(x, y + (roule ? Math.abs(Math.sin(temps * 18)) * 0.04 : 0), z)
    devant.set(x + (x2 - x0), y + (Math.max(sol(x2, z2), 0.05) - Math.max(sol(x0, z0), 0.05)), z + (z2 - z0))
    if (Math.hypot(x2 - x0, z2 - z0) > 0.01) camion.groupe.lookAt(devant)
  }

  // --- Des bateaux et des nuages -------------------------------------------------------------
  {
    const vapeur = bateauVapeur()
    scene.add(vapeur)
    const [cx, cz] = xz([6.56, 46.452])
    animes.push((t) => {
      const a = t * 0.035
      vapeur.position.set(cx + Math.cos(a) * 9, 0, cz + Math.sin(a) * 2.2)
      vapeur.lookAt(cx + Math.cos(a + 0.02) * 9, 0, cz + Math.sin(a + 0.02) * 2.2)
    })
    const voiliers = []
    for (let q = 0; q < 400 && voiliers.length < 16; q++) {
      const lac = q % 3 === 0 ? LACS[1] : LACS[0]
      const x = lac.boite.x0 + hasard() * (lac.boite.x1 - lac.boite.x0)
      const z = lac.boite.z0 + hasard() * (lac.boite.z1 - lac.boite.z0)
      if (distLac(lac, x, z) > -1.6) continue
      const v = voilier(hasard() > 0.5 ? 0xffffff : 0xfff0e0)
      v.position.set(x, lac.niveau * EXAG, z)
      scene.add(v)
      voiliers.push({ v, x, z, r: 0.5 + hasard() * 0.6, vitesse: 0.1 + hasard() * 0.15, phase: hasard() * 6.28, y: lac.niveau * EXAG })
    }
    animes.push((t) => {
      for (const b of voiliers) {
        const a = b.phase + t * b.vitesse
        b.v.position.set(b.x + Math.cos(a) * b.r, b.y + Math.sin(t * 2 + b.phase) * 0.02, b.z + Math.sin(a) * b.r)
        b.v.rotation.y = -a
        b.v.rotation.z = Math.sin(t * 1.5 + b.phase) * 0.05
      }
    })
    const nuages = []
    for (let q = 0; q < 6; q++) {
      const n = nuage(hasard)
      n.position.set(X0 + hasard() * (X1 - X0), 19 + hasard() * 4, Z0 + hasard() * (Z1 - Z0))
      scene.add(n)
      nuages.push(n)
    }
    animes.push((t, dt) => {
      for (const n of nuages) {
        n.position.x += dt * 0.6
        if (n.position.x > X1 + 12) n.position.x = X0 - 12
      }
    })
  }

  // --- Les noms et les étiquettes (en HTML, par-dessus la 3D) ---------------------------------
  const etiquettes = []
  for (const [texte, lon, lat, genre] of NOMS) {
    const [x, z] = xz([lon, lat])
    const div = el('div', `c3-geo ${genre}`, texte)
    calque.append(div)
    etiquettes.push({ div, point: new THREE.Vector3(x, genre === 'depart' ? sol(x, z) + 1.6 : genre.startsWith('lac') ? 0.3 : sol(x, z) + 0.6, z), decalage: genre === 'depart' ? -20 : 0 })
  }
  // Une étiquette par ville de la tournée, sous les épingles
  const villesTournee = new Map()
  for (const r of reperes) {
    const nom = r.e.ville.replace(/ \(.*\)/, '').replace('-les-Bains', '')
    if (!villesTournee.has(nom)) villesTournee.set(nom, [])
    villesTournee.get(nom).push(r)
  }
  for (const [nom, rs] of villesTournee) {
    const p = new THREE.Vector3()
    for (const r of rs) p.add(r.groupe.position)
    p.divideScalar(rs.length)
    const div = el('div', 'c3-ville', nom)
    calque.append(div)
    etiquettes.push({ div, point: p, decalage: 14 })
  }
  // Les épingles
  const epingles = reperes.map((r) => {
    const { s, e } = r
    const b = el('button', `c3-pin ${s.etat}${s.boss ? ' boss' : ''}`)
    b.type = 'button'
    b.append(el('span', 'n', s.boss ? '★' : String(s.id)))
    if (s.etat === 'fait') b.append(el('span', 'e', '★'.repeat(s.etoiles ?? 0) + '☆'.repeat(3 - (s.etoiles ?? 0))))
    const infos = el('span', 'c3-info')
    infos.append(el('small', '', `${s.boss ? 'Boss' : 'Étape ' + s.id} · ${e.ville}`), el('b', '', e.client), el('span', '', s.titre + (s.etat === 'ferme' ? ' 🔒' : '')))
    b.append(infos)
    b.addEventListener('click', () => s.etat !== 'ferme' && surClic(s.id))
    calque.append(b)
    return { b, r, x: 0, y: 0 }
  })
  // La bulle de la prochaine étape
  const actuel = reperes[indexArrivee]
  let bulle = null
  if (actuel && !tousFaits) {
    bulle = el('div', 'c3-bulle')
    bulle.append(el('small', '', `${actuel.s.boss ? 'Le boss' : 'Étape ' + actuel.s.id} · ${actuel.e.ville}`), el('b', '', actuel.e.client))
    bulle.addEventListener('click', () => surClic(actuel.s.id))
    calque.append(bulle)
  }

  // --- Les boutons ---------------------------------------------------------------------------
  const commandes = el('div', 'carte3d-commandes')
  const bouton = (texte, titre, action) => {
    const b = el('button', '', texte)
    b.type = 'button'
    b.title = titre
    b.setAttribute('aria-label', titre)
    b.addEventListener('click', action)
    commandes.append(b)
  }
  bouton('+', 'Zoomer', () => (vise.distance = Math.max(DMIN, vise.distance * 0.75)))
  bouton('−', 'Dézoomer', () => (vise.distance = Math.min(DMAX, vise.distance * 1.33)))
  bouton('◎', 'Revenir à la camionnette', () => {
    suivre = true
    vise.distance = 46
  })
  bouton('▦', 'Toute la carte', () => {
    suivre = false
    vise.cible.set(-2, 0, 2)
    vise.distance = 168
    vise.phi = 0.7
    vise.theta = -0.12
  })
  conteneur.append(commandes)

  // --- La caméra : on tourne, on zoome, on se déplace ------------------------------------------
  const DMIN = 16
  const DMAX = 170
  const premiereVisite = !sessionStorage.getItem('labo:carte:vue')
  sessionStorage.setItem('labo:carte:vue', '1')
  const vue = { cible: new THREE.Vector3(), theta: -0.25, phi: 0.92, distance: 46 }
  const vise = { cible: new THREE.Vector3(), theta: -0.25, phi: 0.92, distance: 46 }
  placerCamion(km, 0, false)
  vise.cible.copy(camion.groupe.position)
  if (premiereVisite) {
    vue.cible.set(-3, 0, 0)
    vue.distance = 150
    vue.phi = 0.7
    vue.theta = -0.6
  } else {
    vue.cible.copy(camion.groupe.position)
  }
  let suivre = true
  let glisse = null
  let bouge = 0
  const canvas = renderer.domElement
  canvas.addEventListener('contextmenu', (e) => e.preventDefault())
  const surPression = (e) => {
    glisse = { x: e.clientX, y: e.clientY, deplacer: e.button === 2 || e.shiftKey }
    bouge = 0
    canvas.setPointerCapture(e.pointerId)
    canvas.style.cursor = 'grabbing'
  }
  const surDeplacement = (e) => {
    if (!glisse) return survol(e)
    const dx = e.clientX - glisse.x
    const dy = e.clientY - glisse.y
    bouge += Math.abs(dx) + Math.abs(dy)
    if (glisse.deplacer) {
      suivre = false
      const f = vise.distance * 0.0016
      const s = Math.sin(vise.theta)
      const c = Math.cos(vise.theta)
      vise.cible.x = borne(vise.cible.x - (dx * c + dy * s) * f, X0, X1)
      vise.cible.z = borne(vise.cible.z - (-dx * s + dy * c) * f, Z0, Z1)
    } else {
      vise.theta -= dx * 0.005
      vise.phi = borne(vise.phi - dy * 0.004, 0.32, 1.28)
    }
    glisse.x = e.clientX
    glisse.y = e.clientY
  }
  const surRelache = (e) => {
    if (glisse && bouge < 6) cliquer(e)
    glisse = null
    canvas.style.cursor = 'grab'
  }
  const surMolette = (e) => {
    e.preventDefault()
    vise.distance = borne(vise.distance * Math.exp(e.deltaY * 0.0012), DMIN, DMAX)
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

  // --- Taille --------------------------------------------------------------------------------
  let largeur = 1
  let hauteur = 1
  function redimensionner() {
    largeur = conteneur.clientWidth || 1
    hauteur = conteneur.clientHeight || 1
    renderer.setSize(largeur, hauteur, false)
    canvas.style.width = largeur + 'px'
    canvas.style.height = hauteur + 'px'
    camera.aspect = largeur / hauteur
    // Le cartouche couvre la gauche : on décale le centre de la vue vers la droite.
    const decal = largeur > 900 ? 170 : 0
    if (decal) camera.setViewOffset(largeur + decal * 2, hauteur, 0, 0, largeur, hauteur)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
  }
  const obs = new ResizeObserver(redimensionner)
  obs.observe(conteneur)
  redimensionner()

  // --- L'animation ---------------------------------------------------------------------------
  const debut = performance.now()
  let avant = debut
  let image
  const v = new THREE.Vector3()
  const dureeIntro = premiereVisite ? 2.4 : 0
  const distanceTrajet = kmArrivee - km
  const dureeTrajet = distanceTrajet > 0.1 ? borne(distanceTrajet / 18, 2.2, 6.5) : 0
  const departTrajet = dureeIntro + 0.5
  let fumee = 0
  function boucle() {
    image = requestAnimationFrame(boucle)
    const maintenant = performance.now()
    const dt = Math.min((maintenant - avant) / 1000, 0.05)
    avant = maintenant
    const t = (maintenant - debut) / 1000

    // La camionnette roule jusqu'au prochain client.
    let roule = false
    if (dureeTrajet && t > departTrajet) {
      const p = borne((t - departTrajet) / dureeTrajet, 0, 1)
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2
      km = kmDepart + distanceTrajet * e
      roule = p < 1
      if (!tousFaits) montrerFaite(km)
    }
    placerCamion(km, t, roule)
    camion.roues(roule ? t * 14 : 0)
    fumee += dt
    if (roule && fumee > 0.12) {
      fumee = 0
      camion.souffler(scene)
    }
    camion.animer(dt)

    for (const { tete, anneau } of pulsations) {
      tete.position.y = 2.75 + Math.abs(Math.sin(t * 3)) * 0.35
      anneau.scale.setScalar(1 + (t % 1.4) * 0.9)
      anneau.material.opacity = 0.75 * (1 - (t % 1.4) / 1.4)
    }
    for (const f of animes) f(t, dt)

    // La caméra glisse vers ce qu'elle vise.
    if (suivre && t > dureeIntro * 0.4) vise.cible.lerp(camion.groupe.position, 0.08)
    const k = t < dureeIntro ? 0.035 : 0.1
    vue.cible.lerp(vise.cible, k)
    vue.theta += (vise.theta - vue.theta) * k
    vue.phi += (vise.phi - vue.phi) * k
    vue.distance += (vise.distance - vue.distance) * k
    camera.position.set(
      vue.cible.x + vue.distance * Math.sin(vue.phi) * Math.sin(vue.theta),
      vue.cible.y + vue.distance * Math.cos(vue.phi),
      vue.cible.z + vue.distance * Math.sin(vue.phi) * Math.cos(vue.theta),
    )
    camera.lookAt(vue.cible)
    soleil.position.set(vue.cible.x - 45, 70, vue.cible.z + 38)
    soleil.target.position.copy(vue.cible)
    renderer.render(scene, camera)
    placerEtiquettes(t)
  }

  const projeter = (point) => {
    v.copy(point).project(camera)
    return { x: ((v.x + 1) / 2) * largeur, y: ((1 - v.y) / 2) * hauteur, visible: v.z < 1 && v.x > -1.2 && v.x < 1.2 && v.y > -1.2 && v.y < 1.2 }
  }
  function placerEtiquettes(t) {
    for (const { div, point, decalage = 0 } of etiquettes) {
      const p = projeter(point)
      div.style.display = p.visible ? '' : 'none'
      div.style.transform = `translate(${p.x}px, ${p.y + decalage}px) translate(-50%, -50%)`
    }
    const rebond = pulsations.length ? Math.abs(Math.sin(t * 3)) * 0.35 : 0
    for (const ep of epingles) {
      const p = projeter(ep.r.tete.getWorldPosition(v.clone()).setY(ep.r.point.y + (ep.r.s.etat === 'ouvert' ? rebond : 0)))
      ep.x = p.x
      ep.y = p.y
      ep.visible = p.visible
    }
    // Deux étapes dans la même ville : on écarte les pastilles qui se touchent.
    for (let a = 0; a < epingles.length; a++) {
      for (let b = a + 1; b < epingles.length; b++) {
        const A = epingles[a]
        const B = epingles[b]
        const d = Math.hypot(A.x - B.x, A.y - B.y)
        if (d < 30) {
          const ux = d > 0.1 ? (B.x - A.x) / d : 1
          const uy = d > 0.1 ? (B.y - A.y) / d : 0
          const pousse = (30 - d) / 2
          A.x -= ux * pousse
          A.y -= uy * pousse
          B.x += ux * pousse
          B.y += uy * pousse
        }
      }
    }
    for (const ep of epingles) {
      ep.b.style.display = ep.visible ? '' : 'none'
      ep.b.style.transform = `translate(${ep.x}px, ${ep.y}px) translate(-50%, -50%)`
    }
    if (bulle) {
      const ep = epingles[indexArrivee]
      bulle.style.display = ep.visible ? '' : 'none'
      bulle.style.transform = `translate(${ep.x + 30}px, ${ep.y}px) translate(0, -50%)`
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
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose())
        else o.material?.dispose?.()
      })
      scene.background?.dispose?.()
      renderer.dispose()
      commandes.remove()
      calque.remove()
      canvas.remove()
    },
  }
}

// =============================================================================================
// Les objets
// =============================================================================================

function boiteM([l, h, p], [x, y, z], couleur, extra = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), new THREE.MeshStandardMaterial({ color: couleur, flatShading: true, roughness: 0.8, ...extra }))
  m.position.set(x, y, z)
  return m
}
function coneM(r, h, segments, [x, y, z], couleur) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, segments), new THREE.MeshStandardMaterial({ color: couleur, flatShading: true, roughness: 0.8 }))
  m.position.set(x, y, z)
  if (segments === 4) m.rotation.y = Math.PI / 4
  return m
}
function cylindreM(r1, r2, h, segments, [x, y, z], couleur) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, segments), new THREE.MeshStandardMaterial({ color: couleur, flatShading: true, roughness: 0.85 }))
  m.position.set(x, y, z)
  return m
}
function chateau(murs, toits) {
  const g = new THREE.Group()
  g.add(boiteM([0.9, 0.5, 0.9], [0, 0.25, 0], murs))
  g.add(boiteM([0.6, 0.2, 0.6], [0, 0.6, 0], murs))
  for (const [x, z] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) {
    g.add(cylindreM(0.15, 0.15, 0.75, 10, [x, 0.37, z], murs))
    g.add(coneM(0.21, 0.42, 10, [x, 0.95, z], toits))
  }
  g.add(coneM(0.45, 0.35, 4, [0, 0.87, 0], toits))
  return g
}

function instances(geometrie, liste, couleurs, ombre = true) {
  const m = new THREE.InstancedMesh(geometrie, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 }), Math.max(1, liste.length))
  const o = new THREE.Object3D()
  const c = new THREE.Color()
  liste.forEach(([x, y, z, s], q) => {
    o.position.set(x, y - 0.03, z)
    o.rotation.set(0, hache(q, 3) * 6.28, 0)
    o.scale.set(s, s * (0.85 + hache(q, 5) * 0.4), s)
    o.updateMatrix()
    m.setMatrixAt(q, o.matrix)
    m.setColorAt(q, c.setHex(couleurs[(hache(q, 9) * couleurs.length) | 0]))
  })
  m.count = liste.length
  m.castShadow = ombre
  m.receiveShadow = true
  return m
}
function batiments(geometrie, liste, couleurs) {
  const m = new THREE.InstancedMesh(geometrie, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.85 }), Math.max(1, liste.length))
  const o = new THREE.Object3D()
  const c = new THREE.Color()
  liste.forEach(({ x, y, z, l, h, a }, q) => {
    o.position.set(x, y - 0.02, z)
    o.rotation.set(0, a, 0)
    o.scale.set(l, h, l * 0.85)
    o.updateMatrix()
    m.setMatrixAt(q, o.matrix)
    m.setColorAt(q, c.setHex(couleurs[(hache(q, 11) * couleurs.length) | 0]))
  })
  m.count = liste.length
  m.castShadow = true
  m.receiveShadow = true
  return m
}

// La camionnette blanche de l'agence, avec son nom sur les flancs.
function camionnette() {
  const groupe = new THREE.Group()
  const corps = new THREE.Group()
  corps.rotation.y = -Math.PI / 2 // construite le long de x, elle regarde vers +z
  groupe.add(corps)
  const blanc = new THREE.MeshStandardMaterial({ color: 0xf7f6f2, roughness: 0.4, metalness: 0.1 })
  const rouge = new THREE.MeshStandardMaterial({ color: 0xe51f48, roughness: 0.5 })
  const vitre = new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: 0.15, metalness: 0.4 })
  const noir = new THREE.MeshStandardMaterial({ color: 0x1c1c1c, roughness: 0.9 })
  const ajoute = (g, m, x, y, z) => {
    const o = new THREE.Mesh(g, m)
    o.position.set(x, y, z)
    o.castShadow = true
    corps.add(o)
    return o
  }
  ajoute(new THREE.BoxGeometry(1.5, 0.8, 0.78), blanc, -0.15, 0.55, 0)
  ajoute(new THREE.BoxGeometry(0.5, 0.55, 0.76), blanc, 0.82, 0.43, 0)
  const pare = ajoute(new THREE.BoxGeometry(0.05, 0.32, 0.66), vitre, 0.98, 0.72, 0)
  pare.rotation.z = -0.45
  ajoute(new THREE.BoxGeometry(0.3, 0.22, 0.79), vitre, 0.66, 0.74, 0)
  ajoute(new THREE.BoxGeometry(2.04, 0.1, 0.8), rouge, 0.08, 0.3, 0)
  ajoute(new THREE.BoxGeometry(0.06, 0.12, 0.7), noir, 1.08, 0.26, 0)
  // Le nom sur les flancs
  const toile = document.createElement('canvas')
  toile.width = 256
  toile.height = 96
  const ctx = toile.getContext('2d')
  ctx.fillStyle = '#f7f6f2'
  ctx.fillRect(0, 0, 256, 96)
  ctx.fillStyle = '#e51f48'
  ctx.font = '800 44px system-ui, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('L’AGENCE', 128, 50)
  ctx.fillStyle = '#1f1d1b'
  ctx.font = '700 26px system-ui, sans-serif'
  ctx.fillText('équipe IA', 128, 84)
  const texture = new THREE.CanvasTexture(toile)
  texture.colorSpace = THREE.SRGBColorSpace
  const flanc = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.5 })
  for (const cote of [1, -1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.5), flanc)
    p.position.set(-0.15, 0.62, cote * 0.395)
    if (cote < 0) p.rotation.y = Math.PI
    corps.add(p)
  }
  // Le gyrophare orange sur le toit
  const gyro = ajoute(new THREE.BoxGeometry(0.22, 0.1, 0.22), new THREE.MeshStandardMaterial({ color: 0xffa31a, emissive: 0xff7a00, emissiveIntensity: 0.6 }), -0.2, 1.0, 0)
  const roues = []
  for (const x of [0.72, -0.58]) {
    for (const z of [0.36, -0.36]) {
      const r = ajoute(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 12), noir, x, 0.19, z)
      r.rotation.x = Math.PI / 2
      roues.push(r)
    }
  }
  groupe.scale.setScalar(1.6)
  const bouffees = []
  const matFumee = new THREE.MeshStandardMaterial({ color: 0xe8e8e8, transparent: true, opacity: 0.6, roughness: 1 })
  const geoFumee = new THREE.IcosahedronGeometry(0.12, 0)
  return {
    groupe,
    roues(a) {
      for (const r of roues) r.rotation.y = -a
      gyro.material.emissiveIntensity = a ? 0.4 + Math.abs(Math.sin(a * 0.6)) * 0.8 : 0.5
    },
    souffler(scene) {
      const b = new THREE.Mesh(geoFumee, matFumee.clone())
      const arriere = new THREE.Vector3(0, 0.25, -1.05).applyMatrix4(groupe.matrixWorld)
      b.position.copy(arriere)
      scene.add(b)
      bouffees.push({ b, vie: 0 })
    },
    animer(dt) {
      for (let q = bouffees.length - 1; q >= 0; q--) {
        const f = bouffees[q]
        f.vie += dt
        f.b.position.y += dt * 0.5
        f.b.scale.setScalar(1 + f.vie * 3)
        f.b.material.opacity = Math.max(0, 0.55 - f.vie * 0.6)
        if (f.vie > 0.9) {
          f.b.parent?.remove(f.b)
          f.b.material.dispose()
          bouffees.splice(q, 1)
        }
      }
    },
  }
}

// Un bateau à vapeur blanc à roues, comme sur le Léman.
function bateauVapeur() {
  const g = new THREE.Group()
  const m = (c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.6 })
  const coque = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 1.8), m(0xf8f8f6))
  coque.position.y = 0.09
  const bas = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 1.82), m(0x2a3140))
  bas.position.y = 0.02
  const pont = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 1.2), m(0xf1ece3))
  pont.position.y = 0.26
  const cheminee = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), m(0xf2c230))
  cheminee.position.set(0, 0.48, 0.1)
  const roueG = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.1, 10, 1, false, 0, Math.PI), m(0x2a3140))
  roueG.rotation.z = Math.PI / 2
  roueG.position.set(0.3, 0.1, 0.1)
  const roueD = roueG.clone()
  roueD.position.x = -0.3
  const drapeau = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.12, 0.16), m(0xe51f48))
  drapeau.position.set(0, 0.45, -0.85)
  g.add(coque, bas, pont, cheminee, roueG, roueD, drapeau)
  g.traverse((o) => o.isMesh && (o.castShadow = true))
  g.scale.setScalar(1.3)
  return g
}
function voilier(couleur) {
  const g = new THREE.Group()
  const coque = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.5), new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true }))
  coque.position.y = 0.035
  const forme = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 0.62), new THREE.Vector2(0.32, 0)])
  const voile = new THREE.Mesh(new THREE.ShapeGeometry(forme), new THREE.MeshStandardMaterial({ color: couleur, side: THREE.DoubleSide, flatShading: true }))
  voile.rotation.y = Math.PI / 2
  voile.position.set(0, 0.08, 0.1)
  g.add(coque, voile)
  g.traverse((o) => o.isMesh && (o.castShadow = true))
  g.scale.setScalar(1.4)
  return g
}
function nuage(hasard) {
  const g = new THREE.Group()
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, flatShading: true, roughness: 1, transparent: true, opacity: 0.85 })
  const n = 4 + Math.floor(hasard() * 3)
  for (let q = 0; q < n; q++) {
    const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1.2 + hasard() * 1.1, 0), m)
    s.position.set((q - n / 2) * 1.5 + hasard(), hasard() * 0.6, (hasard() - 0.5) * 1.6)
    s.scale.y = 0.62
    g.add(s)
  }
  return g
}

// =============================================================================================
// Rubans, polygones, ciel
// =============================================================================================

// Découpe une ligne en points réguliers.
function echantillonner(pts, pas) {
  const sortie = []
  for (let q = 0; q < pts.length - 1; q++) {
    const [ax, az] = pts[q]
    const [bx, bz] = pts[q + 1]
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / pas))
    for (let r = 0; r < n; r++) sortie.push([ax + ((bx - ax) * r) / n, az + ((bz - az) * r) / n])
  }
  sortie.push(pts[pts.length - 1])
  return sortie
}

// Agrandit un polygone vers l'extérieur (pour que l'eau passe sous le rivage).
function elargir(pts, marge) {
  let aire = 0
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) aire += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1]
  const sens = aire > 0 ? 1 : -1
  const n = pts.length
  return pts.map((p, i) => {
    const a = pts[(i - 1 + n) % n]
    const b = pts[(i + 1) % n]
    const n1 = normaleExt(a, p, sens)
    const n2 = normaleExt(p, b, sens)
    let nx = n1[0] + n2[0]
    let nz = n1[1] + n2[1]
    const l = Math.hypot(nx, nz) || 1
    nx /= l
    nz /= l
    const cos = Math.max(0.5, nx * n1[0] + nz * n1[1])
    return [p[0] + (nx * marge) / cos, p[1] + (nz * marge) / cos]
  })
}
function normaleExt(a, b, sens) {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const l = Math.hypot(dx, dz) || 1
  return sens > 0 ? [-dz / l, dx / l] : [dz / l, -dx / l]
}

function degradeCiel() {
  const toile = document.createElement('canvas')
  toile.width = 4
  toile.height = 256
  const ctx = toile.getContext('2d')
  const d = ctx.createLinearGradient(0, 0, 0, 256)
  d.addColorStop(0, '#7fb8e6')
  d.addColorStop(0.55, '#cfe5f5')
  d.addColorStop(1, '#eef5f2')
  ctx.fillStyle = d
  ctx.fillRect(0, 0, 4, 256)
  const t = new THREE.CanvasTexture(toile)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function el(balise, classe, texte) {
  const e = document.createElement(balise)
  if (classe) e.className = classe
  if (texte !== undefined) e.textContent = texte
  return e
}

function graine(s) {
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
