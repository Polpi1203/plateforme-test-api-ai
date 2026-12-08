import { h, vider, guide, enTete, erreurApi, nombre, dollars, secondes, jsonEnCouleur } from '../js/ui.js'
import { appel, texteDe } from '../js/api.js'
import { panneauJournal } from '../js/journal.js'
import { choixModele } from '../js/reglages.js'

const ID = 'atelier-0'

export function rendre(racine) {
  const reglages = choixModele(ID)
  const message = h('textarea', { rows: 3 }, 'Explique en une phrase ce qu’est une API, à un garagiste.')
  const sortie = h('div', { class: 'colonne' })

  // Mode « à la main » : on écrit soi-même le corps JSON de la requête.
  const corpsManuel = h('textarea', { rows: 9, class: 'mono', style: { fontSize: '13px' } })
  const blocManuel = h(
    'div',
    { class: 'carte cache colonne' },
    h('h3', {}, 'La requête, à la main'),
    h('p', { class: 'petit' }, 'Voici exactement le corps envoyé à POST https://api.openai.com/v1/responses. Modifiez-le, cassez-le, et regardez ce que l’API répond.'),
    corpsManuel,
    h('div', { class: 'ligne' }, h('button', { class: 'btn rouge', onclick: () => envoyer(true) }, 'Envoyer cette requête'), h('span', { class: 'discret petit' }, 'À essayer : un modèle qui n’existe pas, un champ « input » oublié, une virgule en trop.')),
  )
  const basculer = h('button', {
    class: 'btn clair petit',
    onclick: () => {
      corpsManuel.value = JSON.stringify(corpsFormulaire(), null, 2)
      blocManuel.classList.toggle('cache')
      basculer.textContent = blocManuel.classList.contains('cache') ? 'Écrire la requête à la main' : 'Masquer la requête à la main'
    },
  }, 'Écrire la requête à la main')

  const corpsFormulaire = () => ({ ...reglages.corps(), input: message.value })

  async function envoyer(manuel = false) {
    let corps
    if (manuel) {
      try {
        corps = JSON.parse(corpsManuel.value)
      } catch (e) {
        vider(sortie, h('div', { class: 'erreur' }, h('b', {}, 'Ce n’est pas du JSON valide. '), 'Le labo n’a rien envoyé : ', e.message))
        return
      }
    } else corps = corpsFormulaire()
    vider(sortie, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), ' Le modèle écrit…'))
    const r = await appel(ID, '/v1/responses', corps)
    if (!r.ok) return vider(sortie, erreurApi(r))
    vider(
      sortie,
      h('div', { class: 'carte' }, h('p', { class: 'surtitre' }, 'La réponse du modèle'), h('p', { style: { fontSize: '1.1rem', marginTop: '8px', whiteSpace: 'pre-wrap' } }, texteDe(r.reponse))),
      decortiquer(corps, r),
    )
  }

  racine.append(
    h(
      'div',
      { class: 'page deux' },
      h(
        'div',
        { class: 'colonne' },
        enTete('Atelier 0', 'Votre premier appel', 'Lundi, vous avez vu le guichet : un verbe, une adresse, une clé, un corps ; en retour, un code et du JSON. Aujourd’hui, vous l’envoyez vraiment.'),
        guide({
          id: ID,
          voir: 'Un appel à l’API, c’est un message envoyé à une adresse, avec une clé et un corps en JSON. La réponse revient en JSON, avec le texte du modèle et le décompte des jetons, donc le prix.',
          missions: [
            'Envoyez le message proposé.',
            'Dans le panneau noir, ouvrez l’appel : retrouvez le modèle et votre message dans la requête.',
            'Dans la réponse, retrouvez le texte écrit par le modèle. Où est-il rangé ?',
            'Combien de jetons en entrée, en sortie ? Combien a coûté l’appel ?',
            'Renvoyez exactement la même question. La réponse est-elle identique ?',
            'Passez l’effort de réflexion de « Faible » à « Élevé » : que deviennent le temps, les jetons et le prix ?',
            'Écrivez la requête à la main, et provoquez une erreur 400, puis une 404.',
          ],
          retenir: [
            'Le modèle ne reçoit que ce que le programme envoie dans le corps.',
            'On paie les jetons d’entrée ET de sortie ; la réflexion est payée comme de la sortie.',
            'La même question ne donne pas toujours la même réponse.',
          ],
          fichier: 'public/vues/0-premier-appel.js',
        }),
        h(
          'div',
          { class: 'carte colonne' },
          reglages.element,
          h('label', { class: 'champ' }, 'Votre message', message),
          h('div', { class: 'ligne' }, h('button', { class: 'btn rouge', onclick: () => envoyer(false) }, 'Envoyer'), h('span', { class: 'espace' }), basculer),
        ),
        blocManuel,
        sortie,
      ),
      panneauJournal(ID),
    ),
  )
}

// Les quatre morceaux de la requête et ce qu'on retrouve dans la réponse.
function decortiquer(corps, r) {
  const u = r.usage
  return h(
    'div',
    { class: 'carte colonne' },
    h('h3', {}, 'L’appel, décortiqué'),
    h(
      'div',
      { class: 'grille2' },
      morceau('Le verbe', 'POST', 'On envoie quelque chose à traiter.'),
      morceau('L’adresse', 'https://api.openai.com/v1/responses', 'Le guichet « réponses » d’OpenAI.'),
      morceau('La clé', 'Authorization: Bearer sk-••••', 'Qui paie. Le serveur du labo l’ajoute pour vous.'),
      morceau('Le code reçu', String(r.statut), r.statut === 200 ? '200 : tout s’est bien passé.' : ''),
    ),
    h('p', { class: 'petit', style: { marginTop: '4px' } }, h('b', {}, 'Le corps envoyé'), ' (ce que le modèle reçoit, et rien d’autre) :'),
    h('pre', { class: 'json', html: jsonEnCouleur(corps) }),
    h(
      'p',
      { class: 'petit' },
      h('b', {}, 'Où est le texte dans la réponse ? '),
      h('code', {}, 'output'),
      ' → l’élément de type ',
      h('code', {}, 'message'),
      ' → ',
      h('code', {}, 'content'),
      ' → ',
      h('code', {}, 'output_text'),
      '. Le programme va le chercher là, puis l’affiche.',
    ),
    h(
      'div',
      { class: 'grille3' },
      chiffre('Jetons envoyés', nombre(u.entree)),
      chiffre('Jetons écrits', nombre(u.sortie) + (u.reflexion ? ` (dont ${nombre(u.reflexion)} de réflexion)` : '')),
      chiffre('Prix et temps', `${dollars(r.cout)} · ${secondes(r.duree_ms)}`),
    ),
    h('p', { class: 'discret petit' }, `À ce prix, 1 000 appels pareils coûteraient environ ${dollars(r.cout * 1000)}.`),
  )
}
const morceau = (titre, valeur, note) => h('div', { class: 'boite' }, h('p', { class: 'surtitre' }, titre), h('p', { class: 'mono petit', style: { marginTop: '4px', wordBreak: 'break-all' } }, valeur), note && h('p', { class: 'discret petit' }, note))
const chiffre = (titre, valeur) => h('div', { class: 'boite' }, h('p', { class: 'discret petit' }, titre), h('p', { style: { fontWeight: 700, fontSize: '1.05rem' } }, valeur))
