// La carte du jeu : l'accueil, le nom du joueur, la route en 3D, le classement.

import { h, vider } from '../js/ui.js'
import { NIVEAUX } from './niveaux.js'
import * as M from './moteur.js'
import { ETAPES } from './tournee.js'

export async function rendre(racine, { ouvrirCle }) {
  M.declarerNiveaux(NIVEAUX)
  if (!M.pseudo()) return accueil(racine)

  const t = M.totaux(NIVEAUX)
  const stations = NIVEAUX.map((n, i) => {
    const f = M.fiche(n.id)
    return { id: n.id, titre: n.titre, boss: n.boss, etat: f.reussi ? 'fait' : M.estOuvert(NIVEAUX, i) ? 'ouvert' : 'ferme', etoiles: M.etoiles(f) }
  })
  const position = Math.max(0, stations.findIndex((s) => s.etat === 'ouvert') === -1 ? stations.length - 1 : stations.findIndex((s) => s.etat === 'ouvert'))
  const vueBrute = localStorage.getItem('labo:jeu:position-vue')
  const vue = vueBrute === null ? -1 : Number(vueBrute)
  localStorage.setItem('labo:jeu:position-vue', position)
  const courant = NIVEAUX[position]
  const fini = stations.every((s) => s.etat === 'fait')

  const scene3d = h('div', { class: 'carte3d' })
  const page = h(
    'div',
    { class: 'page jeu-carte' },
    h(
      'header',
      { class: 'carte-tete' },
      h('div', {}, h('p', { class: 'surtitre' }, 'La tournée des clients romands'), h('h1', {}, fini ? 'Tournée bouclée. Bravo.' : t.reussis ? `${t.reussis} panne${t.reussis > 1 ? 's' : ''} réparée${t.reussis > 1 ? 's' : ''} sur ${NIVEAUX.length}. On roule.` : 'Rien ne marche. En route.')),
      h('div', { class: 'compteurs' }, bloc('★', `${t.etoiles} / ${t.max}`, 'étoiles'), bloc('🔧', `${t.reussis} / ${NIVEAUX.length}`, 'pannes réparées'), bloc('⏱', M.chrono(t.temps), 'temps de réparation')),
    ),
    h(
      'div',
      { class: 'carte-scene' },
      scene3d,
      h(
        'div',
        { class: 'carte-cartouche' },
        h('p', { class: 'surtitre' }, fini ? 'Tournée terminée' : `${courant.boss ? 'Dernier client' : 'Prochain client'} · ${ETAPES[courant.id]?.ville ?? courant.lieu}`),
        h('h2', {}, fini ? `${t.etoiles} étoiles sur ${t.max}` : ETAPES[courant.id]?.client ?? courant.titre),
        !fini && h('p', { class: 'cartouche-panne' }, courant.boss ? 'BOSS · ' : `Panne ${courant.id} · `, courant.titre),
        !fini && h('p', { class: 'petit' }, courant.ticket),
        h('a', { class: 'btn rouge gros', href: `#/jeu/${courant.id}` }, fini ? 'Rejouer le boss' : 'Y aller →'),
        h('p', { class: 'discret petit' }, 'Glissez pour tourner, molette pour zoomer, clic droit pour vous déplacer. Cliquez sur une étape déjà faite pour la rejouer.'),
      ),
    ),
    h(
      'div',
      { class: 'liste-niveaux' },
      stations.map((s) =>
        h(
          s.etat === 'ferme' ? 'span' : 'a',
          { class: `puce-niveau ${s.etat}${s.boss ? ' boss' : ''}`, href: s.etat === 'ferme' ? undefined : `#/jeu/${s.id}` },
          h('b', {}, s.boss ? 'BOSS' : s.id),
          ' ',
          (ETAPES[s.id]?.ville ?? '').replace(/ \(.*\)/, '').replace('-les-Bains', ''),
          h('span', { class: 'puce-titre' }, ' · ' + s.titre),
          s.etat === 'fait' && h('span', { class: 'e' }, ' ' + '★'.repeat(s.etoiles) + '☆'.repeat(3 - s.etoiles)),
          s.etat === 'ferme' && ' 🔒',
        ),
      ),
    ),
    h(
      'div',
      { class: 'grille3' },
      h(
        'div',
        { class: 'carte colonne' },
        h('h3', {}, 'Les règles'),
        h(
          'ul',
          { class: 'regles' },
          h('li', {}, h('b', {}, '★ Réparé'), ' : le juge valide tout.'),
          h('li', {}, h('b', {}, '★ Bonus'), ' : un défi en plus, écrit dans chaque niveau.'),
          h('li', {}, h('b', {}, '★ Sans aide'), ' : ni indice, ni Marcel le dépanneur, ni copie pour ChatGPT.'),
          h('li', {}, 'ChatGPT, Claude, Copilot : permis. Comme au travail. Mais ça coûte l’étoile « sans aide » si vous passez par Marcel.'),
        ),
      ),
      classement(),
      h(
        'div',
        { class: 'carte colonne' },
        h('h3', {}, 'Joueur'),
        h('p', { style: { fontSize: '1.2rem', fontWeight: 700 } }, M.pseudo()),
        h('div', { class: 'ligne' }, h('button', { class: 'btn clair petit', onclick: () => { M.choisirPseudo(''); location.reload() } }, 'Changer de nom'), boutonEffacer()),
        h('p', { class: 'discret petit' }, 'Envie d’explorer sans juge ? Le ', h('a', { href: '#/bac-a-sable' }, 'bac à sable'), ' a sept ateliers libres. Et ', h('a', { href: '#/plus-loin' }, 'Aller plus loin'), ' pour ouvrir le code.'),
      ),
    ),
  )
  racine.append(page)

  let carte = null
  try {
    const { creerCarte3D } = await import('./carte3d.js')
    if (!page.isConnected) return
    carte = creerCarte3D(scene3d, { stations, position, depuis: vue < 0 ? -1 : Math.min(vue, position), surClic: (id) => (location.hash = `#/jeu/${id}`) })
  } catch (e) {
    console.warn('Carte 3D indisponible', e)
  }
  if (!carte) {
    scene3d.classList.add('plate')
    scene3d.append(h('p', { class: 'discret' }, 'La carte en 3D ne s’affiche pas sur cet ordinateur. La liste des clients ci-dessous fait le même travail.'))
  }
  return () => carte?.detruire()
}

function accueil(racine) {
  const champ = h('input', { type: 'text', placeholder: 'Votre prénom ou un pseudo', maxlength: 24, autocomplete: 'off' })
  const partir = () => {
    if (!champ.value.trim()) return champ.focus()
    M.choisirPseudo(champ.value)
    location.hash = '#/'
    location.reload()
  }
  champ.addEventListener('keydown', (e) => e.key === 'Enter' && partir())
  racine.append(
    h(
      'div',
      { class: 'page jeu-accueil' },
      h(
        'div',
        { class: 'accueil-boite' },
        h('p', { class: 'surtitre' }, 'BFIA · Module 2 · La tournée des clients romands'),
        h('h1', {}, 'Neuf clients ont branché une IA.', h('br'), h('span', { style: { color: 'var(--rouge)' } }, 'Rien ne marche.')),
        h('p', { class: 'chapeau' }, 'Vous êtes l’équipe IA d’une agence de Lausanne. Votre camionnette fait la tournée des clients, de Bulle à Genève. Chez chacun, une vraie requête à l’API d’OpenAI est cassée ou à moitié écrite. Vous la réparez, vous l’envoyez, les voyants passent au vert.'),
        h('ul', { class: 'regles grand' }, h('li', {}, 'Dix pannes chez neuf clients, puis un boss à Genève'), h('li', {}, '3 étoiles par panne : réparé, bonus, sans aide'), h('li', {}, 'Marcel, le dépanneur de l’agence, vous aide si ça bloque'), h('li', {}, 'ChatGPT et Claude sont permis')),
        h('div', { class: 'ligne' }, champ, h('button', { class: 'btn rouge gros', onclick: partir }, 'Commencer')),
        h('p', { class: 'discret petit' }, 'N’oubliez pas la clé API : bouton en haut à droite.'),
      ),
    ),
  )
  setTimeout(() => champ.focus(), 50)
}

function classement() {
  const champ = h('input', { type: 'url', placeholder: 'https://…-4000.app.github.dev', value: M.adresseClassement() })
  const statut = h('p', { class: 'discret petit' }, M.adresseClassement() ? 'Connecté : vos étoiles partent au tableau à chaque réussite.' : 'Facultatif : l’enseignant donne l’adresse dans le chat.')
  return h(
    'div',
    { class: 'carte colonne' },
    h('h3', {}, 'Le classement de la classe'),
    champ,
    h(
      'div',
      { class: 'ligne' },
      h(
        'button',
        {
          class: 'btn clair petit',
          onclick: async () => {
            M.choisirClassement(champ.value)
            statut.textContent = 'Envoi…'
            const r = await M.envoyerScore()
            statut.textContent = r?.ok ? 'Connecté ! Vous êtes au tableau.' : champ.value ? 'Le tableau ne répond pas : vérifiez l’adresse.' : 'Déconnecté.'
          },
        },
        'Rejoindre',
      ),
    ),
    statut,
  )
}

function boutonEffacer() {
  let arme = false
  const b = h('button', {
    class: 'btn clair petit',
    onclick: () => {
      if (!arme) {
        arme = true
        b.textContent = 'Sûr ? Cliquez encore'
        setTimeout(() => {
          arme = false
          b.textContent = 'Tout recommencer'
        }, 3000)
        return
      }
      M.toutEffacer()
      Object.keys(localStorage).filter((k) => k.startsWith('labo:jeu:') && k !== 'labo:jeu:etat').forEach((k) => localStorage.removeItem(k))
      location.reload()
    },
  }, 'Tout recommencer')
  return b
}

const bloc = (icone, valeur, legende) => h('div', { class: 'compteur-bloc' }, h('span', { class: 'icone' }, icone), h('b', {}, valeur), h('span', {}, legende))
