// Panne 10 · Les documents : choisir les passages à envoyer (RAG),
// avec l'aide d'une recherche par le sens (vecteurs).

import { h, vider, nombre, dollars } from '../../js/ui.js'
import { appel, texteDe } from '../../js/api.js'
import { DOCUMENTS } from '/ateliers/6-documents.js'
import { editeur } from '../editeur.js'

const QUESTION = 'Combien coûte le stockage de mes pneus pour l’hiver, et le diagnostic est-il payant si je fais la réparation chez vous ?'
const CONSIGNE = 'Tu es l’assistant du Garage des Alpes SA. Réponds uniquement à partir des extraits fournis, en deux phrases. Si la réponse n’y est pas, dis-le.'

export async function monter(api) {
  const { gauche, mecano, etat } = api
  const passages = await chargerPassages()
  const choisis = new Set(JSON.parse(localStorage.getItem('labo:jeu:passages:10') || 'null') ?? passages.map((_, i) => i))
  let scores = null

  const consigne = h('textarea', { rows: 3 }, localStorage.getItem('labo:jeu:consigne:10') ?? CONSIGNE)
  consigne.addEventListener('input', () => {
    localStorage.setItem('labo:jeu:consigne:10', consigne.value)
    majRequete()
  })
  const liste = h('div', { class: 'passages-jeu' })
  const compteur = h('span', { class: 'discret petit' })
  const ed = editeur({ valeur: '', lignes: 14, lectureSeule: true })
  etat.requete = () => ed.lire()
  const boutonSens = h('button', { class: 'btn clair petit', onclick: chercherParLeSens }, 'Chercher par le sens')
  const bouton = h('button', { class: 'btn rouge gros', onclick: envoyer }, 'Envoyer')

  gauche.append(
    h('div', { class: 'carte colonne' }, h('p', { class: 'surtitre' }, 'La question de la cliente'), h('p', { style: { fontSize: '1.05rem', fontWeight: 600 } }, QUESTION)),
    h(
      'div',
      { class: 'carte colonne' },
      h('div', { class: 'ligne' }, h('h3', {}, `Les documents du garage · ${passages.length} passages`), h('span', { class: 'espace' }), compteur),
      h(
        'div',
        { class: 'ligne' },
        boutonSens,
        h('button', { class: 'btn clair petit', onclick: () => { passages.forEach((_, i) => choisis.add(i)); majListe() } }, 'Tout cocher'),
        h('button', { class: 'btn clair petit', onclick: () => { choisis.clear(); majListe() } }, 'Tout décocher'),
      ),
      liste,
    ),
    h('div', { class: 'carte colonne' }, h('h3', {}, 'La consigne'), consigne),
    h(
      'div',
      { class: 'carte colonne carte-editeur' },
      h('div', { class: 'ligne' }, h('span', { class: 'mono petit' }, h('b', {}, 'POST'), ' https://api.openai.com/v1/responses'), h('span', { class: 'espace' }), h('span', { class: 'discret petit' }, 'construite à partir des passages cochés')),
      ed.element,
      h('div', { class: 'ligne' }, bouton),
    ),
  )
  majListe()

  function corps() {
    const extraits = [...choisis].sort((a, b) => a - b).map((i) => passages[i].complet).join('\n\n')
    return {
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        { role: 'system', content: consigne.value },
        { role: 'user', content: (extraits ? `Extraits des documents du garage :\n\n${extraits}\n\n` : '') + `Question : ${QUESTION}` },
      ],
    }
  }
  function majRequete() {
    ed.ecrire(JSON.stringify(corps(), null, 2))
    const car = JSON.stringify(corps().input).length
    compteur.textContent = `${choisis.size} coché(s) · environ ${nombre(Math.round(car / 3.6))} jetons`
  }
  function majListe() {
    localStorage.setItem('labo:jeu:passages:10', JSON.stringify([...choisis]))
    const ordre = passages.map((p, i) => i)
    if (scores) ordre.sort((a, b) => scores[b] - scores[a])
    vider(
      liste,
      ordre.map((i) => {
        const p = passages[i]
        const caseACocher = h('input', { type: 'checkbox', checked: choisis.has(i), onchange: () => { caseACocher.checked ? choisis.add(i) : choisis.delete(i); majListe() } })
        return h(
          'label',
          { class: 'passage-jeu' + (choisis.has(i) ? ' choisi' : '') },
          caseACocher,
          h('div', {}, h('div', { class: 'ligne' }, h('span', { class: 'mono petit' }, `${p.doc} · ${p.section}`), h('span', { class: 'espace' }), scores && h('span', { class: 'score-sens' }, nombre(scores[i], 2))), h('p', { class: 'petit' }, p.texte)),
        )
      }),
    )
    majRequete()
  }

  let vecteurs = null
  async function chercherParLeSens() {
    boutonSens.disabled = true
    boutonSens.textContent = 'Recherche…'
    try {
      if (!vecteurs) {
        const r = await appel('jeu-10', '/v1/embeddings', { model: 'text-embedding-3-small', input: passages.map((p) => p.complet) }, { etiquette: `Vecteurs des ${passages.length} passages` })
        if (!r.ok) return api.erreurApi(r)
        vecteurs = r.reponse.data.sort((a, b) => a.index - b.index).map((d) => d.embedding)
      }
      const rq = await appel('jeu-10', '/v1/embeddings', { model: 'text-embedding-3-small', input: QUESTION }, { etiquette: 'Vecteur de la question' })
      if (!rq.ok) return api.erreurApi(rq)
      const q = rq.reponse.data[0].embedding
      scores = vecteurs.map((v) => cosinus(q, v))
      majListe()
      mecano.dire('Les passages sont maintenant classés du plus proche au plus lointain de la question. Le chiffre, c’est la proximité de sens (1 = identique). À vous de choisir lesquels envoyer.', { duree: 9000 })
    } finally {
      boutonSens.disabled = false
      boutonSens.textContent = 'Chercher par le sens'
    }
  }

  async function envoyer() {
    bouton.disabled = true
    try {
      const c = corps()
      const r = await api.envoyerCorps(c)
      api.afficherReponse(r, c)
      if (!r.ok) return api.erreurApi(r)
      const t = texteDe(r.reponse)
      const jetons = r.usage.entree
      api.conclure({
        criteres: [
          { texte: 'Le prix du stockage est juste (40 CHF)', ok: /\b40\b/.test(t) },
          { texte: 'Le diagnostic : offert si la réparation est faite chez nous', ok: /offert|gratuit|déduit|rembours|pas payant|n’est pas factur|n'est pas factur/i.test(t) },
          { texte: `Moins de 600 jetons envoyés (cette fois : ${nombre(jetons)})`, ok: jetons < 600 },
        ],
        bonus: jetons < 350,
      })
    } finally {
      bouton.disabled = false
    }
  }
}

async function chargerPassages() {
  const textes = await Promise.all(DOCUMENTS.map(async (f) => ({ fichier: f, texte: await (await fetch('/' + f)).text() })))
  const passages = []
  for (const { fichier, texte } of textes) {
    const doc = (texte.match(/^#\s+(.+)$/m)?.[1] ?? fichier).split('·')[0].trim()
    for (const s of texte.split(/\n(?=##\s)/)) {
      const section = s.match(/^##\s+(.+)$/m)?.[1]
      const corps = s.replace(/^#{1,2}\s+.+$/gm, '').trim()
      if (!section || !corps) continue
      passages.push({ doc, section, texte: corps, complet: `[${doc} · ${section}]\n${corps}` })
    }
  }
  return passages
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
