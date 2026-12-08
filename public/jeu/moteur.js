// Le moteur du jeu : la progression de chaque joueur (dans son navigateur),
// les étoiles, le chrono, les codes de victoire et l'envoi au classement.

import { memoire } from '../js/ui.js'

const CLE = 'jeu:etat'

function lire() {
  return memoire.lire(CLE, { pseudo: '', niveaux: {}, classement: '' })
}
function ecrire(etat) {
  memoire.ecrire(CLE, etat)
  for (const fn of abonnes) fn(etat)
}
const abonnes = new Set()
export const surChangement = (fn) => (abonnes.add(fn), () => abonnes.delete(fn))

export const etat = () => lire()

export function pseudo() {
  return lire().pseudo
}
export function choisirPseudo(nom) {
  const e = lire()
  e.pseudo = String(nom).trim().slice(0, 24)
  ecrire(e)
}
export function adresseClassement() {
  return lire().classement || ''
}
export function choisirClassement(adresse) {
  const e = lire()
  e.classement = String(adresse || '').trim().replace(/\/+$/, '')
  ecrire(e)
  envoyerScore()
}

// La fiche d'un niveau : essais, aide utilisée, réussite, bonus, temps.
export function fiche(id) {
  return lire().niveaux[id] || { essais: 0, aide: false, reussi: false, bonus: false, debut: null, fin: null }
}
function majFiche(id, fn) {
  const e = lire()
  const f = { essais: 0, aide: false, reussi: false, bonus: false, debut: null, fin: null, ...(e.niveaux[id] || {}) }
  fn(f)
  e.niveaux[id] = f
  ecrire(e)
  return f
}

export const commencer = (id) => majFiche(id, (f) => { if (!f.debut) f.debut = Date.now() })
export const compterEssai = (id) => majFiche(id, (f) => { if (!f.reussi) f.essais += 1 })
export const noterAide = (id) => majFiche(id, (f) => { if (!f.reussi) f.aide = true })

export function noterReussite(id, bonus) {
  const avant = fiche(id)
  const f = majFiche(id, (f) => {
    if (!f.reussi) {
      f.reussi = true
      f.fin = Date.now()
    }
    if (bonus) f.bonus = true
  })
  envoyerScore()
  return { premiereFois: !avant.reussi, nouveauBonus: bonus && !avant.bonus, fiche: f }
}

export function etoiles(f) {
  if (!f?.reussi) return 0
  return 1 + (f.bonus ? 1 : 0) + (f.aide ? 0 : 1)
}

export function duree(f) {
  if (!f?.debut) return 0
  return (f.fin || Date.now()) - f.debut
}

export function totaux(niveaux) {
  const e = lire()
  let total = 0
  let reussis = 0
  let temps = 0
  for (const n of niveaux) {
    const f = e.niveaux[n.id]
    total += etoiles(f)
    if (f?.reussi) {
      reussis += 1
      temps += duree(f)
    }
  }
  return { etoiles: total, max: niveaux.length * 3, reussis, temps }
}

// Un niveau est ouvert si le précédent est réussi (ou « passé »).
export function estOuvert(niveaux, index) {
  if (index === 0) return true
  const e = lire()
  const prec = niveaux[index - 1]
  return Boolean(e.niveaux[prec.id]?.reussi || e.niveaux[prec.id]?.passe)
}
export const passer = (id) => majFiche(id, (f) => (f.passe = true))

// Le code de victoire : à poster dans le chat de la classe.
export function code(niveau) {
  const graine = `${pseudo() || 'anonyme'}|${niveau.id}|garage-des-alpes`
  let h = 2166136261
  for (const c of graine) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return `${niveau.mot}-${h.toString(36).toUpperCase().slice(-4)}`
}

export function chrono(ms) {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const hh = Math.floor(m / 60)
  const pad = (x) => String(x).padStart(2, '0')
  return hh ? `${hh}:${pad(m % 60)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`
}

// --- Le classement en direct (facultatif) --------------------------------------------
let niveauxConnus = []
export function declarerNiveaux(niveaux) {
  niveauxConnus = niveaux
}
export async function envoyerScore() {
  const adresse = adresseClassement()
  if (!adresse || !pseudo() || !niveauxConnus.length) return { ok: false }
  const t = totaux(niveauxConnus)
  const dernier = [...niveauxConnus].reverse().find((n) => fiche(n.id).reussi)
  try {
    const r = await fetch('/api/classement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adresse,
        score: { pseudo: pseudo(), etoiles: t.etoiles, reussis: t.reussis, temps_ms: t.temps, dernier: dernier?.titre ?? '' },
      }),
    })
    return await r.json()
  } catch {
    return { ok: false }
  }
}

export function toutEffacer() {
  const e = lire()
  ecrire({ pseudo: e.pseudo, classement: e.classement, niveaux: {} })
}
