import { h, vider, guide, enTete, erreurApi, nombre, dollars, secondes, jsonEnCouleur } from '../js/ui.js'
import { appel, texteDe, appelsOutilsDe } from '../js/api.js'
import { panneauJournal } from '../js/journal.js'
import { choixModele } from '../js/reglages.js'
import { OUTILS, CONSIGNE, SUGGESTIONS } from '/ateliers/4-outils.js'

const ID = 'atelier-4'
const TOURS_MAX = 6

// Ce que le modèle voit d'un outil : son nom, à quoi il sert, quelles informations donner. Pas son code.
export const pourApi = (outils) => outils.map(({ name, description, parameters }) => ({ type: 'function', name, description, parameters, strict: true }))

export function rendre(racine) {
  const reglages = choixModele(ID)
  const avecOutils = h('input', { type: 'checkbox', checked: true })
  const pasAPas = h('input', { type: 'checkbox', checked: true })
  const question = h('textarea', { rows: 2 }, SUGGESTIONS[1])
  const deroule = h('div', { class: 'tours' })
  const lancerBtn = h('button', { class: 'btn rouge', onclick: lancer }, 'Envoyer')
  let enCours = false

  // Un « tour » affiché : rond numéroté + contenu.
  function ajouterTour(rond, classe, ...contenu) {
    const t = h('div', { class: 'tour' }, h('div', { class: 'rail' }, h('div', { class: 'rond ' + (classe || '') }, rond)), h('div', { class: 'contenu' }, ...contenu))
    deroule.append(t)
    t.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
    return t
  }
  // En mode pas à pas, on attend un clic de l'étudiant (qui joue le programme).
  const attendreClic = (libelle, classe = 'btn rouge petit') =>
    new Promise((ok) => {
      const b = h('button', { class: classe, style: { marginTop: '8px' }, onclick: () => { b.remove(); ok() } }, libelle)
      deroule.lastChild.querySelector('.contenu').append(b)
    })

  async function lancer() {
    if (enCours || !question.value.trim()) return
    enCours = true
    lancerBtn.disabled = true
    vider(deroule)
    const input = [
      { role: 'system', content: CONSIGNE },
      { role: 'user', content: question.value.trim() },
    ]
    let tour = 0
    let cout = 0
    let duree = 0
    ajouterTour('?', '', h('p', {}, h('b', {}, 'Vous demandez : '), question.value.trim()), h('p', { class: 'discret petit' }, avecOutils.checked ? `Le programme envoie la question + la description de ${OUTILS.length} outils.` : 'Le programme envoie la question, sans aucun outil.'))
    try {
      while (tour < TOURS_MAX) {
        tour++
        const corps = { ...reglages.corps(), input: [...input] }
        if (avecOutils.checked) corps.tools = pourApi(OUTILS)
        const r = await appel(ID, '/v1/responses', corps, { etiquette: `Tour ${tour} · ${input.length} éléments renvoyés` })
        if (!r.ok) {
          ajouterTour('!', 'humain', erreurApi(r))
          break
        }
        cout += r.cout
        duree += r.duree_ms
        const demandes = appelsOutilsDe(r.reponse)
        if (!demandes.length) {
          ajouterTour('✓', 'fin', h('p', {}, h('b', {}, 'Le modèle répond :')), h('div', { class: 'boite', style: { whiteSpace: 'pre-wrap' } }, texteDe(r.reponse)), h('p', { class: 'discret petit' }, `${tour} appel(s) à l’API · ${dollars(cout)} · ${secondes(duree)} au total`))
          break
        }
        // Le modèle n'a pas répondu : il DEMANDE un ou plusieurs outils. On garde sa demande dans la conversation.
        input.push(...r.reponse.output)
        for (const d of demandes) {
          let args = {}
          try { args = JSON.parse(d.arguments || '{}') } catch {}
          ajouterTour(
            String(tour),
            '',
            h('p', {}, h('b', {}, 'Le modèle demande un outil'), h('span', { class: 'discret petit' }, ' (il n’exécute rien lui-même)')),
            h('div', { class: 'boite code' }, `${d.name}(${JSON.stringify(args, null, 1).replace(/\n\s*/g, ' ')})`),
          )
          if (pasAPas.checked) await attendreClic('Exécuter l’outil (vous êtes le programme)')
          const outil = OUTILS.find((o) => o.name === d.name)
          let resultat
          try {
            resultat = outil ? await outil.executer(args) : { erreur: `Outil inconnu : ${d.name}` }
          } catch (e) {
            resultat = { erreur: String(e.message || e) }
          }
          deroule.lastChild.querySelector('.contenu').append(h('p', { class: 'petit', style: { marginTop: '8px' } }, h('b', {}, 'Le programme exécute, et obtient :')), h('pre', { class: 'json', html: jsonEnCouleur(resultat) }))
          input.push({ type: 'function_call_output', call_id: d.call_id, output: JSON.stringify(resultat) })
        }
        if (pasAPas.checked) await attendreClic('Renvoyer le résultat au modèle', 'btn petit')
      }
      if (tour >= TOURS_MAX) ajouterTour('■', 'humain', h('p', {}, `Arrêt : ${TOURS_MAX} tours atteints. Une limite protège d’une boucle sans fin (et d’une facture sans fin).`))
    } finally {
      enCours = false
      lancerBtn.disabled = false
    }
  }

  racine.append(
    h(
      'div',
      { class: 'page deux' },
      h(
        'div',
        { class: 'colonne' },
        enTete('Atelier 4', 'Les outils', 'Le modèle sait écrire, pas consulter un agenda. Donnons-lui des outils… et regardons qui fait quoi.'),
        guide({
          id: ID,
          voir: 'On décrit des outils au modèle. Quand il en a besoin, il ne répond pas : il écrit une demande (« appelle chercher_piece avec Golf 7 »). Le programme exécute l’outil et lui renvoie le résultat, puis le modèle répond. En mode pas à pas, c’est vous qui jouez le programme.',
          missions: [
            'Envoyez la question sur les plaquettes de la Golf 7, en mode pas à pas. Combien d’outils le modèle demande-t-il, dans quel ordre ?',
            'Dans le panneau noir, ouvrez le 1er appel : retrouvez la description des outils dans la requête.',
            'Ouvrez la réponse du 1er appel : le modèle a-t-il écrit une phrase, ou une demande d’outil ?',
            'Décochez « Donner les outils » et reposez la question : que répond-il ? Est-ce juste ?',
            'Posez la question sur la météo : aucun outil ne sait le faire. Que fait le modèle ?',
            'Regardez « calculer_devis » dans ateliers/4-outils.js : pourquoi un calcul codé plutôt que l’IA ?',
            'Pour aller plus loin : modifiez le prix des plaquettes dans le fichier, rechargez, reposez la question.',
          ],
          retenir: [
            'Le modèle demande, le programme exécute : c’est toujours le programme qui agit.',
            'Le modèle ne voit que la description d’un outil, jamais son code. Une bonne description = un outil bien utilisé.',
            'Un calcul de prix ou de TVA se code : une règle donne toujours le même résultat, au centime.',
          ],
          fichier: 'ateliers/4-outils.js',
        }),
        h(
          'div',
          { class: 'carte' },
          h('h3', {}, 'Les outils décrits au modèle'),
          h('div', { class: 'grille2', style: { marginTop: '10px' } }, OUTILS.map((o) => h('div', { class: 'boite', style: { marginTop: 0 } }, h('p', { class: 'mono', style: { fontWeight: 600 } }, o.name), h('p', { class: 'petit' }, o.description), h('p', { class: 'discret petit mono' }, 'à donner : ' + Object.keys(o.parameters.properties).join(', '))))),
        ),
        h(
          'div',
          { class: 'carte colonne' },
          reglages.element,
          h('div', { class: 'ligne' }, h('label', { class: 'interrupteur' }, avecOutils, 'Donner les outils au modèle'), h('label', { class: 'interrupteur' }, pasAPas, 'Pas à pas : vous êtes le programme')),
          h('label', { class: 'champ' }, 'Votre question', question),
          h('div', { class: 'pastilles' }, SUGGESTIONS.map((s) => h('button', { class: 'pastille', onclick: () => { question.value = s } }, s))),
          h('div', { class: 'ligne' }, lancerBtn),
        ),
        h('div', { class: 'carte' }, h('h3', {}, 'Ce qui se passe, tour par tour'), h('div', { style: { marginTop: '12px' } }, deroule)),
      ),
      panneauJournal(ID),
    ),
  )
}
