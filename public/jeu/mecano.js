// Marcel, le dépanneur de l'agence : le petit bonhomme qui surgit quand ça bloque.
// Il explique les erreurs en mots simples, donne les indices,
// et peut appeler une IA qui lit votre requête pour vous mettre sur la piste.

import { h, vider } from '../js/ui.js'
import { appel, texteDe } from '../js/api.js'

const SVG = `
<svg viewBox="0 0 120 150" class="marcel-svg" aria-hidden="true">
  <ellipse cx="60" cy="144" rx="30" ry="5" fill="rgba(0,0,0,.18)"/>
  <g class="marcel-corps">
    <rect x="38" y="112" width="13" height="28" rx="5" fill="#23456e"/>
    <rect x="69" y="112" width="13" height="28" rx="5" fill="#23456e"/>
    <rect x="34" y="134" width="20" height="9" rx="4" fill="#1b1b1b"/>
    <rect x="66" y="134" width="20" height="9" rx="4" fill="#1b1b1b"/>
    <rect x="32" y="70" width="56" height="50" rx="14" fill="#2f5d94"/>
    <rect x="44" y="80" width="32" height="20" rx="4" fill="#3b6fae"/>
    <rect x="40" y="66" width="7" height="22" rx="3" fill="#2f5d94"/>
    <rect x="73" y="66" width="7" height="22" rx="3" fill="#2f5d94"/>
    <circle cx="44" cy="86" r="2.5" fill="#f1c40f"/>
    <circle cx="76" cy="86" r="2.5" fill="#f1c40f"/>
    <g class="marcel-bras-g"><rect x="18" y="74" width="16" height="36" rx="8" fill="#2f5d94"/><circle cx="26" cy="112" r="7" fill="#f2c4a0"/></g>
    <g class="marcel-bras-d">
      <rect x="86" y="74" width="16" height="36" rx="8" fill="#2f5d94"/><circle cx="94" cy="112" r="7" fill="#f2c4a0"/>
      <g transform="translate(94 112) rotate(-35)"><rect x="-3" y="-30" width="6" height="28" rx="2" fill="#9aa3ad"/><path d="M-9 -38 h18 v10 h-5 v-5 h-8 v5 h-5z" fill="#9aa3ad"/></g>
    </g>
    <g class="marcel-tete">
      <circle cx="60" cy="44" r="25" fill="#f2c4a0"/>
      <circle cx="35" cy="46" r="5" fill="#e8b48e"/><circle cx="85" cy="46" r="5" fill="#e8b48e"/>
      <path d="M33 36 Q60 4 87 36 Z" fill="#e51f48"/>
      <rect x="31" y="32" width="58" height="8" rx="4" fill="#b31434"/>
      <rect x="62" y="34" width="34" height="6" rx="3" fill="#b31434"/>
      <g class="marcel-yeux"><ellipse cx="51" cy="47" rx="3.2" ry="4" fill="#1b1b1b"/><ellipse cx="69" cy="47" rx="3.2" ry="4" fill="#1b1b1b"/></g>
      <path class="marcel-bouche" d="M50 58 Q60 66 70 58" stroke="#7a3b2e" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M47 55 q-6 4 -2 8" stroke="#5b3a29" stroke-width="0" fill="none"/>
      <path d="M45 53 q15 6 30 0" stroke="#6b4a33" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85"/>
    </g>
  </g>
</svg>`

export function creerMecano({ id, contexte, surAide }) {
  const bulle = h('div', { class: 'marcel-bulle' })
  const personnage = h('button', { class: 'marcel-perso', title: 'Demander à Marcel', html: SVG, onclick: () => proposerAide() })
  const element = h('div', { class: 'marcel repos' }, bulle, personnage)
  let minuterie

  function dire(contenu, { humeur = 'parle', actions = [], duree = 0 } = {}) {
    clearTimeout(minuterie)
    element.className = `marcel ${humeur} ouvert`
    vider(
      bulle,
      h('button', { class: 'marcel-fermer', title: 'Fermer', onclick: fermer }, '×'),
      h('p', { class: 'marcel-nom' }, 'Marcel, le dépanneur'),
      typeof contenu === 'string' ? h('p', {}, contenu) : contenu,
      actions.length > 0 && h('div', { class: 'marcel-actions' }, actions.map((a) => h('button', { class: 'btn petit ' + (a.classe || 'clair'), onclick: a.fn }, a.texte))),
    )
    if (duree) minuterie = setTimeout(fermer, duree)
  }
  function fermer() {
    element.className = 'marcel repos'
  }

  // Ce qu'il propose quand on clique sur lui.
  function proposerAide() {
    dire('Besoin d’un coup de main ? Je peux vous donner un indice, ou demander à l’IA de lire votre requête. Ça vous coûte l’étoile « sans aide ».', {
      actions: [
        { texte: 'Un indice', fn: () => donnerIndice() },
        { texte: 'L’IA lit ma requête', classe: 'rouge', fn: () => demanderIA() },
        { texte: 'Copier pour ChatGPT / Claude', fn: () => copierPourAssistant() },
      ],
    })
  }

  let prochainIndice = 0
  function donnerIndice() {
    const { niveau } = contexte()
    surAide()
    const i = Math.min(prochainIndice, niveau.indices.length - 1)
    prochainIndice = i + 1
    dire(h('div', {}, h('p', { class: 'marcel-petit' }, `Indice ${i + 1} sur ${niveau.indices.length}`), h('p', {}, niveau.indices[i])), {
      actions: prochainIndice < niveau.indices.length ? [{ texte: 'Indice suivant', fn: () => donnerIndice() }] : [],
    })
  }

  async function demanderIA() {
    surAide()
    dire(h('p', {}, h('span', { class: 'chargement' }), ' Je lis votre requête…'), { humeur: 'reflechit' })
    const r = await appel(
      `jeu-${id}`,
      '/v1/responses',
      {
        model: 'gpt-6-luna',
        reasoning: { effort: 'low' },
        input: [
          {
            role: 'system',
            content:
              'Tu es Marcel, le dépanneur d’une agence qui installe de l’IA chez des PME romandes, dans un jeu qui apprend l’API d’OpenAI (Responses API) à des adultes en formation, qui ne sont pas informaticiens. ' +
              'On te montre la mission, la requête du joueur et ce que l’API a répondu. Donne UN seul indice, en trois phrases au plus, en vouvoyant, en français simple. ' +
              'Montre l’endroit précis (le champ, la ligne) et pourquoi. Ne réécris JAMAIS la requête complète, ne donne pas la solution toute faite.',
          },
          { role: 'user', content: resumeSituation() },
        ],
      },
      { etiquette: 'Marcel lit votre requête' },
    )
    if (!r.ok) return dire('Je n’arrive pas à joindre l’IA (vérifiez la clé). Prenez plutôt un indice.', { humeur: 'oups', actions: [{ texte: 'Un indice', fn: () => donnerIndice() }] })
    dire(texteDe(r.reponse) || '…', { actions: [{ texte: 'Un autre avis', fn: () => demanderIA() }] })
  }

  async function copierPourAssistant() {
    surAide()
    const texte =
      'Je joue à un jeu pour apprendre l’API d’OpenAI (Responses API, 2026). Aide-moi avec un indice, sans me donner la solution complète.\n\n' + resumeSituation()
    try {
      await navigator.clipboard.writeText(texte)
      dire('C’est copié ! Collez-le dans ChatGPT, Claude ou Copilot. Ils sont bons pour ça… mais vérifiez ce qu’ils disent : ce sont des modèles, eux aussi.', { duree: 9000 })
    } catch {
      dire(h('div', {}, h('p', {}, 'Votre navigateur refuse la copie. Sélectionnez ce texte et copiez-le :'), h('textarea', { rows: 8, readonly: true, style: { width: '100%', fontSize: '12px' } }, texte)))
    }
  }

  function resumeSituation() {
    const { niveau, requete, dernier } = contexte()
    const parties = [
      `MISSION : ${niveau.ticket}`,
      `OBJECTIFS : ${niveau.objectifs.join(' ; ')}`,
      `MA REQUÊTE (POST https://api.openai.com${niveau.chemin}) :\n${String(requete || '').slice(0, 5000)}`,
    ]
    if (dernier?.erreurJson) parties.push(`ERREUR : mon JSON ne se lit pas (${dernier.erreurJson}).`)
    else if (dernier?.r) {
      const r = dernier.r
      if (!r.ok) parties.push(`L’API A RÉPONDU ${r.statut} : ${r.reponse?.error?.message || r.reponse?.erreur || ''}`)
      else parties.push(`L’API A RÉPONDU 200. Texte du modèle : ${String(dernier.texte || '(aucun texte : il a demandé un outil)').slice(0, 1200)}`)
      if (dernier.criteres) parties.push('LE JUGE : ' + dernier.criteres.map((c) => `${c.ok ? 'OK' : 'RATÉ'} ${c.texte}`).join(' ; '))
    } else parties.push('Je n’ai encore rien envoyé.')
    return parties.join('\n\n')
  }

  return { element, dire, fermer, proposerAide, donnerIndice }
}

// Les erreurs de l'API, en mots simples.
export function expliquerErreur(r) {
  const msg = r?.reponse?.error?.message || r?.reponse?.erreur || ''
  const param = r?.reponse?.error?.param
  const ou = param ? ` Le champ en cause : « ${param} ».` : ''
  switch (r?.statut) {
    case 0:
      return 'Le serveur du labo ne répond pas. Regardez le terminal : est-il toujours lancé ? (npm start)'
    case 400:
      if (/Unknown parameter/i.test(msg)) return `Erreur 400 : l’API ne connaît pas un des champs envoyés. Vérifiez l’orthographe du nom.${ou}`
      if (/Missing required/i.test(msg)) return `Erreur 400 : il manque un champ obligatoire.${ou}`
      if (/call_id|tool output|function call/i.test(msg)) return 'Erreur 400 : la réponse de l’outil ne correspond à aucune demande du modèle. Le call_id doit être recopié exactement.'
      if (/additionalProperties|required/i.test(msg)) return `Erreur 400 : en mode strict, un schéma doit lister tous ses champs dans « required » et dire "additionalProperties": false.${ou}`
      return `Erreur 400 : la requête est mal écrite. Lisez le message de l’API, il dit souvent quel champ pose problème.${ou}`
    case 401:
      return 'Erreur 401 : la clé est absente ou fausse. Cliquez sur « Clé API » en haut à droite.'
    case 403:
      return 'Erreur 403 : la clé n’a pas le droit d’utiliser ce modèle ou cette fonction.'
    case 404:
      return `Erreur 404 : introuvable. Le plus souvent, un nom de modèle mal écrit.${ou}`
    case 429:
      return 'Erreur 429 : trop d’appels d’un coup, ou plus de crédit. Attendez quelques secondes et réessayez.'
    default:
      return `Erreur ${r?.statut} : ${msg}`
  }
}
