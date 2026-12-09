// L'écran d'un niveau : une scène qui réagit, une console où l'on écrit la requête,
// des voyants pour les objectifs, et Marcel quand ça bloque.

import { h, vider } from '../js/ui.js'
import { appel, texteDe, fichierEnDataUrl } from '../js/api.js'
import { NIVEAUX } from './niveaux.js'
import * as M from './moteur.js'
import { editeur } from './editeur.js'
import { creerMecano, expliquerErreur } from './mecano.js'
import { creerPlateau } from './plateau.js'
import { MISES_EN_SCENE } from './scenes.js'
import { sons } from './sons.js'

export async function rendre(racine, { route }) {
  const id = Number(route.split('/')[1])
  const index = NIVEAUX.findIndex((n) => n.id === id)
  const niveau = NIVEAUX[index]
  M.declarerNiveaux(NIVEAUX)
  if (!niveau || !M.pseudo()) {
    location.hash = '#/'
    return
  }
  if (!M.estOuvert(NIVEAUX, index)) {
    racine.append(h('div', { class: 'page' }, h('div', { class: 'carte' }, h('h2', {}, 'Ce niveau est encore fermé'), h('p', { style: { marginTop: '8px' } }, 'Réparez d’abord la panne précédente. '), h('a', { class: 'btn rouge', href: '#/', style: { marginTop: '12px' } }, '← La carte'))))
    return
  }
  M.commencer(id)

  const mod = niveau.special ? await import(`./speciaux/${niveau.special}.js`) : null
  const mise = mod?.MISE || MISES_EN_SCENE[id] || { decor: 'reception', robot: { x: 410, y: 150, l: 135 } }
  const total = NIVEAUX.filter((n) => !n.boss).length
  const p = creerPlateau({ niveau, mise, numero: index + 1, total })
  const s = {}
  const etat = { serie: 0, echecs: 0, dernier: null, requete: () => '' }
  const nettoyages = p.nettoyages

  const mecano = creerMecano({
    id,
    contexte: () => ({ niveau, requete: etat.requete(), dernier: etat.dernier }),
    surAide: () => {
      M.noterAide(id)
      p.etoiles()
    },
  })

  // --- Après chaque envoi : juger, allumer les voyants, compter les étoiles ------------------------
  function conclure(jugement, extraDernier = {}) {
    const criteres = jugement.criteres
    const reussi = criteres.every((c) => c.ok)
    let bonus
    if (niveau.serie) {
      etat.serie = reussi ? etat.serie + 1 : 0
      bonus = etat.serie >= niveau.serie
      p.serie(etat.serie)
    } else bonus = reussi && Boolean(jugement.bonus)
    etat.dernier = { ...etat.dernier, ...extraDernier, criteres }
    p.objectifs(criteres)

    if (reussi) {
      const res = M.noterReussite(id, bonus)
      p.robot.etat('content')
      p.etoiles()
      p.chrono()
      sons.succes()
      if (res.premiereFois || res.nouveauBonus) setTimeout(() => victoire(res), 1400)
      else if (niveau.serie && !M.fiche(id).bonus) mecano.dire(`Encore juste ! Série : ${etat.serie}/${niveau.serie}. Continuez pour le bonus.`, { humeur: 'joie', duree: 5000 })
      else mecano.dire('Toujours réparé. Vous pouvez passer à la suite !', { humeur: 'joie', duree: 4000 })
    } else {
      etat.echecs += 1
      p.robot.etat('repos')
      if (niveau.serie && M.fiche(id).reussi) p.etoiles()
      sons.ko()
      const rate = criteres.find((c) => !c.ok)
      const actions = etat.echecs >= 2 ? [{ texte: 'Un indice ?', fn: () => mecano.donnerIndice() }] : []
      mecano.dire(h('div', {}, h('p', {}, 'Pas encore. Ce voyant reste rouge :'), h('p', { class: 'marcel-cite' }, rate?.texte || ''), etat.echecs >= 2 && h('p', { class: 'marcel-petit' }, 'Je peux vous aider si vous voulez.')), { humeur: 'oups', actions })
    }
  }

  function erreurApi(r) {
    if (niveau.serie) {
      etat.serie = 0
      p.serie(0)
    }
    etat.echecs += 1
    p.objectifs(niveau.objectifs.map((t) => ({ texte: t, ok: false })))
    mecano.dire(expliquerErreur(r), { humeur: 'oups', actions: etat.echecs >= 2 ? [{ texte: 'Un indice ?', fn: () => mecano.donnerIndice() }] : [] })
  }

  function jsonCasse(a) {
    etat.dernier = { erreurJson: `ligne ${a.ligne} : ${a.message}` }
    p.robot.etat('erreur', '{ ? }')
    p.secouer()
    sons.erreur()
    mecano.dire(h('div', {}, h('p', {}, `Le JSON ne se lit pas, ligne ${a.ligne} :`), h('p', { class: 'marcel-cite' }, a.message), h('p', { class: 'marcel-petit' }, 'Rien n’est parti : l’enveloppe n’a même pas quitté le bureau.')), { humeur: 'oups' })
  }

  // Un envoi : on compte l'essai, l'enveloppe part, revient, on affiche.
  async function envoyerCorps(corps, etiquette, options = {}) {
    if (!options.sansEssai) M.compterEssai(id)
    const r = await p.envoyer(() => appel(`jeu-${id}`, options.chemin || niveau.chemin, corps, { etiquette: etiquette || `Panne ${id} · essai ${M.fiche(id).essais}` }), options)
    etat.dernier = { r, texte: r.ok ? texteDe(r.reponse) : '' }
    p.afficherReponse(r, corps, options.chemin || niveau.chemin)
    return r
  }

  // --- La victoire -------------------------------------------------------------------------------
  const voile = h('div', { class: 'victoire-voile', onclick: (e) => e.target === voile && voile.classList.remove('ouvert') })
  const surEchap = (e) => e.key === 'Escape' && voile.classList.remove('ouvert')
  document.addEventListener('keydown', surEchap)
  nettoyages.push(() => document.removeEventListener('keydown', surEchap))
  function victoire(res) {
    const f = M.fiche(id)
    const n = M.etoiles(f)
    const suivant = NIVEAUX[index + 1]
    const code = M.code(niveau)
    mecano.fermer()
    sons.victoire()
    vider(
      voile,
      h(
        'div',
        { class: 'victoire' },
        h('button', { class: 'victoire-fermer', title: 'Fermer', onclick: () => voile.classList.remove('ouvert') }, '×'),
        h('p', { class: 'victoire-tampon' }, niveau.boss ? 'BOSS BATTU' : res.premiereFois ? 'PANNE RÉPARÉE' : 'BONUS !'),
        h('div', { class: 'victoire-etoiles' }, [0, 1, 2].map((i) => h('span', { class: 'etoile' + (i < n ? ' allume' : ''), style: { animationDelay: `${0.15 + i * 0.25}s` } }, '★'))),
        h('p', { class: 'discret' }, `${f.essais} envoi(s) · ${M.chrono(M.duree(f))}`),
        h('div', { class: 'victoire-code' }, h('span', { class: 'discret petit' }, 'Votre code'), h('b', { class: 'mono' }, code), h('button', { class: 'btn petit clair', onclick: (e) => navigator.clipboard?.writeText(code).then(() => (e.target.textContent = 'Copié')).catch(() => (e.target.textContent = 'Copiez à la main')) }, 'Copier')),
        h('div', { class: 'victoire-lecon' }, h('p', { class: 'surtitre' }, 'Ce que vous venez de faire'), h('p', {}, niveau.apprendre)),
        h(
          'div',
          { class: 'ligne', style: { justifyContent: 'center', marginTop: '6px' } },
          !f.bonus && h('button', { class: 'btn clair', onclick: () => voile.classList.remove('ouvert') }, 'Rester pour le bonus'),
          suivant ? h('a', { class: 'btn rouge', href: `#/jeu/${suivant.id}` }, `Panne suivante : ${suivant.titre} →`) : h('a', { class: 'btn rouge', href: '#/' }, 'Retour à la carte'),
        ),
      ),
    )
    voile.classList.add('ouvert')
    confettis(voile)
  }

  // --- Montage -------------------------------------------------------------------------------------
  racine.append(p.element, mecano.element, voile)
  const fiche = M.fiche(id)
  p.robot.etat(fiche.reussi ? 'repos' : 'casse', fiche.reussi ? '' : 'ERR')
  p.objectifs(niveau.objectifs.map((t) => ({ texte: t })), { enAttente: true })
  mise.preparer?.(p, s)

  const api = { niveau, p, s, mise, mecano, etat, envoyerCorps, conclure, erreurApi, jsonCasse, remplirFichiers, nettoyages, editeur }
  if (mod) await mod.monter(api)
  else montageStandard(api)

  if (fiche.essais === 0 && !fiche.reussi) {
    p.briefing().then(() => setTimeout(() => mecano.dire(niveau.boss ? 'Le dernier dossier. Je vous regarde faire !' : 'Réparez la requête dans la console, à droite, puis « Envoyer ». Je suis là si ça bloque : cliquez sur moi.', { duree: 7000 }), 300))
  }

  return () => nettoyages.forEach((fn) => fn())
}

// Le niveau standard : une requête à réparer dans la console, un bouton Envoyer.
function montageStandard(api) {
  const { niveau, p, s, mise, mecano, etat } = api
  const cle = `labo:jeu:requete:${niveau.id}`
  const ed = editeur({
    valeur: localStorage.getItem(cle) ?? niveau.depart,
    lignes: 16,
    surChangement: (t) => {
      localStorage.setItem(cle, t)
      surEdition()
    },
  })
  etat.requete = () => ed.lire()
  const bouton = h('button', { class: 'bouton-envoyer', onclick: envoyer }, h('span', {}, '✉'), 'Envoyer')
  p.corpsRequete.append(
    h(
      'div',
      { class: 'console-ligne' },
      h('span', { class: 'console-adresse' }, h('b', {}, 'POST'), ` https://api.openai.com${niveau.chemin}`),
      h('span', { class: 'espace' }),
      h('button', { class: 'console-mini', onclick: () => ed.formater() }, 'Mettre en forme'),
      h('button', { class: 'console-mini', onclick: () => ed.ecrire(niveau.depart) }, 'Recommencer'),
    ),
    ed.element,
    h('div', { class: 'console-ligne' }, bouton, h('span', { class: 'console-gris' }, 'Ctrl + Entrée')),
  )
  ed.zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) envoyer()
  })
  function surEdition() {
    if (!mise.surEdition) return
    const a = ed.analyser()
    mise.surEdition(p, s, a.ok ? a.valeur : null)
  }
  surEdition()

  async function envoyer() {
    if (bouton.disabled) return
    const a = ed.analyser()
    if (!a.ok) {
      ed.allerLigne(a.ligne)
      return api.jsonCasse(a)
    }
    bouton.disabled = true
    mecano.fermer()
    try {
      const corps = await api.remplirFichiers(structuredClone(a.valeur))
      const r = await api.envoyerCorps(corps)
      if (!r.ok) {
        mise.surErreur?.(p, s, r)
        return api.erreurApi(r)
      }
      const texte = texteDe(r.reponse)
      const jugement = niveau.juger({ corps, r, texte, fiche: M.fiche(niveau.id) })
      await mise.jouer?.(p, s, { r, corps, texte, jugement, reussi: jugement.criteres.every((c) => c.ok) })
      api.conclure(jugement)
    } finally {
      bouton.disabled = false
    }
  }
}

// Remplace "{{facture-2-pieces.pdf}}" par le contenu du PDF, au moment de l'envoi.
async function remplirFichiers(o) {
  if (typeof o === 'string') {
    const m = o.match(/^\{\{([\w.-]+\.pdf)\}\}$/)
    return m ? await fichierEnDataUrl(`donnees/factures/${m[1]}`) : o
  }
  if (Array.isArray(o)) return Promise.all(o.map(remplirFichiers))
  if (o && typeof o === 'object') {
    for (const k of Object.keys(o)) o[k] = await remplirFichiers(o[k])
  }
  return o
}

function confettis(parent) {
  const couleurs = ['#e51f48', '#f5b301', '#1f7a4d', '#1f5fa8', '#ffffff']
  for (let i = 0; i < 70; i++) {
    const c = h('i', { class: 'confetti', style: { left: Math.random() * 100 + '%', background: couleurs[i % couleurs.length], animationDelay: Math.random() * 0.6 + 's', animationDuration: 1.8 + Math.random() * 1.4 + 's', transform: `rotate(${Math.random() * 360}deg)` } })
    parent.append(c)
    setTimeout(() => c.remove(), 4000)
  }
}
