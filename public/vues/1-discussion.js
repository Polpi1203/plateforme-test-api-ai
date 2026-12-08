import { h, vider, guide, enTete, erreurApi, nombre, dollars, secondes, memoire } from '../js/ui.js'
import { appel, texteDe } from '../js/api.js'
import { panneauJournal } from '../js/journal.js'
import { choixModele } from '../js/reglages.js'
import { CONSIGNES, SUGGESTIONS } from '/ateliers/1-discussion.js'

const ID = 'atelier-1'

export function rendre(racine) {
  const reglages = choixModele(ID)
  let historique = [] // ce que le programme garde, et renvoie à chaque message
  const mesures = [] // jetons envoyés à chaque message, pour le graphique

  const consigne = h('textarea', { rows: 4 }, memoire.lire('consigne:1', CONSIGNES[0].texte))
  consigne.addEventListener('input', () => memoire.ecrire('consigne:1', consigne.value))
  const pastillesConsignes = h(
    'div',
    { class: 'pastilles' },
    CONSIGNES.map((c) =>
      h('button', { class: 'pastille', onclick: () => { consigne.value = c.texte; memoire.ecrire('consigne:1', c.texte) } }, c.nom),
    ),
  )
  const avecHistorique = h('input', { type: 'checkbox', checked: true })
  const fil = h('div', { class: 'fil' })
  const champ = h('textarea', { rows: 2, placeholder: 'Écrivez un message, puis Entrée pour envoyer…' })
  champ.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      envoyer()
    }
  })
  const boutonEnvoyer = h('button', { class: 'btn rouge', onclick: () => envoyer() }, 'Envoyer')
  const graphique = h('div')
  const zoneErreur = h('div')

  function dessinerFil() {
    if (!historique.length) return vider(fil, h('p', { class: 'vide' }, 'La conversation est vide. Écrivez un premier message.'))
    vider(
      fil,
      historique.map((m) => h('div', { class: 'bulle ' + (m.role === 'user' ? 'moi' : 'ia') }, m.content, m.meta && h('span', { class: 'meta' }, m.meta))),
    )
    fil.scrollTop = fil.scrollHeight
  }

  function dessinerGraphique() {
    if (!mesures.length) return vider(graphique, h('p', { class: 'discret petit' }, 'Le graphique se remplit à chaque message.'))
    const max = Math.max(...mesures.map((m) => m.entree), 1)
    vider(
      graphique,
      h(
        'div',
        { class: 'histo' },
        mesures.map((m) => h('div', { class: 'col', title: `${m.entree} jetons envoyés` }, h('span', { class: 'v' }, nombre(m.entree)), h('div', { class: 'b' + (m.oubli ? ' cache' : ''), style: { height: `${(m.entree / max) * 80}%` } }))),
      ),
      h('div', { class: 'histo-legende' }, mesures.map((_, i) => h('span', {}, `msg ${i + 1}`))),
      h('p', { class: 'discret petit', style: { marginTop: '8px' } }, 'Barre grise : message envoyé sans l’historique.'),
    )
  }

  async function envoyer(texte) {
    const contenu = (texte ?? champ.value).trim()
    if (!contenu) return
    champ.value = ''
    vider(zoneErreur)
    // 1. Ce que le programme envoie : la consigne, (l'historique), le nouveau message.
    const input = []
    if (consigne.value.trim()) input.push({ role: 'system', content: consigne.value.trim() })
    if (avecHistorique.checked) for (const m of historique) input.push({ role: m.role, content: m.content })
    input.push({ role: 'user', content: contenu })

    historique.push({ role: 'user', content: contenu })
    dessinerFil()
    boutonEnvoyer.disabled = true
    const attente = h('div', { class: 'bulle ia' }, h('span', { class: 'chargement' }))
    fil.append(attente)
    fil.scrollTop = fil.scrollHeight

    // 2. L'appel.
    const r = await appel(ID, '/v1/responses', { ...reglages.corps(), input }, { etiquette: `Message ${mesures.length + 1}${avecHistorique.checked ? '' : ' · sans historique'}` })
    boutonEnvoyer.disabled = false
    attente.remove()
    if (!r.ok) {
      historique.pop()
      dessinerFil()
      return vider(zoneErreur, erreurApi(r))
    }
    // 3. Le programme range la réponse dans l'historique, pour la renvoyer la prochaine fois.
    historique.push({ role: 'assistant', content: texteDe(r.reponse), meta: `${nombre(r.usage.entree)} jetons envoyés · ${nombre(r.usage.sortie)} écrits · ${dollars(r.cout)} · ${secondes(r.duree_ms)}` })
    mesures.push({ entree: r.usage.entree, oubli: !avecHistorique.checked })
    dessinerFil()
    dessinerGraphique()
  }

  racine.append(
    h(
      'div',
      { class: 'page deux' },
      h(
        'div',
        { class: 'colonne' },
        enTete('Atelier 1', 'La discussion', 'Un chat comme ChatGPT, mais dont vous voyez les coulisses.'),
        guide({
          id: ID,
          voir: 'Le modèle n’a aucune mémoire. Pour « se souvenir », le programme lui renvoie la consigne et TOUTE la conversation à chaque message. Plus la conversation est longue, plus chaque message coûte cher.',
          missions: [
            'Envoyez « Bonjour, je m’appelle … » avec votre prénom, puis « Comment je m’appelle ? ».',
            'Ouvrez le 2e appel dans le panneau noir : retrouvez votre premier message dans la requête.',
            'Décochez « Renvoyer l’historique » et redemandez votre prénom. Que se passe-t-il, et pourquoi ?',
            'Envoyez 5 ou 6 messages et regardez le graphique : que deviennent les jetons envoyés ?',
            'Changez la consigne (« Très court », puis la vôtre) et posez la même question.',
            'Demandez au « Assistant du garage » le prix d’un changement de pneus. Respecte-t-il sa consigne ?',
            'Posez la même question à Luna puis à Sol : comparez la réponse, le temps et le prix.',
          ],
          retenir: [
            'Le prompt système est une consigne placée en tête de CHAQUE requête.',
            'La « mémoire » d’un chat, c’est le programme qui renvoie l’historique.',
            'Chaque message coûte plus cher que le précédent, car on renvoie tout.',
          ],
          fichier: 'ateliers/1-discussion.js',
        }),
        h(
          'div',
          { class: 'carte colonne' },
          reglages.element,
          h('label', { class: 'champ' }, 'La consigne (le « prompt système »)', consigne),
          pastillesConsignes,
          h('label', { class: 'interrupteur' }, avecHistorique, 'Renvoyer l’historique à chaque message'),
        ),
        h(
          'div',
          { class: 'carte colonne' },
          h('div', { class: 'ligne' }, h('h3', {}, 'La conversation'), h('span', { class: 'espace' }), h('button', { class: 'btn clair petit', onclick: () => { historique = []; mesures.length = 0; dessinerFil(); dessinerGraphique() } }, 'Nouvelle conversation')),
          fil,
          zoneErreur,
          h('div', { class: 'pastilles' }, SUGGESTIONS.map((s) => h('button', { class: 'pastille', onclick: () => envoyer(s) }, s))),
          h('div', { class: 'ligne', style: { alignItems: 'flex-end' } }, h('div', { style: { flex: 1 } }, champ), boutonEnvoyer),
        ),
        h('div', { class: 'carte' }, h('h3', {}, 'Jetons envoyés à chaque message'), graphique),
      ),
      panneauJournal(ID),
    ),
  )
  dessinerFil()
  dessinerGraphique()
}
