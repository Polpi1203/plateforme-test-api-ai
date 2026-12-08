// Panne 9 · Vous êtes le programme : le modèle a demandé un outil,
// le joueur renvoie le résultat avec le bon call_id.

import { h, vider } from '../../js/ui.js'
import { appel, texteDe } from '../../js/api.js'
import { editeur } from '../editeur.js'
import * as M from '../moteur.js'

const OUTIL = {
  type: 'function',
  name: 'voir_agenda',
  description: 'Donne les créneaux libres de l’atelier pour un jour de la semaine.',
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
    { role: 'system', content: 'Tu es l’assistant du Garage des Alpes SA. Consulte toujours l’agenda avant de proposer un créneau.' },
    { role: 'user', content: 'Vous avez de la place jeudi pour changer mes pneus ?' },
  ],
  tools: [OUTIL],
}
const AGENDA = [
  ['lundi', '8h00, 14h00'],
  ['mardi', 'complet'],
  ['mercredi', '10h30'],
  ['jeudi', '8h00, 9h30, 15h00'],
  ['vendredi', '13h30'],
]

const CLE = 'labo:jeu:requete:9'

export async function monter(api) {
  const { niveau, gauche, mecano, etat } = api
  const etape1 = h('div', { class: 'carte colonne' })
  const etape2 = h('div', { class: 'carte colonne carte-editeur' })
  const ed = editeur({ valeur: localStorage.getItem(CLE) || '', lignes: 24, surChangement: (t) => localStorage.setItem(CLE, t) })
  etat.requete = () => ed.lire()
  const bouton = h('button', { class: 'btn rouge gros', onclick: envoyer }, 'Renvoyer au modèle')

  gauche.append(
    h(
      'div',
      { class: 'carte colonne' },
      h('h3', {}, 'L’agenda du garage'),
      h('p', { class: 'discret petit' }, 'C’est ce que le programme lit quand on appelle voir_agenda. Le modèle, lui, ne le voit pas.'),
      h('table', { class: 'tab' }, h('tbody', {}, AGENDA.map(([j, c]) => h('tr', {}, h('td', { class: 'mono' }, j), h('td', {}, c))))),
    ),
    etape1,
    etape2,
  )
  dessinerEtapes()

  function dessinerEtapes() {
    const pret = Boolean(ed.lire().trim())
    vider(
      etape1,
      h('p', { class: 'surtitre' }, 'Étape 1'),
      h('h3', {}, 'Le client écrit, le modèle demande l’outil'),
      h('p', { class: 'petit' }, '« Vous avez de la place jeudi pour changer mes pneus ? » est envoyé au modèle, avec la description de voir_agenda.'),
      h('div', { class: 'ligne' }, h('button', { class: 'btn ' + (pret ? 'clair' : 'rouge'), onclick: demarrer }, pret ? 'Recommencer l’étape 1' : 'Envoyer la question du client')),
    )
    vider(
      etape2,
      h('p', { class: 'surtitre' }, 'Étape 2 · à vous'),
      pret
        ? h('div', { class: 'colonne' }, h('p', { class: 'petit' }, 'Voici la suite de la conversation, prête à repartir. Complétez le dernier élément, puis renvoyez.'), h('div', { class: 'ligne' }, h('span', { class: 'mono petit' }, h('b', {}, 'POST'), ' https://api.openai.com/v1/responses'), h('span', { class: 'espace' }), h('button', { class: 'btn clair petit', onclick: () => ed.formater() }, 'Mettre en forme')), ed.element, h('div', { class: 'ligne' }, bouton))
        : h('p', { class: 'discret petit' }, 'D’abord l’étape 1.'),
    )
  }

  async function demarrer() {
    vider(etape1, h('p', {}, h('span', { class: 'chargement' }), ' Le modèle lit la question…'))
    const r = await appel('jeu-9', '/v1/responses', DEPART, { etiquette: 'Étape 1 · la question du client' })
    if (!r.ok) {
      dessinerEtapes()
      api.afficherReponse(r, DEPART)
      return mecano.dire('L’étape 1 n’est pas passée : ' + (r.reponse?.error?.message || r.statut), { humeur: 'oups' })
    }
    const demande = (r.reponse.output || []).find((x) => x.type === 'function_call')
    if (!demande) {
      dessinerEtapes()
      return mecano.dire('Tiens, le modèle a répondu sans demander l’agenda. Ça arrive ! Relancez l’étape 1.', { humeur: 'oups' })
    }
    const suite = {
      model: DEPART.model,
      reasoning: DEPART.reasoning,
      tools: DEPART.tools,
      input: [...DEPART.input, ...r.reponse.output, { type: 'function_call_output', call_id: 'À COMPLÉTER', output: 'À COMPLÉTER' }],
    }
    ed.ecrire(JSON.stringify(suite, null, 2))
    dessinerEtapes()
    api.afficherReponse(r, DEPART)
    mecano.dire(`Le modèle demande voir_agenda(${demande.arguments}). Il attend la réponse : c’est à vous de jouer le programme.`, { duree: 8000 })
    setTimeout(() => ed.allerLigne(ed.lire().split('\n').findIndex((l) => l.includes('À COMPLÉTER')) + 1), 50)
  }

  async function envoyer() {
    const a = ed.analyser()
    if (!a.ok) {
      ed.allerLigne(a.ligne)
      return mecano.dire(`Le JSON ne se lit pas, ligne ${a.ligne} : ${a.message}`, { humeur: 'oups' })
    }
    bouton.disabled = true
    try {
      const r = await api.envoyerCorps(a.valeur)
      api.afficherReponse(r, a.valeur)
      if (!r.ok) return api.erreurApi(r)
      const t = texteDe(r.reponse)
        .toLowerCase()
        .replace(/\s+/g, '')
        .replace(/(\d):(\d\d)/g, '$1h$2')
      const a8 = /(^|[^0-9])8h(00)?(?![0-9])/.test(t)
      const a9 = /9h30/.test(t)
      const a15 = /15h(00)?(?![0-9])/.test(t)
      api.conclure({
        criteres: [
          { texte: 'Le guichet accepte le résultat de l’outil (200)', ok: true },
          { texte: 'Le modèle propose un vrai créneau libre', ok: a8 || a9 || a15 },
        ],
        bonus: a8 && a9 && a15,
      })
    } finally {
      bouton.disabled = false
    }
  }
}
