import { h, vider, guide, enTete, erreurApi, nombre, dollars, secondes, jsonEnCouleur } from '../js/ui.js'
import { appel, texteDe, appelsOutilsDe } from '../js/api.js'
import { panneauJournal } from '../js/journal.js'
import { choixModele } from '../js/reglages.js'
import { pourApi } from './4-outils.js'
import { OUTILS, CONSIGNE, OBJECTIFS, LIMITE_TOURS, WORKFLOW, lireEmail } from '/ateliers/5-agent.js'

const ID = 'atelier-5'
const pause = (ms) => new Promise((ok) => setTimeout(ok, ms))

export function rendre(racine) {
  const reglages = choixModele(ID)
  const objectif = h('input', { type: 'text', value: OBJECTIFS[0] })
  const ralentir = h('input', { type: 'checkbox', checked: true })
  const deroule = h('div', { class: 'tours' })
  const jauge = h('div')
  const workflow = h('div', { class: 'colonne' })
  const lancerBtn = h('button', { class: 'btn rouge', onclick: lancer }, 'Lancer l’agent')
  const mesures = []

  function ajouterTour(rond, classe, ...contenu) {
    const t = h('div', { class: 'tour' }, h('div', { class: 'rail' }, h('div', { class: 'rond ' + (classe || '') }, rond)), h('div', { class: 'contenu' }, ...contenu))
    deroule.append(t)
    t.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    return t.querySelector('.contenu')
  }

  function dessinerJauge() {
    if (!mesures.length) return vider(jauge, h('p', { class: 'discret petit' }, 'À chaque tour, le programme renvoie tout le dossier : regardez la barre grandir.'))
    const max = Math.max(...mesures, 1)
    vider(
      jauge,
      h('div', { class: 'histo' }, mesures.map((m) => h('div', { class: 'col' }, h('span', { class: 'v' }, nombre(m)), h('div', { class: 'b', style: { height: `${(m / max) * 80}%` } })))),
      h('div', { class: 'histo-legende' }, mesures.map((_, i) => h('span', {}, `tour ${i + 1}`))),
    )
  }

  // L'humain décide : valider, ou refuser avec une remarque.
  const decisionHumaine = (contenu) =>
    new Promise((ok) => {
      const remarque = h('textarea', { rows: 2, placeholder: 'Si vous refusez : dites pourquoi, l’agent reprendra le dossier.' })
      const zone = h(
        'div',
        { class: 'colonne', style: { marginTop: '10px', gap: '8px' } },
        remarque,
        h(
          'div',
          { class: 'ligne' },
          h('button', { class: 'btn vert petit', onclick: () => { zone.remove(); ok({ decision: 'validé' }) } }, 'Valider'),
          h('button', { class: 'btn clair petit', onclick: () => { zone.remove(); ok({ decision: 'refusé', remarque: remarque.value || 'Refusé sans remarque.' }) } }, 'Refuser et renvoyer à l’agent'),
        ),
      )
      contenu.append(zone)
    })

  async function lancer() {
    lancerBtn.disabled = true
    vider(deroule)
    mesures.length = 0
    dessinerJauge()
    const input = [
      { role: 'system', content: CONSIGNE },
      { role: 'user', content: objectif.value },
    ]
    ajouterTour('◎', '', h('p', {}, h('b', {}, 'Objectif : '), objectif.value), h('p', { class: 'discret petit' }, `Outils à disposition : ${OUTILS.map((o) => o.name).join(', ')}. Personne n’a écrit l’ordre des étapes.`))
    let cout = 0
    let duree = 0
    let tour = 0
    try {
      while (tour < LIMITE_TOURS) {
        tour++
        const r = await appel(ID, '/v1/responses', { ...reglages.corps(), input: [...input], tools: pourApi(OUTILS) }, { etiquette: `Agent · tour ${tour}` })
        if (!r.ok) {
          ajouterTour('!', 'humain', erreurApi(r))
          return
        }
        cout += r.cout
        duree += r.duree_ms
        mesures.push(r.usage.entree)
        dessinerJauge()
        const demandes = appelsOutilsDe(r.reponse)
        if (!demandes.length) {
          ajouterTour('✓', 'fin', h('p', {}, h('b', {}, 'L’agent conclut :')), h('div', { class: 'boite', style: { whiteSpace: 'pre-wrap' } }, texteDe(r.reponse)))
          break
        }
        input.push(...r.reponse.output)
        let fini = false
        for (const d of demandes) {
          let args = {}
          try { args = JSON.parse(d.arguments || '{}') } catch {}
          const outil = OUTILS.find((o) => o.name === d.name)
          const contenu = ajouterTour(
            String(tour),
            outil?.fin ? 'humain' : '',
            h('p', {}, h('b', {}, `Tour ${tour} · l’agent choisit : `), h('span', { class: 'mono' }, d.name)),
            h('div', { class: 'boite code' }, JSON.stringify(args, null, 2)),
          )
          let resultat = outil ? await outil.executer(args) : { erreur: `Outil inconnu : ${d.name}` }
          if (outil?.fin) {
            contenu.append(h('p', { class: 'petit', style: { marginTop: '8px' } }, h('b', {}, 'L’agent s’arrête et attend un humain. Vous validez ?')))
            const choix = await decisionHumaine(contenu)
            resultat = { ...resultat, ...choix }
            contenu.append(h('p', { class: choix.decision === 'validé' ? 'succes' : 'info', style: { marginTop: '8px' } }, choix.decision === 'validé' ? 'Validé : le brouillon peut partir.' : `Refusé : « ${choix.remarque} ». L’agent reprend.`))
            if (choix.decision === 'validé') fini = true
          } else {
            contenu.append(h('details', { style: { marginTop: '6px' } }, h('summary', { class: 'petit', style: { cursor: 'pointer' } }, 'Ce que le programme lui renvoie'), h('pre', { class: 'json', html: jsonEnCouleur(resultat) })))
          }
          input.push({ type: 'function_call_output', call_id: d.call_id, output: JSON.stringify(resultat) })
        }
        if (fini) {
          ajouterTour('✓', 'fin', h('p', {}, h('b', {}, 'Dossier terminé'), ` en ${tour} tours · ${dollars(cout)} · ${secondes(duree)}`))
          break
        }
        if (ralentir.checked) await pause(900)
      }
      if (tour >= LIMITE_TOURS) ajouterTour('■', 'humain', h('p', {}, `Arrêt : limite de ${LIMITE_TOURS} tours atteinte. Sans limite, un agent qui tourne en rond coûte… indéfiniment.`))
    } finally {
      lancerBtn.disabled = false
    }
  }

  // Le même dossier en WORKFLOW : des étapes fixes, écrites à l'avance.
  async function lancerWorkflow() {
    const numero = Number((objectif.value.match(/\d+/) || ['1'])[0])
    const email = lireEmail(numero)
    if (!email) return vider(workflow, h('div', { class: 'erreur' }, 'Le workflow a besoin d’un numéro d’e-mail dans l’objectif.'))
    vider(workflow, h('p', { class: 'petit' }, h('b', {}, 'Étape 1 · ', WORKFLOW[0].etape), ' (du code, toujours pareil) : e-mail de ', email.de), h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ' Étape 2 · ', WORKFLOW[1].etape, '…'))
    const r = await appel(ID, '/v1/responses', { ...reglages.corps(), input: [{ role: 'system', content: WORKFLOW[1].consigne }, { role: 'user', content: `${email.objet}\n\n${email.texte}` }] }, { etiquette: 'Workflow · étape 2' })
    if (!r.ok) return vider(workflow, erreurApi(r))
    vider(
      workflow,
      h('p', { class: 'petit' }, h('b', {}, 'Étape 1 · ', WORKFLOW[0].etape), ' : e-mail de ', email.de),
      h('p', { class: 'petit' }, h('b', {}, 'Étape 2 · ', WORKFLOW[1].etape), ' :'),
      h('div', { class: 'boite', style: { whiteSpace: 'pre-wrap' } }, texteDe(r.reponse)),
      h('p', { class: 'info' }, 'Le workflow n’a vérifié ni les factures, ni les conditions : ce n’était pas prévu dans ses étapes. Prévisible et bon marché, mais il ne s’adapte pas au cas. L’agent, lui, choisit son chemin… et coûte plus, et doit être surveillé.'),
    )
  }

  racine.append(
    h(
      'div',
      { class: 'page deux' },
      h(
        'div',
        { class: 'colonne' },
        enTete('Atelier 5', 'L’agent', 'Un objectif, des outils, une boucle. Personne n’écrit les étapes : le modèle les choisit, une à une. Un humain valide à la fin.'),
        guide({
          id: ID,
          voir: 'C’est l’atelier 4 en boucle, sans vous : le programme exécute lui-même chaque outil demandé et renvoie le résultat, jusqu’à ce que l’agent ait fini. Deux garde-fous : une limite de tours, et une validation humaine avant que quoi que ce soit parte chez le client.',
          missions: [
            'Lancez « Traite l’e-mail n° 1 ». Notez les outils choisis, dans l’ordre.',
            'Qu’a trouvé l’agent dans les factures et les conditions générales ? Que propose-t-il ?',
            'Refusez sa proposition avec une remarque (ex. « Rembourse aussi le premier diagnostic »). Que fait-il ?',
            'Lancez l’e-mail n° 2, puis le n° 3 : le chemin est-il le même ?',
            'Regardez la jauge : pourquoi chaque tour coûte-t-il plus que le précédent ?',
            'Cliquez sur « Le même dossier en workflow » : qu’est-ce qui manque ?',
            'Pour aller plus loin : dans ateliers/5-agent.js, passez LIMITE_TOURS à 2 et relancez.',
          ],
          retenir: [
            'Workflow : des étapes fixes, prévisibles. Agent : un objectif, le modèle choisit le chemin.',
            'Un agent se surveille : limite de tours, actions sensibles en brouillon, humain qui valide.',
            'Chaque tour renvoie tout le dossier : un agent coûte vite plus cher qu’un simple appel.',
          ],
          fichier: 'ateliers/5-agent.js',
        }),
        h(
          'div',
          { class: 'carte colonne' },
          reglages.element,
          h('label', { class: 'champ' }, 'L’objectif donné à l’agent', objectif),
          h('div', { class: 'pastilles' }, OBJECTIFS.map((o) => h('button', { class: 'pastille', onclick: () => { objectif.value = o } }, o))),
          h('div', { class: 'ligne' }, lancerBtn, h('button', { class: 'btn clair', onclick: lancerWorkflow }, 'Le même dossier en workflow'), h('span', { class: 'espace' }), h('label', { class: 'interrupteur' }, ralentir, 'Ralentir pour suivre')),
        ),
        h('div', { class: 'carte' }, h('h3', {}, 'Les tours de l’agent'), h('div', { style: { marginTop: '12px' } }, deroule)),
        h('div', { class: 'grille2', style: { alignItems: 'start' } }, h('div', { class: 'carte' }, h('h3', {}, 'Jetons renvoyés à chaque tour'), jauge), h('div', { class: 'carte colonne' }, h('h3', {}, 'Le même dossier, en workflow'), workflow)),
      ),
      panneauJournal(ID),
    ),
  )
  dessinerJauge()
  vider(workflow, h('p', { class: 'discret petit' }, 'Pour comparer : deux étapes écrites à l’avance (lire l’e-mail, rédiger une réponse), toujours les mêmes.'))
}
