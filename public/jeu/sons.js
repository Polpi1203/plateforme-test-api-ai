// Les bruitages du jeu, fabriqués dans le navigateur (aucun fichier son).
// Coupés ou remis avec le bouton haut-parleur : le choix est gardé.

const CLE = 'labo:jeu:son'
let ctx = null

export const actif = () => localStorage.getItem(CLE) !== '0'
export function basculer() {
  localStorage.setItem(CLE, actif() ? '0' : '1')
  return actif()
}

function audio() {
  if (!actif()) return null
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)()
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  } catch {
    return null
  }
}

// Une note : forme d'onde, fréquence (ou glissement), durée, volume.
function note({ type = 'sine', de = 440, a, debut = 0, duree = 0.15, volume = 0.18 }) {
  const c = audio()
  if (!c) return
  const t = c.currentTime + debut
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(de, t)
  if (a) o.frequency.exponentialRampToValueAtTime(a, t + duree)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  o.connect(g).connect(c.destination)
  o.start(t)
  o.stop(t + duree + 0.02)
}

// Du bruit filtré : souffle, explosion.
function bruit({ debut = 0, duree = 0.4, volume = 0.3, filtre = 1200, vers }) {
  const c = audio()
  if (!c) return
  const t = c.currentTime + debut
  const n = Math.floor(c.sampleRate * duree)
  const tampon = c.createBuffer(1, n, c.sampleRate)
  const d = tampon.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n)
  const src = c.createBufferSource()
  src.buffer = tampon
  const f = c.createBiquadFilter()
  f.type = 'lowpass'
  f.frequency.setValueAtTime(filtre, t)
  if (vers) f.frequency.exponentialRampToValueAtTime(vers, t + duree)
  const g = c.createGain()
  g.gain.setValueAtTime(volume, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree)
  src.connect(f).connect(g).connect(c.destination)
  src.start(t)
}

export const sons = {
  clic: () => note({ type: 'square', de: 900, duree: 0.04, volume: 0.05 }),
  envoi: () => {
    bruit({ duree: 0.35, volume: 0.12, filtre: 600, vers: 4000 })
    note({ type: 'sine', de: 300, a: 900, duree: 0.3, volume: 0.08 })
  },
  retour: () => note({ type: 'sine', de: 900, a: 400, duree: 0.25, volume: 0.08 }),
  tampon: () => {
    bruit({ duree: 0.12, volume: 0.35, filtre: 300 })
    note({ type: 'triangle', de: 120, a: 60, duree: 0.15, volume: 0.25 })
  },
  succes: () => [523, 659, 784, 1047].forEach((f, i) => note({ type: 'triangle', de: f, debut: i * 0.09, duree: 0.22, volume: 0.16 })),
  victoire: () => {
    ;[523, 659, 784, 1047, 784, 1047].forEach((f, i) => note({ type: 'square', de: f, debut: i * 0.11, duree: 0.2, volume: 0.07 }))
    ;[262, 330, 392].forEach((f) => note({ type: 'triangle', de: f, debut: 0.55, duree: 0.6, volume: 0.12 }))
  },
  erreur: () => {
    note({ type: 'sawtooth', de: 180, a: 90, duree: 0.35, volume: 0.1 })
    note({ type: 'square', de: 140, debut: 0.12, duree: 0.25, volume: 0.06 })
  },
  ok: () => note({ type: 'triangle', de: 880, a: 1320, duree: 0.12, volume: 0.12 }),
  ko: () => note({ type: 'square', de: 220, a: 160, duree: 0.14, volume: 0.07 }),
  piece: () => {
    note({ type: 'square', de: 988, duree: 0.07, volume: 0.06 })
    note({ type: 'square', de: 1319, debut: 0.07, duree: 0.16, volume: 0.06 })
  },
  sonnerie: () => {
    for (let i = 0; i < 6; i++) note({ type: 'sine', de: i % 2 ? 1150 : 950, debut: i * 0.06, duree: 0.06, volume: 0.07 })
  },
  alarme: () => {
    for (let i = 0; i < 4; i++) note({ type: 'square', de: 700, a: 1100, debut: i * 0.22, duree: 0.2, volume: 0.06 })
  },
  explosion: () => {
    bruit({ duree: 1.4, volume: 0.6, filtre: 2500, vers: 80 })
    note({ type: 'sine', de: 90, a: 30, duree: 0.9, volume: 0.4 })
  },
  machine: () => {
    for (let i = 0; i < 3; i++) note({ type: 'square', de: 300 + Math.random() * 500, debut: i * 0.07, duree: 0.05, volume: 0.04 })
  },
}
