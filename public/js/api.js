// Tous les appels du labo passent par ici : on envoie au petit serveur local,
// qui ajoute la clé et transmet à OpenAI. Chaque appel est noté dans le journal
// (« Ce qui part vraiment »), avec ses jetons, son coût et sa durée.

import { MODELES, MODELE_DECISION, MODELE_VECTEURS } from '/ateliers/config.js'
import { memoire } from './ui.js'

const abonnes = new Set()
export const journal = [] // les appels de cette page, du plus récent au plus ancien

export function surNouvelAppel(fn) {
  abonnes.add(fn)
  return () => abonnes.delete(fn)
}

export function cleNavigateur() {
  return memoire.lire('cle', '')
}

export async function appel(atelier, chemin, corps, { methode = 'POST', etiquette } = {}) {
  const entree = { id: Date.now() + Math.random(), atelier, etiquette, methode, chemin, corps, enCours: true, quand: new Date() }
  journal.unshift(entree)
  prevenir(entree)

  let resultat
  try {
    const r = await fetch('/api/appel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-cle-openai': cleNavigateur() },
      body: JSON.stringify({ methode, chemin, corps }),
    })
    resultat = await r.json()
    if (!r.ok && !resultat.statut) resultat = { statut: r.status, reponse: { error: { message: resultat.erreur } } }
  } catch (e) {
    resultat = { statut: 0, reponse: { error: { message: 'Le serveur du labo ne répond pas. Est-il lancé ? (npm start)' } } }
  }

  resultat.ok = resultat.statut >= 200 && resultat.statut < 300
  resultat.usage = lireUsage(resultat.reponse)
  resultat.cout = resultat.ok ? coutDe(corps?.model, chemin, resultat.usage) : 0
  Object.assign(entree, { enCours: false, resultat })

  if (resultat.ok) {
    const totaux = lireTotaux()
    totaux.appels += 1
    totaux.jetons += resultat.usage.total
    totaux.cout += resultat.cout
    sessionStorage.setItem('labo:totaux', JSON.stringify(totaux))
  }
  prevenir(entree)
  return resultat
}

function prevenir(entree) {
  for (const fn of abonnes) fn(entree)
}

export function lireTotaux() {
  try {
    return JSON.parse(sessionStorage.getItem('labo:totaux')) || { appels: 0, jetons: 0, cout: 0 }
  } catch {
    return { appels: 0, jetons: 0, cout: 0 }
  }
}

// Les fournisseurs n'appellent pas tous les jetons de la même façon : on harmonise.
export function lireUsage(reponse) {
  const u = reponse?.usage || {}
  const entree = u.input_tokens ?? u.prompt_tokens ?? 0
  const sortie = u.output_tokens ?? u.completion_tokens ?? 0
  return {
    entree,
    cache: u.input_tokens_details?.cached_tokens ?? u.prompt_tokens_details?.cached_tokens ?? 0,
    sortie,
    reflexion: u.output_tokens_details?.reasoning_tokens ?? u.completion_tokens_details?.reasoning_tokens ?? 0,
    total: u.total_tokens ?? entree + sortie,
  }
}

export function prixDe(modele, chemin) {
  if (chemin === '/v1/embeddings') return MODELE_VECTEURS.prix
  if (chemin === '/v1/decisions') return MODELE_DECISION.prix
  return MODELES.find((m) => m.id === modele)?.prix
}

export function coutDe(modele, chemin, usage) {
  const p = prixDe(modele, chemin)
  if (!p) return 0
  const nonCache = Math.max(0, usage.entree - usage.cache)
  return (nonCache * p.entree + usage.cache * (p.entree_cache ?? p.entree) + usage.sortie * (p.sortie ?? 0)) / 1e6
}

// Le texte écrit par le modèle, dans une réponse de /v1/responses.
export function texteDe(reponse) {
  if (typeof reponse?.output_text === 'string') return reponse.output_text
  const morceaux = []
  for (const item of reponse?.output || []) {
    if (item.type === 'message') for (const c of item.content || []) if (c.type === 'output_text') morceaux.push(c.text)
  }
  return morceaux.join('\n')
}

// Les demandes d'outils dans une réponse de /v1/responses.
export function appelsOutilsDe(reponse) {
  return (reponse?.output || []).filter((i) => i.type === 'function_call')
}

// Lire un fichier du labo et le transformer en « data URL » (pour envoyer un PDF ou une image).
export async function fichierEnDataUrl(urlOuFichier) {
  const blob = urlOuFichier instanceof Blob ? urlOuFichier : await (await fetch('/' + urlOuFichier)).blob()
  return new Promise((ok, ko) => {
    const lecteur = new FileReader()
    lecteur.onload = () => ok(lecteur.result)
    lecteur.onerror = ko
    lecteur.readAsDataURL(blob)
  })
}
