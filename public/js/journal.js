// Le panneau de droite : « Ce qui part vraiment ».
// Pour chaque appel : le verbe, l'adresse, le code de réponse, les jetons, le coût, le temps,
// et, en cliquant, la requête et la réponse complètes, telles qu'elles voyagent.

import { h, vider, jsonEnCouleur, nombre, dollars, secondes } from './ui.js'
import { journal, surNouvelAppel } from './api.js'
import { TAUX_USD_CHF } from '/ateliers/config.js'

export function panneauJournal(atelier) {
  const corps = h('div', { class: 'journal-corps' })
  const total = h('span', { class: 'petit', style: { color: '#b8afa5' } })
  const racine = h(
    'aside',
    { class: 'journal' },
    h(
      'div',
      { class: 'journal-tete' },
      h('h2', {}, 'Ce qui part vraiment'),
      h('p', {}, 'Chaque appel à l’API, tel qu’il voyage : cliquez sur un appel pour voir la requête envoyée et la réponse reçue.'),
    ),
    corps,
    h(
      'div',
      { class: 'journal-pied' },
      total,
      h('span', { class: 'espace' }),
      h('button', { onclick: () => corps.querySelectorAll('.appel').forEach((a) => a.classList.remove('ouvert')) }, 'Tout replier'),
    ),
  )

  const cartes = new Map()
  function dessiner() {
    const miens = journal.filter((e) => e.atelier === atelier)
    if (!miens.length) {
      vider(corps, h('p', { class: 'journal-vide' }, 'Aucun appel pour l’instant. Lancez quelque chose à gauche : il apparaîtra ici.'))
      cartes.clear()
    } else {
      corps.querySelector('.journal-vide')?.remove()
      for (const e of miens) {
        const existante = cartes.get(e.id)
        const nouvelle = carteAppel(e, existante?.classList.contains('ouvert') ?? e === miens[0])
        if (existante) existante.replaceWith(nouvelle)
        cartes.set(e.id, nouvelle)
      }
      vider(corps, miens.map((e) => cartes.get(e.id)))
    }
    const reussis = miens.filter((e) => e.resultat?.ok)
    const cout = reussis.reduce((s, e) => s + e.resultat.cout, 0)
    const jetons = reussis.reduce((s, e) => s + e.resultat.usage.total, 0)
    total.textContent = miens.length ? `${miens.length} appel(s) · ${nombre(jetons)} jetons · ${dollars(cout)}` : ''
  }
  surNouvelAppel((e) => e.atelier === atelier && dessiner())
  dessiner()
  return racine
}

function carteAppel(e, ouvert) {
  const r = e.resultat
  const statut = e.enCours ? h('span', { class: 'chargement' }) : h('span', { class: `statut s${String(r.statut)[0]}` }, r.statut || 'échec')
  const carte = h(
    'div',
    { class: 'appel' + (ouvert ? ' ouvert' : '') },
    h(
      'div',
      { class: 'appel-tete', onclick: () => carte.classList.toggle('ouvert') },
      h('span', { class: 'verbe' }, e.methode),
      h('span', { class: 'chemin' }, 'api.openai.com' + e.chemin),
      h('span', { class: 'espace' }),
      statut,
    ),
    e.etiquette && h('div', { class: 'appel-chiffres' }, h('span', {}, e.etiquette)),
    r?.ok &&
      h(
        'div',
        { class: 'appel-chiffres' },
        h('span', {}, 'entrée ', h('b', {}, nombre(r.usage.entree))),
        r.usage.cache ? h('span', {}, 'dont en cache ', h('b', {}, nombre(r.usage.cache))) : null,
        h('span', {}, 'sortie ', h('b', {}, nombre(r.usage.sortie))),
        r.usage.reflexion ? h('span', {}, 'dont réflexion ', h('b', {}, nombre(r.usage.reflexion))) : null,
        h('span', {}, h('b', {}, dollars(r.cout)), ` (≈ ${nombre(r.cout * TAUX_USD_CHF * 100, 3)} ct CHF)`),
        h('span', {}, h('b', {}, secondes(r.duree_ms))),
      ),
    h(
      'div',
      { class: 'appel-detail' },
      h('h4', {}, 'Requête envoyée'),
      h(
        'pre',
        { class: 'json', html: `<span class="b">${e.methode}</span> https://api.openai.com${e.chemin}\nAuthorization: Bearer sk-••••••••\nContent-Type: application/json\n\n` + jsonEnCouleur(e.corps) },
      ),
      r && h('h4', {}, `Réponse reçue · ${r.statut}`),
      r && h('pre', { class: 'json', html: jsonEnCouleur(r.reponse) }),
    ),
  )
  return carte
}
