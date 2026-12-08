import { h } from '../js/ui.js'

const TUILES = [
  ['0', 'Premier appel', 'Une requête, une réponse : ce qu’il y a vraiment dedans.'],
  ['1', 'La discussion', 'Le modèle ne se souvient de rien : c’est le programme qui renvoie tout, à chaque message.'],
  ['2', 'L’extraction', 'Une facture PDF devient des champs rangés. Juste ? Stable ? On vérifie.'],
  ['3', 'Décider', 'Ranger des e-mails avec une probabilité mesurée, et un seuil pour l’humain.'],
  ['4', 'Les outils', 'Le modèle demande, le programme exécute. Vous jouez le programme.'],
  ['5', 'L’agent', 'Un objectif, des outils, une boucle : le modèle choisit le chemin, l’humain valide.'],
  ['6', 'Vos documents', 'Trouver les bons passages avant de répondre, et ce que ça change au prix.'],
  ['plus-loin', 'Aller plus loin', 'Ouvrir le code, changer un outil, ajouter un document.'],
]

export function rendre(racine, { ouvrirCle }) {
  racine.append(
    h(
      'div',
      { class: 'page colonne', style: { gap: '26px' } },
      h(
        'header',
        {},
        h('p', { class: 'surtitre' }, 'BFIA · Module 2 · Labo'),
        h('h1', { style: { marginTop: '6px', fontSize: '2.6rem' } }, 'Jouer avec l’API d’un modèle de langage'),
        h(
          'p',
          { class: 'chapeau' },
          'Ce labo est un vrai programme qui parle à la vraie API d’OpenAI. Chaque atelier vous fait faire quelque chose, ',
          'et le panneau noir de droite vous montre, à chaque fois, ce qui part vraiment : la requête, la réponse, les jetons, le prix, le temps.',
        ),
      ),
      h(
        'div',
        { class: 'grille3' },
        etape('1', 'Le labo est lancé', 'Vous lisez cette page : le petit serveur tourne, dans votre Codespace ou sur votre ordinateur.'),
        etape('2', 'Collez la clé', h('span', {}, 'Cliquez sur ', h('button', { class: 'btn petit rouge', onclick: ouvrirCle }, 'Clé API'), ' et collez la clé donnée par l’enseignant.')),
        etape('3', 'Suivez les ateliers dans l’ordre', 'Chacun a ses missions à cocher. Prenez le temps de lire le panneau de droite.'),
      ),
      h(
        'div',
        { class: 'carte sombre' },
        h('h3', {}, 'Qui parle à qui ?'),
        h(
          'p',
          { class: 'mono petit', style: { marginTop: '12px', lineHeight: '2' } },
          'Vous (cette page)  →  le serveur du labo (ajoute la clé)  →  api.openai.com  →  le modèle',
          h('br'),
          'Vous (cette page)  ←  le serveur du labo  ←  api.openai.com  ←  la réponse + les jetons comptés',
        ),
        h(
          'p',
          { class: 'petit', style: { marginTop: '10px', color: '#b8afa5' } },
          'Le « programme », c’est ce labo. Le modèle ne fait qu’une chose : lire du texte et écrire la suite. Tout le reste (la mémoire, les outils, les fichiers, les décisions), c’est le programme autour qui le fait.',
        ),
      ),
      h('div', { class: 'tuiles' }, TUILES.map(([r, t, p]) => h('a', { class: 'tuile', href: `#/${r}` }, h('span', { class: 'numero' }, r === 'plus-loin' ? '→' : r), h('h3', {}, t), h('p', {}, p)))),
      h(
        'p',
        { class: 'discret' },
        'Les entreprises, clients, factures et e-mails de ce labo sont inventés. N’y mettez pas de données réelles ou personnelles : tout ce que vous envoyez part chez OpenAI.',
      ),
    ),
  )
}

function etape(n, titre, texte) {
  return h('div', { class: 'carte' }, h('p', { class: 'surtitre' }, 'Étape ' + n), h('h3', { style: { marginTop: '6px' } }, titre), h('p', { class: 'petit', style: { marginTop: '6px', color: 'var(--graphite)' } }, texte))
}
