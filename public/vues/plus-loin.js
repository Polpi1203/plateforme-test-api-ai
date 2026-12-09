import { h, enTete, guide } from '../js/ui.js'

const ID = 'plus-loin'

// La carte du code : quel fichier fait quoi.
const CARTE = [
  ['public/jeu/niveaux.js', 'Les dix pannes et le boss : le ticket, la requête de départ, les indices et le juge de chaque niveau. Lire un juge, c’est lire du code.', 'moyen'],
  ['ateliers/', 'Les réglages de chaque atelier : consignes, documents, questions, outils, données du garage. C’est ici qu’on joue.', 'facile'],
  ['ateliers/config.js', 'Les modèles proposés et leurs prix, l’effort de réflexion par défaut.', 'facile'],
  ['donnees/', 'Les factures PDF (atelier 2) et les documents du garage (atelier 6).', 'facile'],
  ['exemples/', 'Deux petits programmes sans interface : un appel, et un agent complet en moins de 100 lignes.', 'moyen'],
  ['public/vues/', 'L’écran de chaque atelier et sa logique (ce qui est envoyé, ce qu’on fait de la réponse).', 'moyen'],
  ['public/js/api.js', 'Le seul endroit qui appelle l’API : il note chaque appel, compte les jetons et le prix.', 'moyen'],
  ['public/jeu/', 'Le reste du jeu : la carte 3D, les scènes, Marcel le dépanneur, les étoiles et les codes, l’éditeur de requête.', 'avancé'],
  ['classement.js', 'Le tableau de la classe, à projeter : il reçoit les scores et les trie.', 'avancé'],
  ['serveur.js', 'Le petit serveur : il sert les pages et transmet vos appels à OpenAI, avec la clé.', 'avancé'],
]

const RECETTES = [
  {
    titre: 'Donner une autre consigne à l’assistant',
    fichier: 'ateliers/1-discussion.js',
    etapes: ['Ouvrez le fichier et trouvez la liste CONSIGNES.', 'Copiez un bloc { nom, texte }, collez-le juste en dessous et changez le texte.', 'Enregistrez, rechargez la page de l’atelier 1 : votre consigne apparaît dans la liste.'],
    code: `{
  nom: 'Réceptionniste pressé',
  texte: 'Tu réponds au téléphone du garage. Une phrase, jamais plus. ' +
         'Si on te demande un prix, tu proposes un rendez-vous.',
},`,
  },
  {
    titre: 'Extraire un champ de plus sur les factures',
    fichier: 'ateliers/2-extraction.js',
    etapes: ['Ajoutez une ligne dans CHAMPS_DEPART.', 'Rechargez l’atelier 2 et lancez l’extraction : le nouveau champ est dans la requête (« text.format ») et dans le résultat.', 'Essayez une description floue, puis une description précise : le résultat change-t-il ?'],
    code: `{ nom: 'date_echeance', type: 'date', description: 'Date limite de paiement, au format AAAA-MM-JJ' },`,
  },
  {
    titre: 'Poser une question de plus sur les e-mails',
    fichier: 'ateliers/3-decider.js',
    etapes: ['Ajoutez une question dans QUESTIONS (oui/non, choix ou échelle).', 'Rechargez l’atelier 3 et décidez un e-mail : une colonne de plus apparaît, avec sa probabilité.'],
    code: `{
  type: 'predicate',
  name: 'demande_un_prix',
  instructions: 'Le client demande-t-il un prix ou un devis ?',
},`,
  },
  {
    titre: 'Donner un nouvel outil au modèle',
    fichier: 'ateliers/4-outils.js',
    etapes: [
      'Dans l’atelier 4, posez d’abord la question « Quel temps fera-t-il demain à Bulle ? ». Le modèle n’a pas d’outil pour ça.',
      'Ajoutez ce bloc dans la liste OUTILS (avant le crochet final).',
      'Rechargez et reposez la question : le modèle demande l’outil « meteo », et le programme répond. La météo est inventée : le modèle, lui, n’en sait rien.',
    ],
    code: `{
  name: 'meteo',
  description: 'Donne la météo prévue à Bulle pour un jour donné.',
  parameters: {
    type: 'object',
    properties: { jour: { type: 'string', description: 'Le jour, par exemple « demain »' } },
    required: ['jour'],
    additionalProperties: false,
  },
  // Un vrai programme appellerait ici un service météo. Nous, on invente.
  executer: ({ jour }) => ({ jour, ciel: 'neige', temperature_max: -2 }),
},`,
  },
  {
    titre: 'Ajouter un document du garage',
    fichier: 'ateliers/6-documents.js',
    etapes: [
      'Créez un fichier donnees/documents/garantie.md et écrivez-y quelques paragraphes, avec des titres « ## ».',
      'Ajoutez son chemin dans la liste DOCUMENTS.',
      'Rechargez l’atelier 6, indexez à nouveau, posez une question à laquelle seul votre document répond.',
    ],
    code: `export const DOCUMENTS = [
  'donnees/documents/conditions-generales.md',
  // …
  'donnees/documents/garantie.md',
]`,
  },
  {
    titre: 'Inventer une panne de plus',
    fichier: 'public/jeu/niveaux.js',
    etapes: [
      'Tout en bas du fichier, juste avant le niveau du boss (« id: 11 »), collez ce bloc.',
      'Enregistrez, rechargez la carte : une nouvelle étape apparaît dans la liste des pannes.',
      'Le juge reçoit la requête envoyée (corps), la réponse (r) et son texte (texte). Changez le défi, puis faites-le jouer à votre voisin.',
    ],
    code: `{
  id: 12,
  mot: 'DEVIS',
  titre: 'Le devis',
  lieu: 'L’atelier',
  ticket: 'Un client veut un prix pour 4 pneus d’hiver. Le modèle doit répondre par un seul nombre, en francs, sans phrase.',
  objectifs: ['La réponse est un seul nombre', 'Le modèle est gpt-6-luna'],
  bonus: 'Moins de 40 jetons envoyés',
  chemin: '/v1/responses',
  depart: JSON.stringify({ model: 'gpt-6-luna', input: 'Combien coûtent 4 pneus d’hiver ?' }, null, 2),
  juger: ({ corps, r, texte }) => ({
    criteres: [
      { texte: 'La réponse est un seul nombre', ok: /^\\s*\\d+([.,]\\d+)?\\s*$/.test(texte) },
      { texte: 'Le modèle est gpt-6-luna', ok: corps.model === 'gpt-6-luna' },
    ],
    bonus: r.usage?.entree < 40,
  }),
  apprendre: 'Imposer une forme de réponse, c’est le début de l’automatisation.',
  indices: ['Ajoutez une consigne (role system).', 'Dites-lui ce qu’il ne doit PAS écrire.', 'Regardez le niveau 6 : un format imposé.'],
},`,
  },
  {
    titre: 'Essayer avec votre projet',
    fichier: 'ateliers/',
    etapes: [
      'Remplacez le garage par l’entreprise de votre projet : ses consignes, ses outils, ses documents.',
      'Uniquement des données inventées ou publiques : tout ce que vous envoyez part chez OpenAI.',
      'Gardez vos changements sur votre propre copie du dépôt (voir « Garder vos changements » plus bas).',
    ],
  },
]

export function rendre(racine) {
  racine.append(
    h(
      'div',
      { class: 'page colonne', style: { gap: '22px', maxWidth: '1100px' } },
      enTete(
        'Pour celles et ceux qui veulent',
        'Aller plus loin : ouvrir le code',
        'Le labo n’a rien de magique : ce sont quelques fichiers de texte. Vous pouvez les lire, les modifier, et voir tout de suite ce que ça change.',
      ),
      guide({
        id: ID,
        voir: 'Comment le labo est construit, où se trouve chaque réglage, et sept recettes pour le modifier sans casser le reste.',
        missions: [
          'Ouvrez l’éditeur de code (dans un Codespace, il est déjà là).',
          'Trouvez le fichier ateliers/1-discussion.js et lisez les commentaires en haut.',
          'Faites une recette ci-dessous, enregistrez, rechargez la page : ça marche ?',
          'Cassez quelque chose exprès (une virgule en moins), rechargez, lisez le message d’erreur, réparez.',
          'Lancez exemples/2-agent-minimal.mjs dans le terminal et lisez-le : c’est tout l’atelier 5, sans l’interface.',
        ],
        retenir: [
          'Après un changement dans ateliers/ ou public/ : enregistrez, puis rechargez la page. C’est tout.',
          'Après un changement dans serveur.js : arrêtez le serveur (Ctrl + C) et relancez npm start.',
          'La clé ne va jamais dans un fichier du code : seulement dans le labo, ou dans le fichier .env (que Git ignore).',
        ],
      }),

      // 1. L'éditeur
      h(
        'div',
        { class: 'grille2' },
        h(
          'div',
          { class: 'carte colonne' },
          h('p', { class: 'surtitre' }, 'Vous êtes dans un Codespace'),
          h('h3', {}, 'L’éditeur est déjà ouvert'),
          h(
            'ul',
            { class: 'a-retenir' },
            h('li', {}, 'À gauche, l’explorateur : la liste des fichiers. Cliquez pour ouvrir.'),
            h('li', {}, 'En bas, le terminal : le serveur du labo y tourne. Ouvrez un deuxième terminal avec le « + » pour taper vos commandes.'),
            h('li', {}, 'Le labo s’affiche dans un onglet du navigateur. Gardez les deux côte à côte.'),
            h('li', {}, 'Ctrl + S (ou Cmd + S sur Mac) enregistre. Puis rechargez l’onglet du labo.'),
          ),
        ),
        h(
          'div',
          { class: 'carte colonne' },
          h('p', { class: 'surtitre' }, 'Vous êtes sur votre ordinateur'),
          h('h3', {}, 'Installez un éditeur'),
          h(
            'ul',
            { class: 'a-retenir' },
            h('li', {}, 'Visual Studio Code est gratuit : code.visualstudio.com.'),
            h('li', {}, 'Menu Fichier → Ouvrir le dossier → le dossier du labo.'),
            h('li', {}, 'Menu Terminal → Nouveau terminal, puis npm start.'),
            h('li', {}, 'Le labo est sur http://localhost:3000.'),
          ),
        ),
      ),

      // 2. La carte du code
      h(
        'div',
        { class: 'carte colonne' },
        h('h3', {}, 'La carte du code'),
        h('p', { class: 'petit' }, 'Commencez par le haut de la liste : plus on descend, plus c’est technique.'),
        h(
          'div',
          { class: 'scroll-x' },
          h(
            'table',
            { class: 'tab' },
            h('thead', {}, h('tr', {}, h('th', {}, 'Fichier ou dossier'), h('th', {}, 'Ce qu’il fait'), h('th', {}, 'Niveau'))),
            h(
              'tbody',
              {},
              CARTE.map(([f, quoi, niveau]) =>
                h(
                  'tr',
                  {},
                  h('td', {}, h('span', { class: 'fichier' }, f)),
                  h('td', {}, quoi),
                  h('td', {}, h('span', { class: 'etiquette ' + { facile: 'vert', moyen: 'orange', avancé: 'rouge' }[niveau] }, niveau)),
                ),
              ),
            ),
          ),
        ),
      ),

      // 3. Les recettes
      h('h2', { style: { marginTop: '10px' } }, 'Sept recettes'),
      h(
        'div',
        { class: 'grille2' },
        RECETTES.map((r, i) =>
          h(
            'div',
            { class: 'carte colonne' },
            h('p', { class: 'surtitre' }, `Recette ${i + 1}`),
            h('h3', {}, r.titre),
            h('p', { class: 'petit' }, 'Fichier : ', h('span', { class: 'fichier' }, r.fichier)),
            h('ol', { class: 'etapes' }, r.etapes.map((e) => h('li', {}, e))),
            r.code && h('pre', { class: 'boite code' }, r.code),
          ),
        ),
      ),

      // 4. Quand ça casse
      h(
        'div',
        { class: 'carte colonne' },
        h('h3', {}, 'Quand ça casse'),
        h(
          'div',
          { class: 'grille3' },
          h('div', { class: 'boite' }, h('b', {}, 'La page affiche une erreur'), h('p', { class: 'petit' }, 'Souvent une virgule, un guillemet ou une accolade oubliés dans le fichier modifié. Le message dit le fichier et parfois la ligne. La console (F12) en dit plus.')),
          h('div', { class: 'boite' }, h('b', {}, 'Le labo ne répond plus'), h('p', { class: 'petit' }, 'Regardez le terminal : le serveur s’est peut-être arrêté. Relancez npm start.')),
          h('div', { class: 'boite' }, h('b', {}, 'Je veux revenir en arrière'), h('p', { class: 'petit' }, 'Dans l’éditeur, onglet « Source Control » (l’icône des branches) : clic droit sur le fichier → « Discard Changes ». Le fichier revient à son état d’origine.')),
        ),
      ),

      // 5. Sans le labo
      h(
        'div',
        { class: 'carte sombre colonne' },
        h('h3', {}, 'Le même appel, sans le labo'),
        h(
          'p',
          { class: 'petit', style: { color: '#b8afa5' } },
          'Dans le terminal, ces deux programmes font ce que fait le labo, sans interface. Ils lisent la clé dans le fichier .env (copiez .env.exemple en .env et collez-y la clé).',
        ),
        h('pre', { class: 'boite code' }, 'node exemples/1-premier-appel.mjs "Bonjour, tu es qui ?"\nnode exemples/2-agent-minimal.mjs'),
        h('p', { class: 'petit', style: { color: '#b8afa5' } }, 'Ou, en une commande, avec curl (la clé dans la variable OPENAI_API_KEY) :'),
        h(
          'pre',
          { class: 'boite code' },
          `curl https://api.openai.com/v1/responses \\
  -H "Authorization: Bearer $OPENAI_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"model": "gpt-6-luna", "input": "Bonjour"}'`,
        ),
      ),

      // 6. Garder ses changements
      h(
        'div',
        { class: 'carte colonne' },
        h('h3', {}, 'Garder vos changements'),
        h(
          'p',
          { class: 'petit' },
          'Le dépôt de l’enseignant est en lecture pour vous : vous ne pouvez pas y écrire. Pour garder votre version, il vous faut votre propre copie, un « fork ».',
        ),
        h(
          'ol',
          { class: 'etapes' },
          h('li', {}, 'Dans l’éditeur, onglet « Source Control » : écrivez un message (« Ajout de l’outil météo »), puis « Commit ». Votre changement est enregistré, avec son message.'),
          h('li', {}, 'Cliquez sur « Sync » ou « Publish ». GitHub vous propose de créer un fork : acceptez. Vos commits partent sur votre copie, dans votre compte GitHub.'),
          h('li', {}, 'Vérifiez sur github.com : votre compte a maintenant un dépôt plateforme-test-api-ai, avec votre commit.'),
        ),
        h('p', { class: 'discret petit' }, 'Avant chaque commit, vérifiez la liste des fichiers : jamais le fichier .env, jamais une clé.'),
      ),
    ),
  )
}
