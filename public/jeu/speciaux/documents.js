// Panne 10 · Les documents : remplir le dossier du modèle avec les bons passages (RAG),
// sans dépasser le poids en jetons. Le radar cherche par le sens (vecteurs).

import { h, vider, nombre } from '../../js/ui.js'
import { appel, texteDe } from '../../js/api.js'
import { DOCUMENTS_REGIE } from '../tournee.js'
import { sons } from '../sons.js'

export const MISE = {
  decor: 'regie',
  donneur: 'regisseuse',
  robot: { x: 470, y: 236, l: 112 },
  persos: [{ cle: 'locataire', id: 'client', x: 120, y: 186, l: 116 }],
  ongletRequete: 'Les documents',
}

const QUESTION = 'Combien coûte une place de parc intérieure, et si je perds ma clé, le changement de serrure est-il à ma charge ?'
const CONSIGNE = 'Tu es l’assistant de la Régie du Léman. Réponds uniquement à partir des extraits fournis, en deux phrases. Si la réponse n’y est pas, dis-le.'
const PASSAGES = DOCUMENTS_REGIE.flatMap((d) => d.sections.map(([section, texte]) => ({ doc: d.titre, section, texte, complet: `[${d.titre} · ${section}]\n${texte}` })))
const MAX = 600
const BONUS = 350

export async function monter(api) {
  const { p, mecano, etat, editeur } = api
  const choisis = new Set(JSON.parse(localStorage.getItem('labo:jeu:passages:10') || 'null') ?? PASSAGES.map((_, i) => i))
  let scores = null

  // --- La scène : le dossier qu'on donne au modèle, et sa jauge ---------------------------------
  const pile = h('div', { class: 'dossier-pile' })
  const jauge = h('div', { class: 'jauge-remplie' })
  const jaugeTexte = h('b', {})
  const dossier = p.placer(
    h(
      'div',
      { class: 'dossier' },
      h('p', { class: 'dossier-titre' }, '📁 Ce que l’IA va lire'),
      pile,
      h('div', { class: 'jauge' }, jauge, h('i', { class: 'jauge-marque bonus', style: { left: (BONUS / 1200) * 100 + '%' } }, '★ 350'), h('i', { class: 'jauge-marque max', style: { left: (MAX / 1200) * 100 + '%' } }, '600')),
      h('p', { class: 'dossier-poids' }, jaugeTexte, ' jetons environ'),
    ),
    { x: 640, y: 120, l: 290 },
  )
  p.calque.append(dossier)

  // --- La console : les passages, la consigne, la requête construite -------------------------------
  const consigne = h('textarea', { rows: 3, class: 'console-texte-libre' }, localStorage.getItem('labo:jeu:consigne:10') ?? CONSIGNE)
  consigne.addEventListener('input', () => {
    localStorage.setItem('labo:jeu:consigne:10', consigne.value)
    majRequete()
  })
  const liste = h('div', { class: 'passages-console' })
  const ed = editeur({ valeur: '', lignes: 10, lectureSeule: true })
  etat.requete = () => ed.lire()
  const boutonSens = h('button', { class: 'console-mini radar', onclick: chercherParLeSens }, '📡 Radar du sens')
  const bouton = h('button', { class: 'bouton-envoyer', onclick: envoyer }, h('span', {}, '✉'), 'Envoyer le dossier')
  p.corpsRequete.append(
    h('div', { class: 'console-ligne' }, h('h4', {}, `Les documents de la régie · ${PASSAGES.length} passages`), h('span', { class: 'espace' }), boutonSens, h('button', { class: 'console-mini', onclick: () => { choisis.clear(); majListe() } }, 'Tout retirer'), h('button', { class: 'console-mini', onclick: () => { PASSAGES.forEach((_, i) => choisis.add(i)); majListe() } }, 'Tout mettre')),
    h('p', { class: 'console-gris' }, 'Cliquez sur un passage pour le mettre dans le dossier, ou l’en retirer.'),
    liste,
    h('h4', {}, 'La consigne'),
    consigne,
    h('details', {}, h('summary', {}, 'La requête construite (lecture seule)'), ed.element),
    h('div', { class: 'console-ligne' }, bouton),
  )
  majListe()

  function corps() {
    const extraits = [...choisis].sort((a, b) => a - b).map((i) => PASSAGES[i].complet).join('\n\n')
    return {
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        { role: 'system', content: consigne.value },
        { role: 'user', content: (extraits ? `Extraits des documents de la régie :\n\n${extraits}\n\n` : '') + `Question : ${QUESTION}` },
      ],
    }
  }
  function majRequete() {
    const c = corps()
    ed.ecrire(JSON.stringify(c, null, 2))
    const estime = Math.round(JSON.stringify(c.input).length / 3.6)
    jaugeTexte.textContent = nombre(estime)
    jauge.style.width = Math.min(100, (estime / 1200) * 100) + '%'
    jauge.className = 'jauge-remplie ' + (estime < BONUS ? 'leger' : estime < MAX ? 'moyen' : 'lourd')
    vider(pile, [...choisis].sort((a, b) => a - b).slice(0, 12).map((i) => h('span', { class: 'feuille' }, PASSAGES[i].section)), choisis.size > 12 && h('span', { class: 'feuille' }, `+ ${choisis.size - 12}`), !choisis.size && h('span', { class: 'dossier-vide' }, 'Vide : l’IA n’a que sa mémoire.'))
  }
  function majListe() {
    localStorage.setItem('labo:jeu:passages:10', JSON.stringify([...choisis]))
    const ordre = PASSAGES.map((_, i) => i)
    if (scores) ordre.sort((a, b) => scores[b] - scores[a])
    const max = scores ? Math.max(...scores) : 1
    const min = scores ? Math.min(...scores) : 0
    vider(
      liste,
      ordre.map((i) => {
        const ps = PASSAGES[i]
        return h(
          'button',
          {
            class: 'passage-carte' + (choisis.has(i) ? ' choisi' : ''),
            onclick: () => {
              choisis.has(i) ? choisis.delete(i) : choisis.add(i)
              sons.clic()
              majListe()
            },
          },
          h('span', { class: 'passage-case' }, choisis.has(i) ? '✓' : '+'),
          h('span', { class: 'passage-corps' }, h('b', {}, `${ps.doc} · ${ps.section}`), h('span', {}, ps.texte)),
          scores && h('span', { class: 'passage-radar', title: `Proximité de sens : ${nombre(scores[i], 2)}` }, h('i', { style: { width: Math.max(6, ((scores[i] - min) / (max - min || 1)) * 100) + '%' } }), nombre(scores[i], 2)),
        )
      }),
    )
    majRequete()
  }

  let vecteurs = null
  async function chercherParLeSens() {
    boutonSens.disabled = true
    boutonSens.textContent = '📡 Recherche…'
    try {
      if (!vecteurs) {
        const r = await api.envoyerCorps({ model: 'text-embedding-3-small', input: PASSAGES.map((x) => x.complet) }, `Vecteurs des ${PASSAGES.length} passages`, { chemin: '/v1/embeddings', sansEssai: true })
        if (!r.ok) return api.erreurApi(r)
        vecteurs = r.reponse.data.sort((a, b) => a.index - b.index).map((d) => d.embedding)
      }
      const rq = await appel('jeu-10', '/v1/embeddings', { model: 'text-embedding-3-small', input: QUESTION }, { etiquette: 'Vecteur de la question' })
      if (!rq.ok) return api.erreurApi(rq)
      const q = rq.reponse.data[0].embedding
      scores = vecteurs.map((v) => cosinus(q, v))
      p.robot.etat('repos')
      majListe()
      p.bulle('robot', 'J’ai transformé chaque passage et la question en listes de nombres. Les plus proches sont en haut de la liste.', { duree: 7000 })
    } finally {
      boutonSens.disabled = false
      boutonSens.textContent = '📡 Radar du sens'
    }
  }

  async function envoyer() {
    bouton.disabled = true
    mecano.fermer()
    try {
      const c = corps()
      const r = await api.envoyerCorps(c)
      if (!r.ok) return api.erreurApi(r)
      const t = texteDe(r.reponse)
      const jetons = r.usage.entree
      p.bulle('robot', t.length > 260 ? t.slice(0, 260) + '…' : t)
      jaugeTexte.textContent = nombre(jetons) + ' (mesuré)'
      const prix = /\b150\b/.test(t)
      const serrure = /(à (votre|sa|ma|la) charge|à vos frais|vous (devez|devrez) (le )?payer|facturé au locataire|est payant|\b380\b)/i.test(t) && !/n.est pas à (votre|la) charge/i.test(t)
      await p.attendre(900)
      p.bulle('locataire', prix && serrure ? 'Merci, c’est clair !' : 'Euh… ce n’est pas ce que dit mon bail.', { duree: 5000 })
      api.conclure({
        criteres: [
          { texte: 'Le prix de la place est juste (150 CHF par mois)', ok: prix },
          { texte: 'La serrure : à la charge du locataire', ok: serrure },
          { texte: `Moins de 600 jetons envoyés (cette fois : ${nombre(jetons)})`, ok: jetons < MAX },
        ],
        bonus: jetons < BONUS,
      })
    } finally {
      bouton.disabled = false
    }
  }
  p.bulle('locataire', QUESTION, { duree: 0 })
}

function cosinus(a, b) {
  let s = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i++) {
    s += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return s / (Math.sqrt(na) * Math.sqrt(nb) || 1)
}
