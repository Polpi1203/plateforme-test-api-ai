// Le chef d'orchestre de l'interface : la barre du haut, la clé, et l'atelier affiché.

import { h, vider, nombre, dollars, memoire } from './ui.js'
import { surNouvelAppel, lireTotaux } from './api.js'

export const ATELIERS = [
  { route: '0', titre: 'Premier appel', court: '0 · Premier appel', vue: () => import('../vues/0-premier-appel.js') },
  { route: '1', titre: 'La discussion', court: '1 · Discussion', vue: () => import('../vues/1-discussion.js') },
  { route: '2', titre: 'L’extraction d’un document', court: '2 · Extraction', vue: () => import('../vues/2-extraction.js') },
  { route: '3', titre: 'Décider', court: '3 · Décider', vue: () => import('../vues/3-decider.js') },
  { route: '4', titre: 'Les outils', court: '4 · Outils', vue: () => import('../vues/4-outils.js') },
  { route: '5', titre: 'L’agent', court: '5 · Agent', vue: () => import('../vues/5-agent.js') },
  { route: '6', titre: 'Chercher dans ses documents', court: '6 · Documents', vue: () => import('../vues/6-documents.js') },
  { route: 'plus-loin', titre: 'Aller plus loin', court: 'Plus loin', vue: () => import('../vues/plus-loin.js') },
]

const barre = document.getElementById('barre')
const contenu = document.getElementById('contenu')
const dialogue = document.getElementById('dialogue-cle')
let etatServeur = { cle_dans_env: false }

// --- La barre du haut ----------------------------------------------------------
const compteur = h('span', { class: 'compteur' })
const boutonCle = h('button', { class: 'bouton-cle', onclick: ouvrirCle }, h('span', { class: 'point' }), 'Clé API')
const nav = h('nav')
barre.append(h('div', { class: 'barre' }, h('a', { class: 'marque', href: '#/' }, 'Labo ', h('span', {}, 'API')), nav, compteur, boutonCle))
const SECTIONS = [
  { route: '', court: 'Le jeu', actif: (r) => r === '' || r.startsWith('jeu/') },
  { route: 'bac-a-sable', court: 'Bac à sable', actif: (r) => r === 'bac-a-sable' || /^[0-6]$/.test(r) },
  { route: 'plus-loin', court: 'Aller plus loin', actif: (r) => r === 'plus-loin' },
]
const sousNav = h('span', { class: 'sous-nav' })
for (const s of SECTIONS) nav.append(h('a', { href: `#/${s.route}`, 'data-section': s.route }, s.court))
nav.append(sousNav)
for (const a of ATELIERS.filter((a) => /^[0-6]$/.test(a.route))) sousNav.append(h('a', { href: `#/${a.route}`, 'data-route': a.route }, a.court))

function majCompteur() {
  const t = lireTotaux()
  compteur.replaceChildren('Session : ', h('b', {}, nombre(t.appels)), ' appels · ', h('b', {}, nombre(t.jetons)), ' jetons · ', h('b', {}, dollars(t.cout)))
}
surNouvelAppel(majCompteur)
majCompteur()

function majBoutonCle() {
  const ok = Boolean(memoire.lire('cle', '')) || etatServeur.cle_dans_env
  boutonCle.classList.toggle('ok', ok)
  boutonCle.lastChild.textContent = ok ? 'Clé prête' : 'Clé API'
}

// --- La clé --------------------------------------------------------------------
function ouvrirCle() {
  const champ = h('input', { type: 'password', placeholder: 'sk-…', value: memoire.lire('cle', ''), autocomplete: 'off' })
  const voir = h('input', { type: 'checkbox', onchange: () => (champ.type = voir.checked ? 'text' : 'password') })
  vider(
    dialogue,
    h(
      'div',
      { class: 'dialogue' },
      h('h2', {}, 'Votre clé API'),
      h(
        'p',
        { class: 'petit' },
        'La clé prouve à OpenAI qui paie l’appel. Collez celle que l’enseignant vous donne. ',
        'Elle reste dans ce navigateur et sur votre serveur du labo : elle n’est jamais enregistrée dans le code ni envoyée sur GitHub.',
      ),
      etatServeur.cle_dans_env && h('p', { class: 'succes' }, 'Une clé est déjà dans le fichier .env : le labo s’en sert si ce champ est vide.'),
      champ,
      h('label', { class: 'interrupteur' }, voir, 'Afficher la clé'),
      h(
        'div',
        { class: 'ligne' },
        h('button', { class: 'btn clair', onclick: () => { memoire.ecrire('cle', ''); majBoutonCle(); dialogue.close() } }, 'Effacer'),
        h('span', { class: 'espace' }),
        h('button', { class: 'btn clair', onclick: () => dialogue.close() }, 'Annuler'),
        h('button', { class: 'btn rouge', onclick: () => { memoire.ecrire('cle', champ.value.trim()); majBoutonCle(); dialogue.close() } }, 'Enregistrer'),
      ),
    ),
  )
  dialogue.showModal()
  champ.focus()
}
export { ouvrirCle }

// --- Le routeur : #/1, #/2… ----------------------------------------------------------
let nettoyer = null
let generation = 0
async function afficher() {
  // Si l'on change de page pendant un chargement, l'ancienne page abandonne.
  const moi = ++generation
  const route = location.hash.replace(/^#\/?/, '')
  for (const a of nav.querySelectorAll('[data-section]')) a.classList.toggle('actif', SECTIONS.find((s) => s.route === a.dataset.section).actif(route))
  for (const a of sousNav.children) a.classList.toggle('actif', a.dataset.route === route)
  sousNav.classList.toggle('visible', SECTIONS[1].actif(route))
  document.body.classList.toggle('mode-jeu', SECTIONS[0].actif(route))
  const atelier = ATELIERS.find((a) => a.route === route)
  try {
    nettoyer?.()
  } catch {}
  nettoyer = null
  vider(contenu, h('div', { class: 'page' }, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ' Chargement…')))
  try {
    let module
    let titre
    if (atelier) [module, titre] = [await atelier.vue(), atelier.titre]
    else if (route.startsWith('jeu/')) [module, titre] = [await import('../jeu/vue-niveau.js'), 'Le jeu']
    else if (route === 'bac-a-sable') [module, titre] = [await import('../vues/accueil.js'), 'Bac à sable']
    else [module, titre] = [await import('../jeu/vue-carte.js'), 'Le jeu']
    if (moi !== generation) return
    vider(contenu)
    const n = await module.rendre(contenu, { ouvrirCle, route })
    if (moi !== generation) {
      if (typeof n === 'function') n()
      return
    }
    if (typeof n === 'function') nettoyer = n
    document.title = `${titre} · Labo API`
    window.scrollTo(0, 0)
  } catch (e) {
    console.error(e)
    vider(
      contenu,
      h(
        'div',
        { class: 'page' },
        h('div', { class: 'erreur' }, h('b', {}, 'Cette page n’a pas pu se charger. '), String(e.message || e)),
        h('p', { class: 'discret', style: { marginTop: '10px' } }, 'Si vous venez de modifier un fichier du dossier ateliers/, il contient sans doute une faute de frappe (une virgule, un guillemet). Le détail est dans la console du navigateur (F12).'),
      ),
    )
  }
}
window.addEventListener('hashchange', afficher)

fetch('/api/etat')
  .then((r) => r.json())
  .then((e) => (etatServeur = e))
  .catch(() => {})
  .finally(() => {
    majBoutonCle()
    afficher()
  })
