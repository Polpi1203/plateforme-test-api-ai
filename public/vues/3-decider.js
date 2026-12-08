import { h, vider, guide, enTete, erreurApi, nombre, dollars, secondes } from '../js/ui.js'
import { appel, texteDe } from '../js/api.js'
import { panneauJournal } from '../js/journal.js'
import { MODELE_DECISION } from '/ateliers/config.js'
import { QUESTIONS, EMAILS, SEUIL_DEPART } from '/ateliers/3-decider.js'

const ID = 'atelier-3'

export function rendre(racine) {
  let choisi = EMAILS[0]
  let seuil = SEUIL_DEPART
  const decisions = new Map() // id de l'e-mail → réponses de l'API

  const liste = h('div', { class: 'colonne', style: { gap: '6px' } })
  const detail = h('div', { class: 'colonne' })
  const tri = h('div', { class: 'colonne' })
  const comparaison = h('div', { class: 'colonne' })

  const texteEmail = (e) => `De : ${e.de}\nObjet : ${e.objet}\n\n${e.texte}`

  function dessinerListe() {
    vider(
      liste,
      EMAILS.map((e) =>
        h(
          'button',
          {
            class: 'boite',
            style: { textAlign: 'left', cursor: 'pointer', border: e === choisi ? '2px solid var(--encre)' : undefined, marginTop: 0 },
            onclick: () => { choisi = e; dessinerListe(); dessinerDetail() },
          },
          h('div', { class: 'ligne' }, h('b', {}, `${e.id}. ${e.objet}`), h('span', { class: 'espace' }), decisions.has(e.id) && h('span', { class: 'etiquette vert' }, 'décidé')),
          h('p', { class: 'discret petit' }, e.de),
        ),
      ),
    )
  }

  // --- Une décision sur un e-mail -----------------------------------------------------
  async function decider(e) {
    const r = await appel(ID, '/v1/decisions', { model: MODELE_DECISION.id, input: texteEmail(e), questions: QUESTIONS }, { etiquette: `E-mail ${e.id} · ${QUESTIONS.length} questions` })
    if (r.ok) decisions.set(e.id, { reponses: r.reponse.answers || [], cout: r.cout, duree: r.duree_ms })
    return r
  }

  async function dessinerDetail(lancer = false) {
    const e = choisi
    const bouton = h('button', { class: 'btn rouge', onclick: () => dessinerDetail(true) }, 'Décider')
    const zone = h('div', { class: 'colonne' })
    vider(
      detail,
      h('div', { class: 'boite', style: { whiteSpace: 'pre-wrap', marginTop: 0 } }, texteEmail(e)),
      h('div', { class: 'ligne' }, bouton, h('span', { class: 'discret petit' }, `${QUESTIONS.length} questions, un seul appel, modèle ${MODELE_DECISION.id}`)),
      zone,
    )
    if (lancer) {
      bouton.disabled = true
      vider(zone, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ' Décision…'))
      const r = await decider(e)
      bouton.disabled = false
      dessinerListe()
      if (!r.ok) return vider(zone, erreurApi(r))
    }
    const d = decisions.get(e.id)
    if (d) vider(zone, d.reponses.map(carteReponse), h('p', { class: 'discret petit' }, `${dollars(d.cout)} · ${secondes(d.duree)} · aucun texte écrit : la sortie n’est pas facturée.`))
  }

  // --- Trier toute la boîte --------------------------------------------------------------
  const curseur = h('input', { type: 'range', min: 0.5, max: 0.99, step: 0.01, value: seuil, style: { width: '220px' }, oninput: () => { seuil = Number(curseur.value); dessinerTri() } })
  const valeurSeuil = h('b', { class: 'mono' })
  async function toutTrier() {
    vider(tri, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ` ${EMAILS.length} e-mails en parallèle…`))
    const res = await Promise.all(EMAILS.filter((e) => !decisions.has(e.id)).map(decider))
    const rate = res.find((r) => !r.ok)
    dessinerListe()
    if (rate) return vider(tri, erreurApi(rate))
    dessinerTri()
  }
  function dessinerTri() {
    valeurSeuil.textContent = Math.round(seuil * 100) + ' %'
    if (!decisions.size) return vider(tri, h('p', { class: 'discret petit' }, 'Cliquez sur « Trier toute la boîte ».'))
    let auto = 0
    const lignes = EMAILS.filter((e) => decisions.has(e.id)).map((e) => {
      const rep = decisions.get(e.id).reponses
      const mec = rep.find((a) => a.name === 'mecontent')
      const serv = rep.find((a) => a.name === 'service')
      const urg = rep.find((a) => a.name === 'urgence')
      const confiance = serv?.confidence ?? Math.max(...probas(serv).map((p) => p.p), 0)
      const humain = confiance < seuil
      if (!humain) auto++
      const prioritaire = (mec?.probability ?? 0) >= 0.8 && (urg?.score ?? 0) >= 1.5
      return h(
        'tr',
        {},
        h('td', {}, h('b', {}, e.id + '. '), e.objet),
        h('td', { class: 'mono' }, pourcent(mec?.probability)),
        h('td', {}, serv?.choice ?? '–', h('span', { class: 'discret mono petit' }, ` ${pourcent(confiance)}`)),
        h('td', { class: 'mono' }, urg?.score !== undefined ? nombre(urg.score, 1) : '–'),
        h('td', {}, humain ? h('span', { class: 'etiquette orange' }, 'Un humain trie') : h('span', { class: 'etiquette vert' }, `→ ${serv?.choice}`), prioritaire && h('span', { class: 'etiquette rouge', style: { marginLeft: '4px' } }, 'prioritaire')),
      )
    })
    vider(
      tri,
      h(
        'div',
        { class: 'scroll-x' },
        h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, h('th', {}, 'E-mail'), h('th', {}, 'Mécontent'), h('th', {}, 'Service (confiance)'), h('th', {}, 'Urgence 0-2'), h('th', {}, 'Le programme fait…'))), h('tbody', {}, lignes)),
      ),
      h('p', { class: 'petit' }, h('b', {}, `${auto} e-mail(s) sur ${decisions.size}`), ` partent seuls au bon service ; les autres attendent un humain. Règle : « si la confiance sur le service est sous ${Math.round(seuil * 100)} %, un humain trie », et « mécontent à 80 % ou plus + urgence haute = prioritaire ».`),
    )
  }

  // --- Comparer : la même question, posée à un chat ------------------------------------------
  async function comparer() {
    const e = choisi
    vider(comparaison, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ' On pose la même question à un modèle qui écrit…'))
    const corps = {
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        { role: 'system', content: 'Tu tries les e-mails du Garage des Alpes SA.' },
        { role: 'user', content: `${texteEmail(e)}\n\nLe client est-il mécontent ? À quel service transmettre (facturation, atelier, vente, reclamation, autre) ? Donne aussi ta certitude en pourcentage pour le service.` },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'tri',
          strict: true,
          schema: {
            type: 'object',
            properties: { mecontent: { type: 'boolean' }, service: { type: 'string', enum: ['facturation', 'atelier', 'vente', 'reclamation', 'autre'] }, certitude_pourcent: { type: 'number' } },
            required: ['mecontent', 'service', 'certitude_pourcent'],
            additionalProperties: false,
          },
        },
      },
    }
    const r = await appel(ID, '/v1/responses', corps, { etiquette: `Comparaison · e-mail ${e.id} posé à un modèle qui écrit` })
    if (!r.ok) return vider(comparaison, erreurApi(r))
    let ecrit = {}
    try { ecrit = JSON.parse(texteDe(r.reponse)) } catch {}
    const d = decisions.get(e.id)
    const serv = d?.reponses.find((a) => a.name === 'service')
    vider(
      comparaison,
      h(
        'div',
        { class: 'grille2' },
        h('div', { class: 'boite' }, h('p', { class: 'surtitre' }, 'Le modèle qui écrit'), h('p', {}, `Service : ${ecrit.service} · « certitude » : ${ecrit.certitude_pourcent} %`), h('p', { class: 'discret petit' }, `${dollars(r.cout)} · ${secondes(r.duree_ms)}`)),
        h('div', { class: 'boite' }, h('p', { class: 'surtitre' }, 'L’API Decisions'), serv ? h('p', {}, `Service : ${serv.choice} · confiance mesurée : ${pourcent(serv.confidence)}`) : h('p', { class: 'discret' }, 'Cliquez d’abord sur « Décider » pour cet e-mail.')),
      ),
      h('p', { class: 'info' }, 'Le pourcentage écrit par le modèle est… du texte : il l’a écrit comme il écrit n’importe quel mot. Celui de l’API Decisions est lu dans les probabilités du modèle : c’est une mesure, qu’on peut comparer à un seuil.'),
    )
  }

  racine.append(
    h(
      'div',
      { class: 'page deux' },
      h(
        'div',
        { class: 'colonne' },
        enTete('Atelier 3', 'Décider', 'Le garage reçoit des dizaines d’e-mails par jour. Qui les trie ? Ici, le modèle n’écrit rien : il répond à des questions fermées, avec une probabilité.'),
        guide({
          id: ID,
          voir: 'L’API Decisions pose plusieurs questions fermées sur un même texte (oui/non, une option dans une liste, un niveau sur une échelle) et rend une probabilité pour chaque réponse. Le programme compare ces probabilités à un seuil : au-dessus, il agit seul ; en dessous, un humain tranche.',
          missions: [
            'Décidez sur l’e-mail 1. Lisez les trois réponses et leurs probabilités.',
            'Ouvrez l’appel dans le panneau noir : combien de jetons écrits ? Pourquoi ?',
            'Décidez sur l’e-mail 10 (Bernard Gex). Que remarquez-vous sur la confiance ?',
            'Triez toute la boîte. Combien d’e-mails partent seuls ?',
            'Bougez le seuil de 50 % à 95 % : que gagne-t-on, que perd-on ?',
            'Cliquez sur « Comparer avec un chat » : quelle différence entre les deux pourcentages ?',
            'Dans ateliers/3-decider.js, ajoutez une question (ex. « Le client demande-t-il un rendez-vous ? »).',
          ],
          retenir: [
            'Pour ranger ou trier, on n’a pas besoin que le modèle écrive : une probabilité suffit, et elle coûte moins cher.',
            'Le seuil est une décision métier : combien d’erreurs acceptez-vous, contre combien de travail humain ?',
            'Un pourcentage écrit par un chat n’est pas une mesure.',
          ],
          fichier: 'ateliers/3-decider.js',
        }),
        h(
          'div',
          { class: 'carte' },
          h('h3', {}, 'Les questions posées à chaque e-mail'),
          h('div', { class: 'grille3', style: { marginTop: '10px' } }, QUESTIONS.map((q) => h('div', { class: 'boite', style: { marginTop: 0 } }, h('span', { class: 'etiquette encre' }, q.type), h('p', { style: { marginTop: '6px', fontWeight: 600 } }, q.instructions), h('p', { class: 'discret petit' }, q.type === 'predicate' ? 'oui / non' : (q.choices || q.levels).map((c) => c.value ?? c.label).join(' · '))))),
        ),
        h('div', { class: 'grille2', style: { alignItems: 'start' } }, h('div', { class: 'carte colonne' }, h('h3', {}, 'La boîte de réception'), liste), h('div', { class: 'carte colonne' }, h('div', { class: 'ligne' }, h('h3', {}, 'L’e-mail choisi'), h('span', { class: 'espace' }), h('button', { class: 'btn clair petit', onclick: comparer }, 'Comparer avec un chat')), detail, comparaison)),
        h(
          'div',
          { class: 'carte colonne' },
          h('div', { class: 'ligne' }, h('h3', {}, 'Trier toute la boîte'), h('span', { class: 'espace' }), h('button', { class: 'btn rouge', onclick: toutTrier }, 'Trier toute la boîte')),
          h('div', { class: 'ligne' }, h('span', { class: 'petit' }, 'Seuil de confiance :'), curseur, valeurSeuil),
          tri,
        ),
      ),
      panneauJournal(ID),
    ),
  )
  dessinerListe()
  dessinerDetail()
  dessinerTri()
}

// Les probabilités, quel que soit leur format exact : [{value|label, probability}] ou {option: p}.
function probas(reponse) {
  const p = reponse?.probabilities
  if (!p) return []
  if (Array.isArray(p)) return p.map((x, i) => ({ nom: x.value ?? x.label ?? x.choice ?? x.name ?? String(i), p: x.probability ?? x.p ?? x.value_probability ?? (typeof x === 'number' ? x : 0) }))
  return Object.entries(p).map(([nom, v]) => ({ nom, p: v }))
}
const pourcent = (p) => (p === undefined || p === null ? '–' : `${Math.round(p * 100)} %`)

function carteReponse(a) {
  if (a.type === 'refusal') return h('div', { class: 'erreur' }, `Refus sur « ${a.name} »`)
  const q = QUESTIONS.find((x) => x.name === a.name)
  const titre = h('p', { style: { fontWeight: 700 } }, q?.instructions ?? a.name)
  if (a.type === 'predicate') {
    return h('div', { class: 'boite' }, titre, h('div', { class: 'ligne' }, h('div', { class: 'barre-proba rouge', style: { flex: 1 } }, h('div', { style: { width: `${(a.probability ?? 0) * 100}%` } })), h('b', { class: 'mono' }, `oui ${pourcent(a.probability)}`)))
  }
  const ps = probas(a)
  return h(
    'div',
    { class: 'boite' },
    titre,
    h('p', { class: 'petit' }, a.type === 'choice' ? `Choix : ` : `Score : `, h('b', {}, a.type === 'choice' ? a.choice : nombre(a.score, 2)), ' · confiance ', h('b', {}, pourcent(a.confidence))),
    ps.map((x) => h('div', { class: 'ligne', style: { marginTop: '4px' } }, h('span', { class: 'mono petit', style: { width: '110px' } }, x.nom), h('div', { class: 'barre-proba', style: { flex: 1 } }, h('div', { style: { width: `${x.p * 100}%` } })), h('span', { class: 'mono petit', style: { width: '48px', textAlign: 'right' } }, pourcent(x.p)))),
  )
}
