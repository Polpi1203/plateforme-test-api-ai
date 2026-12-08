// Panne 7 · Le trieur : dix e-mails passent par l'API Decisions,
// et le seuil décide ce que le programme trie seul.

import { h, vider, dollars, jsonEnCouleur } from '../../js/ui.js'
import { appel } from '../../js/api.js'
import { EMAILS } from '/ateliers/3-decider.js'
import { editeur } from '../editeur.js'
import * as M from '../moteur.js'

// Les bonnes piles (le jeu de référence). Quand deux piles se défendent, les deux sont acceptées.
const ATTENDU = {
  1: ['facturation', 'reclamation'],
  2: ['atelier'],
  3: ['reclamation'],
  4: ['autre'],
  5: ['atelier'],
  6: ['vente'],
  7: ['facturation'],
  8: ['autre'],
  9: ['facturation'],
  10: ['autre', 'atelier'],
}

const texteEmail = (e) => `De : ${e.de}\nObjet : ${e.objet}\n\n${e.texte}`

export async function monter(api) {
  const { niveau, gauche, droite, mecano, etat } = api
  const cle = 'labo:jeu:requete:7'
  const ed = editeur({ valeur: localStorage.getItem(cle) ?? niveau.depart, lignes: 22, surChangement: (t) => localStorage.setItem(cle, t) })
  etat.requete = () => ed.lire() + `\n\nSeuil du programme : ${seuil}`

  let seuil = Number(localStorage.getItem('labo:jeu:seuil:7') || 0.6)
  let resultats = null // [{ e, choix, confiance }]
  const valeur = h('b', { class: 'mono' })
  const curseur = h('input', {
    type: 'range', min: 0.5, max: 0.99, step: 0.01, value: seuil,
    oninput: () => { seuil = Number(curseur.value); localStorage.setItem('labo:jeu:seuil:7', seuil); dessiner(false) },
    onchange: () => resultats && dessiner(true),
  })
  const bouton = h('button', { class: 'btn rouge gros', onclick: envoyer }, 'Trier les 10 e-mails')
  const tableau = h('div', { class: 'carte colonne' }, h('h3', {}, 'La boîte de réception'), h('p', { class: 'discret petit' }, 'Envoyez pour voir où chaque e-mail atterrit.'))

  gauche.append(
    h(
      'div',
      { class: 'carte colonne carte-editeur' },
      h('div', { class: 'ligne' }, h('span', { class: 'mono petit' }, h('b', {}, 'POST'), ' https://api.openai.com/v1/decisions'), h('span', { class: 'espace' }), h('button', { class: 'btn clair petit', onclick: () => ed.ecrire(niveau.depart) }, 'Recommencer')),
      h('p', { class: 'discret petit' }, 'Le programme envoie cette requête une fois par e-mail : il remplace "{{e-mail}}" par le texte de l’e-mail.'),
      ed.element,
    ),
    h(
      'div',
      { class: 'carte colonne' },
      h('h3', {}, 'La règle du programme'),
      h('p', { class: 'petit' }, 'Si la confiance sur la pile est au moins de ', valeur, ', le programme trie seul. Sinon, un humain trie.'),
      curseur,
      h('div', { class: 'ligne' }, bouton),
    ),
  )
  droite.insertBefore(tableau, droite.children[1])
  dessiner(false)

  async function envoyer() {
    const a = ed.analyser()
    if (!a.ok) {
      ed.allerLigne(a.ligne)
      return mecano.dire(`Le JSON ne se lit pas, ligne ${a.ligne} : ${a.message}`, { humeur: 'oups' })
    }
    if (a.valeur.input !== '{{e-mail}}') {
      return mecano.dire('Laissez "input": "{{e-mail}}" : c’est là que le programme glisse chaque e-mail.', { humeur: 'oups' })
    }
    const question = (a.valeur.questions || []).find((q) => q.type === 'choice')
    if (!question) return mecano.dire('Il faut une question de type « choice » : c’est elle qui choisit la pile.', { humeur: 'oups' })

    bouton.disabled = true
    bouton.textContent = 'Tri en cours…'
    M.compterEssai(7)
    const reponses = await Promise.all(
      EMAILS.map((e) => appel('jeu-7', '/v1/decisions', { ...a.valeur, input: texteEmail(e) }, { etiquette: `E-mail ${e.id}` }).then((r) => ({ e, r }))),
    )
    bouton.disabled = false
    bouton.textContent = 'Trier les 10 e-mails'
    const rate = reponses.find((x) => !x.r.ok)
    etat.dernier = { r: rate?.r || reponses[0].r, texte: '' }
    if (rate) {
      api.afficherReponse(rate.r, { ...a.valeur, input: texteEmail(rate.e) })
      return api.erreurApi(rate.r)
    }
    resultats = reponses.map(({ e, r }) => {
      const rep = (r.reponse.answers || []).find((x) => x.name === question.name) || {}
      const probas = lireProbas(rep)
      return { e, choix: rep.choice ?? probas.sort((x, y) => y.p - x.p)[0]?.nom, confiance: rep.confidence ?? Math.max(0, ...probas.map((p) => p.p)), cout: r.cout, brut: r.reponse }
    })
    dessiner(true)
  }

  function dessiner(juger) {
    valeur.textContent = Math.round(seuil * 100) + ' %'
    if (!resultats) return
    let seuls = 0
    let erreurs = 0
    const lignes = resultats.map(({ e, choix, confiance }) => {
      const auto = confiance >= seuil
      const juste = ATTENDU[e.id].includes(choix)
      if (auto) {
        seuls++
        if (!juste) erreurs++
      }
      return h(
        'tr',
        { class: auto ? (juste ? 'ok' : 'faux') : '' },
        h('td', {}, h('b', {}, `${e.id}. `), e.objet, h('div', { class: 'discret petit' }, e.de)),
        h('td', { class: 'mono' }, choix ?? '–'),
        h('td', { class: 'mono' }, Math.round(confiance * 100) + ' %'),
        h('td', {}, auto ? h('span', { class: 'etiquette ' + (juste ? 'vert' : 'rouge') }, juste ? 'trié seul ✓' : 'trié seul ✗ erreur') : h('span', { class: 'etiquette orange' }, 'un humain trie')),
      )
    })
    const cout = resultats.reduce((s, x) => s + x.cout, 0)
    vider(
      tableau,
      h('div', { class: 'ligne' }, h('h3', {}, 'La boîte de réception'), h('span', { class: 'espace' }), h('span', { class: 'discret petit' }, `10 appels · ${dollars(cout)}`)),
      h('div', { class: 'scroll-x' }, h('table', { class: 'tab tri' }, h('thead', {}, h('tr', {}, h('th', {}, 'E-mail'), h('th', {}, 'Pile'), h('th', {}, 'Confiance'), h('th', {}, 'Le programme'))), h('tbody', {}, lignes))),
      h('p', { class: 'petit' }, h('b', {}, `${seuls} trié(s) seul(s)`), `, ${10 - seuls} pour un humain, `, h('b', { style: { color: erreurs ? 'var(--rouge)' : 'var(--vert)' } }, `${erreurs} erreur(s)`), '.'),
      h('details', {}, h('summary', { class: 'petit' }, 'La réponse de l’API pour l’e-mail 1'), h('pre', { class: 'json', html: jsonEnCouleur(resultats[0].brut) })),
    )
    if (juger) {
      api.conclure({
        criteres: [
          { texte: 'Les 10 e-mails sont passés', ok: resultats.every((x) => x.choix) },
          { texte: 'Aucune erreur dans ce que le programme trie seul', ok: erreurs === 0 },
          { texte: 'Au moins 6 e-mails triés seuls', ok: seuls >= 6 },
        ],
        bonus: erreurs === 0 && seuls >= 8,
      })
    }
  }
}

function lireProbas(rep) {
  const p = rep?.probabilities
  if (!p) return []
  if (Array.isArray(p)) return p.map((x, i) => ({ nom: x.value ?? x.label ?? x.choice ?? String(i), p: x.probability ?? x.p ?? 0 }))
  return Object.entries(p).map(([nom, v]) => ({ nom, p: v }))
}
