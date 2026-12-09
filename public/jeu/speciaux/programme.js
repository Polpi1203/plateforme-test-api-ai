// Panne 9 · Vous êtes le programme : le modèle a demandé un outil,
// le joueur lit l'agenda et renvoie le résultat avec le bon call_id.

import { h, vider } from '../../js/ui.js'
import { appel, texteDe } from '../../js/api.js'
import { AGENDA_SALON as AGENDA } from '../tournee.js'
import * as M from '../moteur.js'
import { sons } from '../sons.js'

export const MISE = {
  decor: 'salon',
  donneur: 'coiffeuse',
  robot: { x: 400, y: 236, l: 115 },
  persos: [{ cle: 'cliente', id: 'cliente', x: 110, y: 186, l: 116, telephone: true }],
  ongletRequete: 'Votre réponse au modèle',
}

const OUTIL = {
  type: 'function',
  name: 'voir_agenda',
  description: 'Donne les créneaux libres du salon pour un jour de la semaine.',
  parameters: {
    type: 'object',
    properties: { jour: { type: 'string', enum: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'] } },
    required: ['jour'],
    additionalProperties: false,
  },
  strict: true,
}
const DEPART = {
  model: 'gpt-6-luna',
  reasoning: { effort: 'none' },
  input: [
    { role: 'system', content: 'Tu es l’assistant du Salon Caroline, à Yverdon. Consulte toujours l’agenda avant de proposer un créneau.' },
    { role: 'user', content: 'Vous avez de la place jeudi pour une coupe ?' },
  ],
  tools: [OUTIL],
}
const CLE = 'labo:jeu:requete:9'

export async function monter(api) {
  const { p, mecano, etat, editeur } = api

  // L'agenda est lisible : c'est vous, le programme, qui le lisez.
  const agenda = p.placer(
    h('div', { class: 'agenda-mur' }, h('p', {}, '📅 AGENDA DU SALON · vous seul le voyez'), AGENDA.map(([j, c]) => h('div', { class: 'agenda-jour', 'data-jour': j }, h('b', {}, j), h('span', {}, c)))),
    { x: 590, y: 30, l: 320 },
  )
  const note = h('div', { class: 'note-outil epinglee' })
  note.hidden = true
  const boutonEtape1 = h('button', { class: 'bouton-scene', onclick: demarrer }, '▶ La cliente écrit au salon')
  p.calque.append(agenda, p.placer(note, { x: 590, y: 300, l: 330 }), p.placer(boutonEtape1, { x: 120, y: 440 }))

  const ed = editeur({ valeur: localStorage.getItem(CLE) || '', lignes: 18, surChangement: (t) => localStorage.setItem(CLE, t) })
  etat.requete = () => ed.lire()
  const bouton = h('button', { class: 'bouton-envoyer', onclick: envoyer }, h('span', {}, '↩'), 'Renvoyer au modèle')
  const zone = h('div', { class: 'console-corps-interne' })
  p.corpsRequete.append(zone)
  dessiner()

  function dessiner() {
    const pret = Boolean(ed.lire().trim())
    vider(
      zone,
      pret
        ? h(
            'div',
            { class: 'colonne', style: { gap: '10px' } },
            h('p', { class: 'console-gris' }, 'Voici toute la conversation, prête à repartir : la question, la demande du modèle, et une dernière case pour VOTRE réponse. Complétez les « À COMPLÉTER », puis renvoyez.'),
            h('div', { class: 'console-ligne' }, h('span', { class: 'console-adresse' }, h('b', {}, 'POST'), ' https://api.openai.com/v1/responses'), h('span', { class: 'espace' }), h('button', { class: 'console-mini', onclick: () => ed.formater() }, 'Mettre en forme')),
            ed.element,
            h('div', { class: 'console-ligne' }, bouton),
          )
        : h('p', { class: 'console-vide' }, 'D’abord, dans la scène : « La cliente écrit au salon ».'),
    )
  }

  async function demarrer() {
    boutonEtape1.disabled = true
    p.bulle('cliente', 'Vous avez de la place jeudi pour une coupe ?')
    try {
      const r = await api.envoyerCorps(DEPART, 'Étape 1 · la question de la cliente', { sansEssai: true })
      if (!r.ok) {
        api.erreurApi(r)
        return
      }
      const demande = (r.reponse.output || []).find((x) => x.type === 'function_call')
      if (!demande) {
        p.bulle('robot', texteDe(r.reponse) || '…')
        return mecano.dire('Tiens, le modèle a répondu sans demander l’agenda. Ça arrive ! Relancez.', { humeur: 'oups' })
      }
      p.robot.etat('repos')
      vider(note, h('i', {}, 'Le modèle demande au programme :'), h('b', {}, `${demande.name}(${demande.arguments})`), h('span', { class: 'note-id' }, `call_id : ${demande.call_id}`))
      note.hidden = false
      sons.machine()
      agenda.querySelector('[data-jour="jeudi"]')?.classList.add('vise')
      const suite = {
        model: DEPART.model,
        reasoning: DEPART.reasoning,
        tools: DEPART.tools,
        input: [...DEPART.input, ...r.reponse.output, { type: 'function_call_output', call_id: 'À COMPLÉTER', output: 'À COMPLÉTER' }],
      }
      ed.ecrire(JSON.stringify(suite, null, 2))
      dessiner()
      p.montrer('requete')
      p.bulle('robot', 'Je ne vois pas l’agenda. Programme, tu peux me le lire ?', { duree: 6000 })
      mecano.dire('Le modèle attend le résultat de voir_agenda. Le programme, c’est vous : lisez l’agenda dans la scène et répondez-lui dans la console.', { duree: 9000 })
      setTimeout(() => ed.allerLigne(ed.lire().split('\n').findIndex((l) => l.includes('À COMPLÉTER')) + 1), 50)
    } finally {
      boutonEtape1.disabled = false
      boutonEtape1.textContent = '↺ Recommencer : la cliente réécrit'
    }
  }

  async function envoyer() {
    const a = ed.analyser()
    if (!a.ok) {
      ed.allerLigne(a.ligne)
      return api.jsonCasse(a)
    }
    bouton.disabled = true
    mecano.fermer()
    try {
      const r = await api.envoyerCorps(a.valeur)
      if (!r.ok) return api.erreurApi(r)
      const texte = texteDe(r.reponse)
      const t = texte.toLowerCase().replace(/\s+/g, '').replace(/(\d):(\d\d)/g, '$1h$2')
      const a8 = /8h30/.test(t)
      const a11 = /11h(00)?(?![0-9])/.test(t)
      const a17 = /17h15/.test(t)
      p.bulle('robot', texte.length > 240 ? texte.slice(0, 240) + '…' : texte)
      await p.attendre(900)
      if (a8 || a11 || a17) p.bulle('cliente', 'Parfait, je prends ça !', { duree: 5000 })
      api.conclure({
        criteres: [
          { texte: 'Le guichet accepte le résultat de l’outil (200)', ok: true },
          { texte: 'Le modèle propose un vrai créneau libre', ok: a8 || a11 || a17 },
        ],
        bonus: a8 && a11 && a17,
      })
    } finally {
      bouton.disabled = false
    }
  }
  if (M.fiche(9).essais === 0) p.bulle('cliente', 'Vous avez de la place jeudi pour une coupe ?', { duree: 6000 })
}
