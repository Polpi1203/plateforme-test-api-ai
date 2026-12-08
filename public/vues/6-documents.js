import { h, vider, guide, enTete, erreurApi, nombre, dollars, secondes } from '../js/ui.js'
import { appel, texteDe } from '../js/api.js'
import { panneauJournal } from '../js/journal.js'
import { choixModele } from '../js/reglages.js'
import { MODELE_VECTEURS } from '/ateliers/config.js'
import { DOCUMENTS, NOMBRE_DE_PASSAGES, TAILLE_PASSAGE, CONSIGNE, QUESTIONS } from '/ateliers/6-documents.js'

const ID = 'atelier-6'

export async function rendre(racine) {
  const reglages = choixModele(ID)
  const textes = await Promise.all(DOCUMENTS.map(async (f) => ({ fichier: f, texte: await (await fetch('/' + f)).text() })))
  const passages = decouper(textes)
  let vecteurs = null // un vecteur par passage, une fois indexé
  let scores = null

  const grille = h('div', { class: 'passages' })
  const etatIndex = h('div')
  const question = h('input', { type: 'text', value: QUESTIONS[0] })
  const zoneRecherche = h('div', { class: 'colonne' })
  const zoneReponses = h('div', { class: 'colonne' })

  function dessinerPassages() {
    const choisis = new Set(scores ? scores.slice(0, NOMBRE_DE_PASSAGES).map((s) => s.i) : [])
    const ordre = scores ? scores.map((s) => s.i) : passages.map((_, i) => i)
    vider(
      grille,
      ordre.map((i) => {
        const p = passages[i]
        const s = scores?.find((x) => x.i === i)
        return h('div', { class: 'passage' + (choisis.has(i) ? ' choisi' : '') }, s && h('span', { class: 'score' }, nombre(s.score, 2)), h('span', { class: 'src' }, `${p.doc} · ${p.section}`), p.texte.slice(0, 170) + (p.texte.length > 170 ? '…' : ''))
      }),
    )
  }

  async function indexer() {
    vider(etatIndex, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ` Transformation de ${passages.length} passages en vecteurs…`))
    const r = await appel(ID, '/v1/embeddings', { model: MODELE_VECTEURS.id, input: passages.map((p) => p.complet) }, { etiquette: `Indexer ${passages.length} passages` })
    if (!r.ok) return vider(etatIndex, erreurApi(r))
    vecteurs = r.reponse.data.sort((a, b) => a.index - b.index).map((d) => d.embedding)
    vider(
      etatIndex,
      h(
        'p',
        { class: 'succes' },
        `${passages.length} passages indexés : chacun est devenu une liste de ${nombre(vecteurs[0].length)} nombres. Coût : ${dollars(r.cout)} pour ${nombre(r.usage.entree)} jetons. On ne le fait qu’une fois (et à chaque changement de document).`,
      ),
    )
  }

  async function chercher() {
    if (!vecteurs) await indexer()
    if (!vecteurs) return
    vider(zoneRecherche, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ' Recherche…'))
    const r = await appel(ID, '/v1/embeddings', { model: MODELE_VECTEURS.id, input: question.value }, { etiquette: 'Vecteur de la question' })
    if (!r.ok) return vider(zoneRecherche, erreurApi(r))
    const q = r.reponse.data[0].embedding
    scores = vecteurs.map((v, i) => ({ i, score: cosinus(q, v) })).sort((a, b) => b.score - a.score)
    dessinerPassages()
    vider(
      zoneRecherche,
      h('p', { class: 'petit' }, `Les ${NOMBRE_DE_PASSAGES} passages les plus proches de la question (encadrés en rouge, triés par score de proximité, de 0 à 1) :`),
      scores.slice(0, NOMBRE_DE_PASSAGES).map((s) => h('div', { class: 'boite' }, h('div', { class: 'ligne' }, h('span', { class: 'etiquette rouge' }, nombre(s.score, 2)), h('span', { class: 'mono petit' }, `${passages[s.i].doc} · ${passages[s.i].section}`)), h('p', { class: 'petit', style: { marginTop: '4px' } }, passages[s.i].texte))),
      h('button', { class: 'btn rouge', onclick: repondre }, 'Répondre de trois façons'),
    )
  }

  async function repondre() {
    const top = scores.slice(0, NOMBRE_DE_PASSAGES).map((s) => passages[s.i].complet).join('\n\n---\n\n')
    const tout = textes.map((t) => t.texte).join('\n\n=====\n\n')
    const facons = [
      { titre: 'A · Sans documents', contexte: null },
      { titre: 'B · Avec tous les documents', contexte: tout },
      { titre: `C · Avec les ${NOMBRE_DE_PASSAGES} bons passages`, contexte: top },
    ]
    vider(zoneReponses, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ' Trois appels en parallèle…'))
    const res = await Promise.all(
      facons.map((f) =>
        appel(
          ID,
          '/v1/responses',
          {
            ...reglages.corps(),
            input: [
              { role: 'system', content: CONSIGNE },
              { role: 'user', content: f.contexte ? `Extraits des documents du garage :\n\n${f.contexte}\n\nQuestion : ${question.value}` : question.value },
            ],
          },
          { etiquette: f.titre },
        ),
      ),
    )
    const rate = res.find((r) => !r.ok)
    if (rate) return vider(zoneReponses, erreurApi(rate))
    vider(
      zoneReponses,
      h(
        'div',
        { class: 'grille3' },
        res.map((r, i) =>
          h(
            'div',
            { class: 'boite', style: { marginTop: 0 } },
            h('p', { class: 'surtitre' }, facons[i].titre),
            h('p', { style: { whiteSpace: 'pre-wrap', margin: '8px 0' } }, texteDe(r.reponse)),
            h('p', { class: 'mono petit discret' }, `${nombre(r.usage.entree)} jetons envoyés`),
            h('p', { class: 'mono petit discret' }, `${dollars(r.cout)} · ${secondes(r.duree_ms)}`),
            h('p', { class: 'mono petit discret' }, `× 10 000 questions : ${dollars(r.cout * 10000)}`),
          ),
        ),
      ),
      h('p', { class: 'info' }, 'A devine ou avoue ne pas savoir. B est juste, mais paie tous les documents à chaque question : imaginez 2 000 pages. C ne paie que les bons passages… à condition que la recherche les ait bien trouvés.'),
    )
  }

  racine.append(
    h(
      'div',
      { class: 'page deux' },
      h(
        'div',
        { class: 'colonne' },
        enTete('Atelier 6', 'Chercher dans ses documents', 'Le modèle ne connaît pas les conditions générales du garage. On peut tout lui envoyer, ou chercher d’abord les bons passages.'),
        guide({
          id: ID,
          voir: 'On coupe les documents en passages et on transforme chaque passage en vecteur : une liste de nombres qui représente son sens. Pour une question, on cherche les passages dont le sens est le plus proche, et on n’envoie qu’eux au modèle. C’est ce qu’on appelle le RAG.',
          missions: [
            'Indexez les documents. Combien de passages ? Combien a coûté l’indexation ?',
            'Cherchez « Le diagnostic est-il payant… ». Les passages trouvés sont-ils les bons ?',
            'Répondez de trois façons : comparez la justesse, les jetons envoyés et le prix.',
            'Question « Je peux venir chercher ma voiture le samedi ? » : le mot « samedi » est-il dans le passage trouvé ?',
            'Question sur les vacances d’un mécanicien de 52 ans : le document est interne. Qui devrait pouvoir poser cette question ?',
            'Posez une question dont la réponse n’est nulle part (« Vous vendez des vélos ? »). Que répond C ?',
            'Pour aller plus loin : dans ateliers/6-documents.js, passez NOMBRE_DE_PASSAGES à 1, puis à 8.',
          ],
          retenir: [
            'Le modèle ne sait que ce qu’on lui envoie dans la requête : vos documents, il faut les lui donner.',
            'Chercher par le sens trouve aussi les passages qui n’ont pas les mêmes mots que la question.',
            'Si la recherche rate le bon passage, le modèle répond faux avec assurance : la recherche se teste aussi.',
          ],
          fichier: 'ateliers/6-documents.js',
        }),
        h(
          'div',
          { class: 'carte colonne' },
          h('div', { class: 'ligne' }, h('h3', {}, `1 · ${DOCUMENTS.length} documents, ${passages.length} passages`), h('span', { class: 'espace' }), h('button', { class: 'btn', onclick: indexer }, 'Indexer')),
          etatIndex,
          grille,
        ),
        h(
          'div',
          { class: 'carte colonne' },
          h('h3', {}, '2 · Chercher'),
          reglages.element,
          h('div', { class: 'ligne' }, h('div', { style: { flex: 1 } }, question), h('button', { class: 'btn rouge', onclick: chercher }, 'Chercher')),
          h('div', { class: 'pastilles' }, QUESTIONS.map((q) => h('button', { class: 'pastille', onclick: () => { question.value = q } }, q))),
          zoneRecherche,
        ),
        h('div', { class: 'carte colonne' }, h('h3', {}, '3 · Répondre'), zoneReponses),
      ),
      panneauJournal(ID),
    ),
  )
  dessinerPassages()
  vider(zoneReponses, h('p', { class: 'discret petit' }, 'Cherchez d’abord, puis cliquez sur « Répondre de trois façons ».'))
}

// Couper chaque document par section (## titre), puis en morceaux d'environ TAILLE_PASSAGE caractères.
function decouper(textes) {
  const passages = []
  for (const { fichier, texte } of textes) {
    const doc = (texte.match(/^#\s+(.+)$/m)?.[1] ?? fichier).split('·')[0].trim()
    const sections = texte.split(/\n(?=##\s)/)
    for (const s of sections) {
      const titre = s.match(/^##\s+(.+)$/m)?.[1] ?? 'Introduction'
      const corps = s.replace(/^#{1,2}\s+.+$/gm, '').trim()
      if (!corps) continue
      let morceau = ''
      for (const phrase of corps.split(/(?<=[.!?])\s+/)) {
        if ((morceau + ' ' + phrase).length > TAILLE_PASSAGE && morceau) {
          passages.push({ doc, section: titre, texte: morceau.trim() })
          morceau = ''
        }
        morceau += ' ' + phrase
      }
      if (morceau.trim()) passages.push({ doc, section: titre, texte: morceau.trim() })
    }
  }
  return passages.map((p) => ({ ...p, complet: `[${p.doc} · ${p.section}]\n${p.texte}` }))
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
  return s / (Math.sqrt(na) * Math.sqrt(nb))
}
