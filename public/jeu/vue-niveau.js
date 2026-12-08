// L'écran d'un niveau : le ticket, la requête à réparer, le juge, la réponse, et Marcel.

import { h, vider, nombre, dollars, secondes, jsonEnCouleur } from '../js/ui.js'
import { appel, texteDe, fichierEnDataUrl } from '../js/api.js'
import { NIVEAUX, CONVERSATION } from './niveaux.js'
import * as M from './moteur.js'
import { editeur } from './editeur.js'
import { creerMecano, expliquerErreur } from './mecano.js'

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

  const nettoyages = []
  const etat = { serie: 0, echecs: 0, dernier: null, requete: () => '' }

  // --- Marcel --------------------------------------------------------------------------
  const mecano = creerMecano({
    id,
    contexte: () => ({ niveau, requete: etat.requete(), dernier: etat.dernier }),
    surAide: () => {
      M.noterAide(id)
      dessinerEtoiles()
    },
  })

  // --- L'en-tête : retour, titre, étoiles, chrono ------------------------------------------------
  const zoneEtoiles = h('div', { class: 'jeu-etoiles' })
  const zoneChrono = h('div', { class: 'jeu-chrono' })
  function dessinerEtoiles() {
    const f = M.fiche(id)
    const slots = [
      ['Réparé', f.reussi],
      [niveau.bonus + (niveau.serie && !f.bonus ? ` (série : ${etat.serie}/${niveau.serie})` : ''), f.bonus && f.reussi],
      ['Sans aide', f.reussi && !f.aide, f.aide],
    ]
    vider(zoneEtoiles, slots.map(([t, allume, perdu]) => h('div', { class: 'etoile-slot' + (allume ? ' allume' : '') + (perdu ? ' perdu' : '') }, h('span', { class: 'etoile' }, '★'), h('span', {}, perdu ? t + ' (perdue)' : t))))
  }
  function majChrono() {
    const f = M.fiche(id)
    zoneChrono.textContent = '⏱ ' + M.chrono(M.duree(f)) + (f.reussi ? ' · code ' + M.code(niveau) : '')
  }
  const minuterie = setInterval(majChrono, 1000)
  nettoyages.push(() => clearInterval(minuterie))

  const tete = h(
    'header',
    { class: 'jeu-tete' },
    h('a', { class: 'btn clair petit', href: '#/' }, '← La carte'),
    h('div', { class: 'jeu-titre' }, h('p', { class: 'surtitre' }, niveau.boss ? 'Le boss' : `Panne ${index + 1} sur ${NIVEAUX.filter((n) => !n.boss).length} · ${niveau.lieu}`), h('h1', {}, niveau.titre)),
    zoneEtoiles,
    zoneChrono,
  )

  // --- Colonne de gauche : le ticket, les objectifs, le matériel ---------------------------------
  const gauche = h('div', { class: 'colonne' })
  const droite = h('div', { class: 'colonne jeu-droite' })
  gauche.append(
    h('div', { class: 'ticket' }, h('span', { class: 'ticket-tampon' }, niveau.boss ? 'BOSS' : `TICKET N° ${String(niveau.id).padStart(2, '0')}`), h('p', {}, niveau.ticket)),
  )
  const extra = dessinerExtra(niveau)
  if (extra) gauche.append(extra)

  // --- Colonne de droite : le juge et la réponse -----------------------------------------
  const juge = h('div', { class: 'carte juge' })
  const reponse = h('div', { class: 'colonne' })
  droite.append(juge, reponse)
  function afficherJuge(criteres, { attente = false } = {}) {
    const f = M.fiche(id)
    vider(
      juge,
      h('div', { class: 'ligne' }, h('h3', {}, 'Le juge'), h('span', { class: 'espace' }), h('span', { class: 'discret petit' }, `${f.essais} envoi(s)`)),
      h(
        'ul',
        { class: 'criteres' },
        criteres.map((c) => h('li', { class: attente ? 'attente' : c.ok ? 'ok' : 'ko' }, h('span', { class: 'puce' }, attente ? '·' : c.ok ? '✓' : '✗'), c.texte)),
      ),
      h('p', { class: 'bonus-ligne' }, h('span', { class: 'etoile' + (f.bonus ? ' allume' : '') }, '★'), ' Bonus : ', niveau.bonus, niveau.serie ? ` · série actuelle ${etat.serie}/${niveau.serie}` : ''),
    )
  }
  afficherJuge(niveau.objectifs.map((t) => ({ texte: t })), { attente: true })

  function afficherReponse(r, corps) {
    const texte = r.ok ? texteDe(r.reponse) : ''
    const appels = (r.reponse?.output || []).filter((x) => x.type === 'function_call')
    const u = r.usage || {}
    vider(
      reponse,
      h(
        'div',
        { class: 'carte colonne' },
        h('div', { class: 'ligne' }, h('h3', {}, 'La réponse'), h('span', { class: 'espace' }), h('span', { class: `code-http c${String(r.statut)[0]}` }, r.statut || 'échec')),
        !r.ok && h('div', { class: 'erreur' }, r.reponse?.error?.message || r.reponse?.erreur || 'Erreur'),
        r.ok && texte && h('div', { class: 'texte-modele' }, texte),
        r.ok &&
          appels.map((a) =>
            h('div', { class: 'appel-outil' }, h('p', { class: 'surtitre' }, 'Le modèle ne répond pas : il demande un outil'), h('p', { class: 'mono' }, `${a.name}(${a.arguments})`), h('p', { class: 'discret petit mono' }, `call_id : ${a.call_id}`)),
          ),
        r.ok &&
          h(
            'div',
            { class: 'chiffres' },
            chiffre('Jetons envoyés', nombre(u.entree)),
            chiffre('Jetons écrits', nombre(u.sortie) + (u.reflexion ? ` (dont ${nombre(u.reflexion)} de réflexion)` : '')),
            chiffre('Coût', dollars(r.cout), niveau.id === 4),
            chiffre('Temps', secondes(r.duree_ms)),
          ),
        h('details', {}, h('summary', {}, 'La requête envoyée'), h('pre', { class: 'json', html: `<span class="b">POST</span> https://api.openai.com${niveau.chemin}\n\n` + jsonEnCouleur(corps) })),
        h('details', {}, h('summary', {}, 'La réponse complète (JSON)'), h('pre', { class: 'json', html: jsonEnCouleur(r.reponse) })),
      ),
    )
  }

  // --- Après chaque envoi : juger, compter les étoiles, faire parler Marcel ------------------------
  function conclure(jugement, extraDernier = {}) {
    const criteres = jugement.criteres
    const reussi = criteres.every((c) => c.ok)
    let bonus
    if (niveau.serie) {
      etat.serie = reussi ? etat.serie + 1 : 0
      bonus = etat.serie >= niveau.serie
    } else bonus = reussi && Boolean(jugement.bonus)
    etat.dernier = { ...etat.dernier, ...extraDernier, criteres }
    afficherJuge(criteres)

    if (reussi) {
      const res = M.noterReussite(id, bonus)
      dessinerEtoiles()
      majChrono()
      if (res.premiereFois || res.nouveauBonus) victoire(res)
      else if (niveau.serie && !M.fiche(id).bonus) mecano.dire(`Encore juste ! Série : ${etat.serie}/${niveau.serie}. Continuez pour le bonus.`, { humeur: 'joie', duree: 5000 })
      else mecano.dire('Toujours réparé. Vous pouvez passer à la suite !', { humeur: 'joie', duree: 4000 })
    } else {
      etat.echecs += 1
      if (niveau.serie && M.fiche(id).reussi) dessinerEtoiles()
      const rate = criteres.find((c) => !c.ok)
      const actions = etat.echecs >= 2 ? [{ texte: 'Un indice ?', fn: () => mecano.donnerIndice() }] : []
      mecano.dire(h('div', {}, h('p', {}, 'Pas encore. Le juge bloque sur :'), h('p', { class: 'marcel-cite' }, rate?.texte || ''), etat.echecs >= 2 && h('p', { class: 'marcel-petit' }, 'Je peux vous aider si vous voulez.')), {
        humeur: 'oups',
        actions,
      })
    }
  }

  function erreurApi(r) {
    if (niveau.serie) etat.serie = 0
    etat.echecs += 1
    afficherJuge(niveau.objectifs.map((t) => ({ texte: t, ok: false })))
    mecano.dire(expliquerErreur(r), { humeur: 'oups', actions: etat.echecs >= 2 ? [{ texte: 'Un indice ?', fn: () => mecano.donnerIndice() }] : [] })
  }

  // Un envoi « standard » : on compte l'essai, on appelle, on affiche.
  async function envoyerCorps(corps, etiquette) {
    M.compterEssai(id)
    const r = await appel(`jeu-${id}`, niveau.chemin, corps, { etiquette: etiquette || `Panne ${id} · essai ${M.fiche(id).essais}` })
    etat.dernier = { r, texte: r.ok ? texteDe(r.reponse) : '' }
    return r
  }

  // --- La victoire -------------------------------------------------------------------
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

  // --- Montage -------------------------------------------------------------------------------
  racine.append(h('div', { class: 'page jeu-niveau' }, tete, h('div', { class: 'jeu-grille' }, gauche, droite)), mecano.element, voile)
  dessinerEtoiles()
  majChrono()

  const api = { niveau, gauche, droite, mecano, etat, envoyerCorps, afficherReponse, afficherJuge, conclure, erreurApi, remplirFichiers, nettoyages }
  if (niveau.special) {
    const mod = await import(`./speciaux/${niveau.special}.js`)
    await mod.monter(api)
  } else montageStandard(api)

  if (M.fiche(id).essais === 0) setTimeout(() => mecano.dire(niveau.boss ? 'Le dernier dossier. Je vous regarde faire !' : 'Lisez le ticket, réparez la requête, puis « Envoyer ». Je suis là si ça bloque : cliquez sur moi.', { duree: 7000 }), 600)

  return () => nettoyages.forEach((fn) => fn())
}

// Le niveau standard : un éditeur, un bouton Envoyer.
function montageStandard(api) {
  const { niveau, gauche, mecano, etat } = api
  const cle = `jeu:requete:${niveau.id}`
  const sauve = localStorage.getItem('labo:' + cle)
  const ed = editeur({ valeur: sauve ?? niveau.depart, lignes: 18, surChangement: (t) => localStorage.setItem('labo:' + cle, t) })
  etat.requete = () => ed.lire()
  const bouton = h('button', { class: 'btn rouge gros', onclick: envoyer }, 'Envoyer')
  gauche.append(
    h(
      'div',
      { class: 'carte colonne carte-editeur' },
      h(
        'div',
        { class: 'ligne' },
        h('span', { class: 'mono petit' }, h('b', {}, 'POST'), ` https://api.openai.com${niveau.chemin}`),
        h('span', { class: 'espace' }),
        h('button', { class: 'btn clair petit', onclick: () => ed.formater() }, 'Mettre en forme'),
        h('button', { class: 'btn clair petit', onclick: () => ed.ecrire(niveau.depart) }, 'Recommencer'),
      ),
      ed.element,
      h('div', { class: 'ligne' }, bouton, h('span', { class: 'discret petit' }, 'Ctrl + Entrée pour envoyer')),
    ),
  )
  ed.zone.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) envoyer()
  })

  async function envoyer() {
    const a = ed.analyser()
    if (!a.ok) {
      etat.dernier = { erreurJson: `ligne ${a.ligne} : ${a.message}` }
      ed.allerLigne(a.ligne)
      mecano.dire(h('div', {}, h('p', {}, `Le JSON ne se lit pas, ligne ${a.ligne} :`), h('p', { class: 'marcel-cite' }, a.message), h('p', { class: 'marcel-petit' }, 'Rien n’est parti : l’API n’a même pas été appelée.')), { humeur: 'oups' })
      return
    }
    bouton.disabled = true
    bouton.textContent = 'Envoi…'
    try {
      const corps = await api.remplirFichiers(structuredClone(a.valeur))
      const r = await api.envoyerCorps(corps)
      api.afficherReponse(r, corps)
      if (!r.ok) return api.erreurApi(r)
      const jugement = niveau.juger({ corps, r, texte: texteDe(r.reponse), fiche: M.fiche(niveau.id) })
      api.conclure(jugement)
    } finally {
      bouton.disabled = false
      bouton.textContent = 'Envoyer'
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

function dessinerExtra(niveau) {
  if (niveau.extra === 'conversation') {
    return h(
      'div',
      { class: 'carte colonne' },
      h('h3', {}, 'La conversation d’avant'),
      h('p', { class: 'discret petit' }, 'Elle s’est bien passée… mais le programme ne l’a pas renvoyée au modèle.'),
      h('div', { class: 'fil' }, CONVERSATION.map((m) => h('div', { class: 'bulle ' + (m.role === 'user' ? 'moi' : 'ia') }, h('div', { class: 'meta' }, m.role === 'user' ? 'Léa (user)' : 'Assistant (assistant)'), m.content))),
    )
  }
  if (niveau.extra?.startsWith('pdf:')) {
    const url = '/' + niveau.extra.slice(4)
    return h(
      'div',
      { class: 'carte colonne' },
      h('div', { class: 'ligne' }, h('h3', {}, 'La facture'), h('span', { class: 'espace' }), h('a', { class: 'petit', href: url, target: '_blank' }, 'Ouvrir en grand')),
      h('iframe', { src: url + '#toolbar=0&view=FitH', class: 'apercu-pdf', title: 'Facture' }),
      h('p', { class: 'discret petit' }, 'Dans la requête, "{{' + url.split('/').pop() + '}}" est remplacé par le contenu du PDF au moment de l’envoi.'),
    )
  }
  if (niveau.extra === 'fiche-outil') {
    return h(
      'div',
      { class: 'carte colonne' },
      h('h3', {}, 'Ce que le programme du garage sait faire'),
      h('div', { class: 'boite code' }, 'voir_agenda(jour)\n→ les créneaux libres de ce jour\n   jour : lundi, mardi, mercredi, jeudi ou vendredi'),
      h('p', { class: 'discret petit' }, 'Le modèle ne verra jamais ce code. Il ne verra que ce que vous écrivez dans « tools ».'),
    )
  }
  return null
}

const chiffre = (titre, valeur, fort) => h('div', { class: 'chiffre' + (fort ? ' fort' : '') }, h('span', {}, titre), h('b', {}, valeur))

function confettis(parent) {
  const couleurs = ['#e51f48', '#f5b301', '#1f7a4d', '#1f5fa8', '#ffffff']
  for (let i = 0; i < 70; i++) {
    const c = h('i', { class: 'confetti', style: { left: Math.random() * 100 + '%', background: couleurs[i % couleurs.length], animationDelay: Math.random() * 0.6 + 's', animationDuration: 1.8 + Math.random() * 1.4 + 's', transform: `rotate(${Math.random() * 360}deg)` } })
    parent.append(c)
    setTimeout(() => c.remove(), 4000)
  }
}
