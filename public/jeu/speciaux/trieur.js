// Panne 7 · Le trieur : dix e-mails passent par l'API Decisions.
// Les bacs de la scène sont les choix écrits dans la requête ; le seuil décide
// ce que le programme range seul, le reste part sur la pile « un humain trie ».

import { h, vider, dollars } from '../../js/ui.js'
import { appel } from '../../js/api.js'
import { EMAILS_CAVE as EMAILS, ATTENDU_CAVE as ATTENDU } from '../tournee.js'
import * as M from '../moteur.js'
import { sons } from '../sons.js'

export const MISE = {
  decor: 'cave',
  donneur: 'vigneron',
  robot: { x: 40, y: 150, l: 100 },
  persos: [{ id: 'vigneron', x: 830, y: 150, l: 100, miroir: true }],
  ongletRequete: 'La requête et le seuil',
}

const texteEmail = (e) => `De : ${e.de}\nObjet : ${e.objet}\n\n${e.texte}`
const NOMS = { commande: 'Commande', livraison: 'Livraison', degustation: 'Dégustation', reclamation: 'Réclamation', autre: 'Autre' }

export async function monter(api) {
  const { niveau, p, mecano, etat, editeur } = api
  const cle = 'labo:jeu:requete:7'
  const ed = editeur({ valeur: localStorage.getItem(cle) ?? niveau.depart, lignes: 16, surChangement: (t) => { localStorage.setItem(cle, t); dessinerBacs() } })
  let seuil = Number(localStorage.getItem('labo:jeu:seuil:7') || 0.6)
  let resultats = null // [{ e, choix, confiance }]
  etat.requete = () => ed.lire() + `\n\nSeuil du programme : ${seuil}`

  // --- La scène : le bac d'arrivée, les bacs de tri, la pile humaine -----------------------------
  const arrivee = p.placer(h('div', { class: 'bac-arrivee' }, h('span', {}, '📥 Boîte de réception · 10 e-mails')), { x: 170, y: 30, l: 600, ht: 70 })
  const zoneBacs = h('div', { class: 'zone-bacs' })
  p.placer(zoneBacs, { x: 20, y: 300, l: 920, ht: 225 })
  const lettres = EMAILS.map((e) => {
    const el = h('button', { class: 'lettre', title: e.objet, onclick: () => montrerEmail(e) }, h('b', {}, e.id), h('span', { class: 'lettre-conf' }))
    return { e, el }
  })
  p.calque.append(arrivee, zoneBacs, ...lettres.map((l) => l.el))

  const valeur = h('b', {})
  const curseur = h('input', {
    type: 'range', min: 0.5, max: 0.99, step: 0.01, value: seuil, class: 'levier',
    oninput: () => { seuil = Number(curseur.value); localStorage.setItem('labo:jeu:seuil:7', seuil); valeur.textContent = Math.round(seuil * 100) + ' %'; ranger(false) },
    onchange: () => resultats && ranger(true),
  })
  valeur.textContent = Math.round(seuil * 100) + ' %'
  const bouton = h('button', { class: 'bouton-envoyer', onclick: envoyer }, h('span', {}, '✉'), 'Trier les 10 e-mails')
  p.corpsRequete.append(
    h('div', { class: 'console-ligne' }, h('span', { class: 'console-adresse' }, h('b', {}, 'POST'), ' https://api.openai.com/v1/decisions'), h('span', { class: 'espace' }), h('button', { class: 'console-mini', onclick: () => ed.ecrire(niveau.depart) }, 'Recommencer')),
    h('p', { class: 'console-gris' }, 'Le programme envoie cette requête une fois par e-mail : il remplace "{{e-mail}}" par le texte de l’e-mail. Chaque choix devient un bac dans la scène.'),
    ed.element,
    h('h4', {}, 'La règle du programme'),
    h('p', { class: 'console-gris' }, 'Si l’IA est sûre au moins à ', valeur, ', le programme range seul. Sinon, un humain trie.'),
    curseur,
    h('div', { class: 'console-ligne' }, bouton),
  )

  let bacs = {} // valeur → élément
  function choixDeLaRequete() {
    const a = ed.analyser()
    const q = a.ok ? (a.valeur.questions || []).find((x) => x.type === 'choice') : null
    return (q?.choices || []).map((c) => c.value).filter(Boolean)
  }
  function dessinerBacs() {
    const choix = [...new Set([...choixDeLaRequete(), ...(resultats || []).map((r) => r.choix).filter(Boolean)])]
    bacs = {}
    vider(
      zoneBacs,
      choix.map((c) => (bacs[c] = h('div', { class: 'bac' }, h('span', { class: 'bac-nom' }, NOMS[c] || c), h('div', { class: 'bac-pile' })))),
      (bacs.humain = h('div', { class: 'bac humain' }, h('span', { class: 'bac-nom' }, '🙋 Un humain trie'), h('div', { class: 'bac-pile' }))),
    )
    ranger(false)
  }

  // Place chaque lettre : dans l'arrivée, dans son bac, ou sur la pile humaine.
  function ranger(juger) {
    const r = p.scene.getBoundingClientRect()
    const compte = {}
    let seuls = 0
    let erreurs = 0
    for (const [i, { e, el }] of lettres.entries()) {
      const res = resultats?.find((x) => x.e.id === e.id)
      let cible
      let classe = 'lettre'
      if (!res) {
        cible = arrivee
      } else {
        const auto = res.confiance >= seuil && bacs[res.choix]
        const juste = ATTENDU[e.id].includes(res.choix)
        if (auto) {
          seuls++
          if (!juste) erreurs++
          classe += juste ? ' juste' : ' faux'
        } else classe += ' humaine'
        cible = auto ? bacs[res.choix] : bacs.humain
        el.querySelector('.lettre-conf').textContent = Math.round(res.confiance * 100) + '%'
      }
      el.className = classe
      const n = (compte[cible === arrivee ? 'arrivee' : res?.choix + (cible === bacs.humain ? 'h' : '')] ??= { n: 0 })
      const k = n.n++
      const cr = cible.getBoundingClientRect()
      const x = cible === arrivee ? cr.left - r.left + 14 + i * (cr.width - 28) / 10 : cr.left - r.left + 8 + (k % 3) * (cr.width - 16) / 3
      const y = cible === arrivee ? cr.top - r.top + 22 : cr.top - r.top + 28 + Math.floor(k / 3) * 34
      el.style.left = (x / r.width) * 100 + '%'
      el.style.top = (y / r.height) * 100 + '%'
      el.style.transitionDelay = juger === 'anime' ? i * 0.09 + 's' : '0s'
    }
    if (juger === true) {
      api.conclure({
        criteres: [
          { texte: 'Les 10 e-mails sont passés', ok: resultats.every((x) => x.choix) },
          { texte: 'Aucune erreur dans ce que le programme trie seul', ok: erreurs === 0 },
          { texte: 'Au moins 6 e-mails triés seuls', ok: seuls >= 6 },
        ],
        bonus: erreurs === 0 && seuls >= 8,
      })
      p.bulle('vigneron', erreurs ? `${erreurs} e-mail(s) dans le mauvais bac ! Ça, je n’en veux pas.` : seuls >= 6 ? `${seuls} rangés seuls, ${10 - seuls} pour moi. Ça me va !` : `Il m’en reste ${10 - seuls} à trier moi-même… C’est trop.`, { duree: 6000, cote: 'gauche' })
    }
  }

  function montrerEmail(e) {
    const res = resultats?.find((x) => x.e.id === e.id)
    p.bulle(
      'robot',
      h('span', {}, h('b', {}, `${e.id}. ${e.objet}`), h('br'), e.texte, res && h('span', { class: 'bulle-detail' }, `Pile choisie : ${NOMS[res.choix] || res.choix} · sûre à ${Math.round(res.confiance * 100)} %`)),
      { nom: e.de, duree: 9000 },
    )
  }

  async function envoyer() {
    const a = ed.analyser()
    if (!a.ok) {
      ed.allerLigne(a.ligne)
      return api.jsonCasse(a)
    }
    if (a.valeur.input !== '{{e-mail}}') return mecano.dire('Laissez "input": "{{e-mail}}" : c’est là que le programme glisse chaque e-mail.', { humeur: 'oups' })
    const question = (a.valeur.questions || []).find((q) => q.type === 'choice')
    if (!question) return mecano.dire('Il faut une question de type « choice » : c’est elle qui choisit le bac.', { humeur: 'oups' })

    bouton.disabled = true
    mecano.fermer()
    resultats = null
    dessinerBacs()
    M.compterEssai(7)
    try {
      // Une enveloppe part pour le premier e-mail ; les neuf autres suivent en même temps.
      const reponses = []
      await p.envoyer(async () => {
        const toutes = await Promise.all(EMAILS.map((e) => appel('jeu-7', '/v1/decisions', { ...a.valeur, input: texteEmail(e) }, { etiquette: `E-mail ${e.id}` }).then((r) => ({ e, r }))))
        reponses.push(...toutes)
        return toutes.find((x) => !x.r.ok)?.r || toutes[0].r
      }, { chemin: '/v1/decisions' })
      const rate = reponses.find((x) => !x.r.ok)
      etat.dernier = { r: rate?.r || reponses[0].r, texte: '' }
      p.afficherReponse((rate || reponses[0]).r, { ...a.valeur, input: texteEmail((rate || reponses[0]).e) }, '/v1/decisions')
      if (rate) return api.erreurApi(rate.r)
      resultats = reponses.map(({ e, r }) => {
        const rep = (r.reponse.answers || []).find((x) => x.name === question.name) || {}
        const probas = lireProbas(rep)
        return { e, choix: rep.choice ?? probas.sort((x, y) => y.p - x.p)[0]?.nom, confiance: rep.confidence ?? Math.max(0, ...probas.map((q) => q.p)), cout: r.cout }
      })
      p.robot.etat('repos')
      dessinerBacs()
      sons.machine()
      ranger('anime')
      await p.attendre(1400)
      ranger(true)
      p.bulle('robot', `10 appels · ${dollars(resultats.reduce((s, x) => s + x.cout, 0))}. Cliquez sur une lettre pour la lire.`, { duree: 6000 })
    } finally {
      bouton.disabled = false
    }
  }

  dessinerBacs()
  const surTaille = () => ranger(false)
  window.addEventListener('resize', surTaille)
  api.nettoyages.push(() => window.removeEventListener('resize', surTaille))
  p.bulle('vigneron', '60 e-mails par jour, et c’est moi qui trie tout…', { cote: 'gauche', duree: 6000 })
}

function lireProbas(rep) {
  const pr = rep?.probabilities
  if (!pr) return []
  if (Array.isArray(pr)) return pr.map((x, i) => ({ nom: x.value ?? x.label ?? x.choice ?? String(i), p: x.probability ?? x.p ?? 0 }))
  return Object.entries(pr).map(([nom, v]) => ({ nom, p: v }))
}
