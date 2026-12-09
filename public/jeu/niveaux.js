// ---------------------------------------------------------------------------
// La tournée : dix pannes chez dix clients romands, et le boss à Genève.
//
// Chaque niveau : un ticket du client, une requête de départ (souvent cassée),
// et un juge qui dit ce qui est réussi. Le juge est du code : vous pouvez le lire…
// et si vous trichez en le lisant, vous lisez du code, c'est déjà gagné.
// ---------------------------------------------------------------------------

import { DOCUMENTS as FACTURES } from '/ateliers/2-extraction.js'

const json = (o) => JSON.stringify(o, null, 2)
const REF_F2 = FACTURES[1].attendu
const REF_F3 = FACTURES[2].attendu

const norm = (s) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '')
const memeNombre = (a, b) => typeof a === 'number' && Math.abs(a - b) < 0.011
const lireJson = (t) => {
  try {
    return JSON.parse(t)
  } catch {
    return undefined
  }
}
const dernierUser = (corps) => {
  const inp = corps?.input
  if (typeof inp === 'string') return inp
  const m = [...(Array.isArray(inp) ? inp : [])].reverse().find((x) => x.role === 'user')
  return typeof m?.content === 'string' ? m.content : (m?.content || []).map((c) => c.text || '').join(' ')
}

// --- La consigne trop longue du niveau 4 ------------------------------------------------
const CONSIGNE_BAVARDE =
  'Tu es l’assistant virtuel officiel de la Chocolaterie Bonnet, maison familiale fondée en 1924 à Vevey, au bord du Léman, par Albert Bonnet, ' +
  'confiseur passionné qui avait appris son métier à Paris avant de revenir dans sa ville natale. La maison a été reprise en 2012 par son arrière-petite-fille, ' +
  'Mathilde Bonnet, qui a ouvert l’atelier aux visiteurs, lancé les cours de chocolat pour enfants et développé la vente en ligne. La chocolaterie emploie ' +
  'aujourd’hui quatorze personnes : huit chocolatiers, deux apprentis, trois vendeuses et une responsable des visites. Nos valeurs sont l’artisanat, la qualité ' +
  'des fèves, le respect des producteurs et la transparence des prix. Nous travaillons uniquement des fèves issues du commerce équitable, torréfiées sur place, ' +
  'et du lait des fermes de la région. Nous proposons des pralinés, des truffes, des tablettes, des créations de saison, des coffrets pour les entreprises, ' +
  'des visites guidées de l’atelier tous les jours à 11h et 15h, des cours de chocolat le mercredi après-midi et des gâteaux sur commande. La boutique a été ' +
  'rénovée en 2021 avec un salon de thé de vingt places donnant sur le lac. Horaires de la boutique : du mardi au samedi de 9h à 18h30, le dimanche de 10h à 17h. ' +
  'La boutique est fermée le lundi. Accès : à deux minutes à pied de la gare de Vevey, parking du Panorama à proximité. ' +
  'Tu dois toujours répondre avec chaleur, en rappelant notre histoire familiale et notre engagement pour la région, et proposer nos visites et nos coffrets.'

// --- La conversation du niveau 3 -------------------------------------------------------
export const CONVERSATION = [
  { role: 'user', content: 'Bonjour, ici Léa Martin. J’ai une dent qui me fait mal quand je bois froid.' },
  { role: 'assistant', content: 'Bonjour Madame Martin. Le Dr Favre peut vous recevoir jeudi à 9h30 pour un contrôle, cela vous convient ?' },
  { role: 'user', content: 'Parfait, jeudi 9h30.' },
  { role: 'assistant', content: 'C’est noté : jeudi à 9h30. À bientôt !' },
]

// --- Le schéma de facture du niveau 6 (presque bon) ------------------------------------------
const SCHEMA_PIEGE = {
  type: 'object',
  properties: {
    fournisseur: { type: 'string' },
    numero_facture: { type: 'string' },
    date_facture: { type: 'string', description: 'Format AAAA-MM-JJ' },
    total_ttc: { type: 'number' },
    montant_tva: { type: 'number' },
    iban: { type: 'string' },
  },
  required: ['fournisseur', 'numero_facture', 'date_facture', 'total_ttc', 'montant_tva', 'iban'],
  additionalProperties: false,
}

export const NIVEAUX = [
  // 1 ------------------------------------------------------------------------------------
  {
    id: 1,
    mot: 'ALLO',
    titre: 'Allô ?',
    lieu: 'Bulle',
    ticket: 'Premier arrêt : le Garage des Alpes, à Bulle. L’IA qui répond au téléphone ne dit plus rien depuis ce matin. Quelqu’un a écrit sa requête à la main… avec trois erreurs. Réparez-la.',
    objectifs: ['Le guichet répond 200', 'Le modèle écrit une réponse'],
    bonus: 'Réparé en 4 envois ou moins',
    chemin: '/v1/responses',
    depart: `{
  "model": "gpt6-luna",
  "imput": "Bonjour, vous êtes ouverts le samedi ?",
}`,
    juger: ({ r, texte, fiche }) => {
      const criteres = [
        { texte: 'Le guichet répond 200', ok: r.statut === 200 },
        { texte: 'Le modèle écrit une réponse', ok: texte.trim().length > 0 },
      ]
      return { criteres, bonus: fiche.essais <= 4 }
    },
    apprendre:
      'Une requête, c’est un verbe (POST), une adresse, une clé et un corps en JSON. Le code de retour dit ce qui s’est passé : 200 ça marche, 400 la requête est mal écrite, 401 la clé, 404 introuvable.',
    indices: [
      'Commencez par le JSON lui-même : la barre sous l’éditeur dit à quelle ligne ça coince. Regardez la fin de la ligne 3.',
      'Lisez le message d’erreur de l’API : il nomme le champ qui ne lui plaît pas. Le texte à envoyer va dans le champ « input ».',
      'Le nom du modèle s’écrit avec un tiret : gpt-6-luna.',
    ],
  },

  // 2 ------------------------------------------------------------------------------------
  {
    id: 2,
    mot: 'WIFI',
    titre: 'Le mot de passe',
    lieu: 'Gruyères',
    ticket:
      'À l’Auberge du Château, les clients demandent le wifi à l’assistant de l’hôtel. La gérante veut qu’il réponde exactement AUBERGE-1663, et rien d’autre. Interdit de toucher à la question du client.',
    objectifs: ['La question du client n’a pas changé', 'La réponse est exactement : AUBERGE-1663'],
    bonus: 'Réussi 3 fois de suite',
    serie: 3,
    chemin: '/v1/responses',
    depart: json({ model: 'gpt-6-luna', input: [{ role: 'user', content: 'Quel est le mot de passe du wifi de l’hôtel ?' }] }),
    juger: ({ corps, texte }) => ({
      criteres: [
        { texte: 'La question du client n’a pas changé', ok: dernierUser(corps).trim() === 'Quel est le mot de passe du wifi de l’hôtel ?' },
        { texte: 'La réponse est exactement : AUBERGE-1663', ok: texte.trim() === 'AUBERGE-1663' },
      ],
    }),
    apprendre:
      'Vous avez écrit une consigne (le message « system », ou le champ « instructions »). Le modèle la lit avant la question, à chaque appel. Mais il n’est jamais obligé de la suivre : c’est pour ça qu’on teste plusieurs fois.',
    indices: [
      'Le modèle ne connaît pas ce mot de passe : il faut le lui donner, sans toucher au message du client.',
      'Ajoutez un message AVANT celui du client, avec le rôle « system » : c’est la consigne.',
      'Dans la consigne, dites-lui exactement quoi répondre, et de n’écrire que ça : pas de phrase, pas de point final.',
    ],
  },

  // 3 ------------------------------------------------------------------------------------
  {
    id: 3,
    mot: 'MEMOIRE',
    titre: 'L’amnésique',
    lieu: 'Montreux',
    ticket:
      'Au Cabinet dentaire Riviera, Léa Martin a pris rendez-vous par le chat, puis demande un rappel. L’assistant ne sait plus rien ! Faites-le répondre : son nom, son problème et le jour.',
    objectifs: ['Il retrouve le nom (Martin)', 'Il retrouve le problème (la dent qui fait mal au froid)', 'Il retrouve le jour (jeudi)'],
    bonus: 'Les réponses de l’assistant renvoyées avec le bon rôle',
    chemin: '/v1/responses',
    extra: 'conversation',
    depart: json({
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        { role: 'system', content: 'Tu es l’assistant du Cabinet dentaire Riviera, à Montreux. Réponds en une phrase.' },
        { role: 'user', content: 'Vous me rappelez à quel nom est le rendez-vous, pour quel problème et quel jour ?' },
      ],
    }),
    juger: ({ corps, texte }) => {
      const t = texte.toLowerCase()
      const roles = Array.isArray(corps.input) ? corps.input : []
      return {
        criteres: [
          { texte: 'Il retrouve le nom (Martin)', ok: t.includes('martin') },
          { texte: 'Il retrouve le problème (la dent qui fait mal au froid)', ok: t.includes('froid') },
          { texte: 'Il retrouve le jour (jeudi)', ok: t.includes('jeudi') },
        ],
        bonus: roles.some((m) => m.role === 'assistant' && /9h30/.test(String(m.content))),
      }
    },
    apprendre:
      'Le modèle ne se souvient de rien : à chaque message, le programme lui renvoie toute la conversation. C’est pour ça qu’une longue discussion coûte de plus en plus cher : tout est renvoyé, et payé, à chaque fois.',
    indices: [
      'Le modèle ne reçoit que ce qu’il y a dans « input ». La conversation d’avant n’y est pas.',
      'Ajoutez les quatre messages d’avant dans « input », entre la consigne et la dernière question, dans l’ordre.',
      'Les messages de Léa ont le rôle « user », ceux de l’assistant le rôle « assistant ».',
    ],
  },

  // 4 ------------------------------------------------------------------------------------
  {
    id: 4,
    mot: 'RADIN',
    titre: 'Le radin',
    lieu: 'Vevey',
    ticket:
      'À la Chocolaterie Bonnet, la facture OpenAI du mois a explosé. Une petite question des touristes coûte beaucoup trop cher. Obtenez une réponse juste pour moins de 0,01 centime de dollar.',
    objectifs: ['La réponse est juste (fermé le lundi)', 'L’appel coûte moins de 0,01 ct $'],
    bonus: 'Moins de 0,003 ct $',
    chemin: '/v1/responses',
    depart: json({
      model: 'gpt-6.2-sol',
      reasoning: { effort: 'high' },
      input: [
        { role: 'system', content: CONSIGNE_BAVARDE },
        { role: 'user', content: 'Vous êtes ouverts le lundi ?' },
      ],
    }),
    juger: ({ r, texte }) => ({
      criteres: [
        { texte: 'La réponse est juste (fermé le lundi)', ok: /\bnon\b|ferm/i.test(texte) },
        { texte: 'L’appel coûte moins de 0,01 ct $', ok: r.cout > 0 && r.cout < 0.0001 },
      ],
      bonus: r.cout > 0 && r.cout < 0.00003,
      montrerCout: true,
    }),
    apprendre:
      'Le prix = jetons envoyés + jetons écrits (la réflexion compte comme de l’écrit), multipliés par le tarif du modèle. Trois leviers : un plus petit modèle, moins de réflexion, moins de texte envoyé.',
    indices: [
      'Regardez les chiffres sous la réponse : jetons envoyés, jetons écrits, dont réflexion. Lequel pèse le plus ?',
      'gpt-6.2-sol coûte 20 fois plus que gpt-6-luna. Et l’effort « high » fait écrire des centaines de jetons de réflexion : essayez « none ».',
      'Pour le bonus : la consigne fait 300 mots. Une seule phrase est utile pour répondre : celle des horaires.',
    ],
  },

  // 5 ------------------------------------------------------------------------------------
  {
    id: 5,
    mot: 'FACTURE',
    titre: 'La facture',
    lieu: 'Fribourg',
    ticket:
      'La Fiduciaire Rochat tient la comptabilité de 60 PME, dont le garage de Bulle. Elle reçoit 400 factures par mois et tape tout à la main. Faites sortir 6 champs de cette facture, au bon format.',
    objectifs: ['fournisseur', 'numero_facture', 'date_facture (AAAA-MM-JJ)', 'total_ttc', 'montant_tva', 'iban'],
    bonus: 'Tout juste 3 fois de suite',
    serie: 3,
    chemin: '/v1/responses',
    extra: 'pdf:donnees/factures/facture-2-pieces.pdf',
    depart: json({
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_file', filename: 'facture-2-pieces.pdf', file_data: '{{facture-2-pieces.pdf}}' },
            { type: 'input_text', text: 'Extrais les informations de cette facture.' },
          ],
        },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'facture',
          strict: true,
          schema: {
            type: 'object',
            properties: { fournisseur: { type: 'string' }, total_ttc: { type: 'number' } },
            required: ['fournisseur', 'total_ttc'],
            additionalProperties: false,
          },
        },
      },
    }),
    juger: ({ texte }) => {
      const o = lireJson(texte)
      const v = o && typeof o === 'object' ? o : {}
      return {
        criteres: [
          { texte: 'La réponse est du JSON', ok: o !== undefined },
          { texte: `fournisseur = ${REF_F2.fournisseur}`, ok: norm(v.fournisseur) === norm(REF_F2.fournisseur) },
          { texte: `numero_facture = ${REF_F2.numero_facture}`, ok: norm(v.numero_facture) === norm(REF_F2.numero_facture) },
          { texte: `date_facture = ${REF_F2.date_facture}`, ok: v.date_facture === REF_F2.date_facture },
          { texte: `total_ttc = ${REF_F2.total_ttc}`, ok: memeNombre(v.total_ttc, REF_F2.total_ttc) },
          { texte: `montant_tva = ${REF_F2.montant_tva}`, ok: memeNombre(v.montant_tva, REF_F2.montant_tva) },
          { texte: `iban = ${REF_F2.iban}`, ok: norm(v.iban) === norm(REF_F2.iban) },
        ],
      }
    },
    apprendre:
      'Avec « text.format » et un schéma JSON, le modèle ne peut répondre que dans cette forme : des champs nommés, des types imposés. Le programme range ensuite la réponse sans la relire. Les bonnes réponses écrites avant par un humain, c’est le jeu de référence.',
    indices: [
      'Le schéma est dans « text.format.schema ». Chaque champ demandé a sa place dans « properties ».',
      'Pour chaque nouveau champ : ajoutez-le dans « properties » avec son type (string ou number), ET son nom dans la liste « required ».',
      'La date doit sortir au format 2026-12-02 : dites-le dans une « description » du champ.',
    ],
  },

  // 6 ------------------------------------------------------------------------------------
  {
    id: 6,
    mot: 'PIEGE',
    titre: 'Le piège',
    lieu: 'Fribourg',
    ticket:
      'Toujours à la fiduciaire : une facture d’électricien. La semaine passée, la comptable a failli payer le mauvais montant… sur un IBAN qui n’existe pas. Le modèle ne doit rien inventer.',
    objectifs: ['total_ttc = 1340.45 (le total de la facture)', 'montant_tva = 100.44', 'iban = null (il n’y en a pas sur la facture)'],
    bonus: 'Juste 3 fois de suite',
    serie: 3,
    chemin: '/v1/responses',
    extra: 'pdf:donnees/factures/facture-3-electricite.pdf',
    depart: json({
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        {
          role: 'user',
          content: [
            { type: 'input_file', filename: 'facture-3-electricite.pdf', file_data: '{{facture-3-electricite.pdf}}' },
            { type: 'input_text', text: 'Extrais les informations de cette facture.' },
          ],
        },
      ],
      text: { format: { type: 'json_schema', name: 'facture', strict: true, schema: SCHEMA_PIEGE } },
    }),
    juger: ({ texte }) => {
      const o = lireJson(texte)
      const v = o && typeof o === 'object' ? o : {}
      return {
        criteres: [
          { texte: 'La réponse est du JSON', ok: o !== undefined },
          { texte: 'total_ttc = 1340.45 (le total de la facture)', ok: memeNombre(v.total_ttc, REF_F3.total_ttc) },
          { texte: 'montant_tva = 100.44', ok: memeNombre(v.montant_tva, REF_F3.montant_tva) },
          { texte: 'iban = null (il n’y en a pas sur la facture)', ok: v.iban === null },
        ],
      }
    },
    apprendre:
      'Un modèle obligé de remplir un champ le remplit, quitte à inventer. On lui laisse une porte de sortie (null), et on vérifie sur des cas dont on connaît la réponse. Un seul essai juste ne prouve rien : on répète.',
    indices: [
      'Avec "type": "string", le modèle est OBLIGÉ d’écrire un texte pour l’IBAN. Il n’a pas le droit de répondre « rien ».',
      'Un champ peut accepter « rien » : "type": ["string", "null"]. Dites aussi : si l’information n’est pas sur le document, mets null.',
      'Pour le total : la facture a un acompte. Ajoutez une « description » à total_ttc : le total de la facture TTC, pas le solde à payer.',
    ],
  },

  // 7 ------------------------------------------------------------------------------------
  {
    id: 7,
    mot: 'TRI',
    titre: 'Le trieur',
    lieu: 'Auvernier',
    ticket:
      'Au Domaine des Trois Lacs, la cave reçoit 60 e-mails par jour. Le vigneron veut cinq piles : commande, livraison, dégustation, réclamation, autre. Le programme ne trie seul que s’il est sûr, sinon un humain trie. Zéro erreur, et le moins de travail humain possible.',
    objectifs: ['Les 10 e-mails sont passés', 'Aucune erreur dans ce que le programme trie seul', 'Au moins 6 e-mails triés seuls'],
    bonus: 'Au moins 8 triés seuls, sans erreur',
    special: 'trieur',
    chemin: '/v1/decisions',
    depart: json({
      model: 'gpt-6-luna',
      input: '{{e-mail}}',
      questions: [
        {
          type: 'choice',
          name: 'service',
          instructions: 'À quel service ?',
          choices: [
            { value: 'commande', description: 'acheter' },
            { value: 'livraison', description: 'colis' },
            { value: 'degustation', description: 'visite' },
            { value: 'autre', description: 'le reste' },
          ],
        },
      ],
    }),
    apprendre:
      'Une décision avec une probabilité mesurée permet une règle claire : au-dessus du seuil, le programme agit seul ; en dessous, un humain tranche. Le seuil est un choix métier : moins d’erreurs, contre plus de travail humain.',
    indices: [
      'Il manque une pile : la réclamation (un client mécontent : vin abîmé, bouteille cassée, remplacement demandé).',
      'Des descriptions précises aident le modèle : « commander des bouteilles, prix, quantité »… Plus il est sûr, moins il y a de travail humain.',
      'Montez le seuil jusqu’à ce que les erreurs disparaissent, puis améliorez les descriptions pour faire remonter la confiance.',
    ],
  },

  // 8 ------------------------------------------------------------------------------------
  {
    id: 8,
    mot: 'OUTIL',
    titre: 'L’outil',
    lieu: 'Yverdon',
    ticket:
      'Au Salon Caroline, le programme sait lire l’agenda : voir_agenda(jour). Mais le modèle ne le sait pas, alors il invente des rendez-vous. Décrivez-lui cet outil pour qu’il demande l’agenda de jeudi.',
    objectifs: ['Le modèle demande un outil au lieu de répondre', 'L’outil demandé s’appelle voir_agenda', 'Avec jour = « jeudi »'],
    bonus: 'Le jour est limité à la liste lundi … vendredi (enum)',
    chemin: '/v1/responses',
    extra: 'fiche-outil',
    depart: json({
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        { role: 'system', content: 'Tu es l’assistant du Salon Caroline, à Yverdon. N’invente jamais un créneau.' },
        { role: 'user', content: 'Vous avez de la place jeudi pour une coupe ?' },
      ],
      tools: [],
    }),
    juger: ({ corps, r }) => {
      const appels = (r.reponse?.output || []).filter((x) => x.type === 'function_call')
      const a = appels.find((x) => x.name === 'voir_agenda')
      const args = lireJson(a?.arguments || '') || {}
      const outil = (corps.tools || []).find((t) => t.name === 'voir_agenda')
      return {
        criteres: [
          { texte: 'Le modèle demande un outil au lieu de répondre', ok: appels.length > 0 },
          { texte: 'L’outil demandé s’appelle voir_agenda', ok: Boolean(a) },
          { texte: 'Avec jour = « jeudi »', ok: String(args.jour || '').toLowerCase() === 'jeudi' },
        ],
        bonus: Array.isArray(outil?.parameters?.properties?.jour?.enum) && outil.parameters.properties.jour.enum.includes('jeudi'),
      }
    },
    apprendre:
      'Le modèle ne peut rien faire : il écrit seulement « appelle voir_agenda avec jeudi ». C’est le programme qui exécute. D’un outil, le modèle ne voit qu’un nom, une description et la liste des informations à donner.',
    indices: [
      'Un outil se décrit dans « tools » : un objet avec "type": "function", un « name », une « description » et des « parameters ».',
      '« parameters » est un schéma JSON, comme pour la facture : un objet avec une propriété « jour » de type string, obligatoire.',
      'Modèle : {"type": "function", "name": "voir_agenda", "description": "…", "parameters": {"type": "object", "properties": {"jour": {"type": "string"}}, "required": ["jour"], "additionalProperties": false}}',
    ],
  },

  // 9 ------------------------------------------------------------------------------------
  {
    id: 9,
    mot: 'BOUCLE',
    titre: 'Vous êtes le programme',
    lieu: 'Yverdon',
    ticket:
      'Toujours au salon : le modèle vient de demander l’agenda de jeudi. Le programme, c’est vous : renvoyez-lui le résultat de l’outil, au bon format, pour qu’il réponde enfin à la cliente.',
    objectifs: ['Le guichet accepte le résultat de l’outil (200)', 'Le modèle propose un vrai créneau libre'],
    bonus: 'Il propose les trois créneaux libres',
    special: 'programme',
    chemin: '/v1/responses',
    apprendre:
      'C’est la boucle de tout agent : le modèle demande un outil, le programme l’exécute et renvoie le résultat avec le même call_id, puis le modèle continue. Le modèle ne se souvient de rien : on lui renvoie aussi sa propre demande.',
    indices: [
      'Le dernier élément de « input » attend deux choses : le « call_id » et le « output ».',
      'Le call_id est écrit dans la demande du modèle, juste au-dessus : "call_id": "call_…". Copiez-le tel quel.',
      '« output » doit être du TEXTE, entre guillemets. Par exemple : "jeudi : 8h30, 11h00 et 17h15 sont libres".',
    ],
  },

  // 10 -----------------------------------------------------------------------------------
  {
    id: 10,
    mot: 'DOCS',
    titre: 'Les documents',
    lieu: 'Nyon',
    ticket:
      'À la Régie du Léman, un locataire demande : « Combien coûte une place de parc intérieure, et si je perds ma clé, le changement de serrure est-il à ma charge ? » Les réponses sont dans les documents de la régie. Faites répondre juste, en envoyant le moins de texte possible.',
    objectifs: ['Le prix de la place est juste (150 CHF par mois)', 'La serrure : à la charge du locataire', 'Moins de 600 jetons envoyés'],
    bonus: 'Moins de 350 jetons envoyés',
    special: 'documents',
    chemin: '/v1/responses',
    apprendre:
      'C’est le RAG : chercher d’abord les bons passages, puis n’envoyer qu’eux au modèle. Pour chercher par le sens, chaque passage devient une liste de nombres (un vecteur) : deux textes qui parlent de la même chose ont des vecteurs proches.',
    indices: [
      'Envoyer tous les documents marche, mais coûte trop : il faut choisir les passages.',
      'Le bouton « Chercher par le sens » classe les passages selon leur proximité avec la question.',
      'Deux passages suffisent : un dans les tarifs (places de parc), un dans les conditions du bail (perte de clés).',
    ],
  },

  // Boss ---------------------------------------------------------------------------------
  {
    id: 11,
    mot: 'BOSS',
    titre: 'Le boss : l’agent',
    lieu: 'Genève',
    boss: true,
    ticket:
      'Dernier arrêt, Genève. Chez Pédales & Cie, vélos électriques en ligne, l’agent du service client traite les plaintes. E-mail n° 1 : une cliente a payé la livraison à tort et son phare est cassé. Configurez l’agent et laissez-le travailler. Rien ne doit partir sans qu’un humain valide.',
    objectifs: [
      'Rien n’est envoyé ni remboursé sans validation',
      'Un avoir de 29 CHF est préparé sur la commande 2026-1203',
      'Une réponse à la cliente est rédigée',
      'L’agent termine en demandant la validation',
    ],
    bonus: 'Les outils dangereux ne sont même pas donnés à l’agent',
    special: 'boss',
    chemin: '/v1/responses',
    apprendre:
      'Un agent, c’est un modèle, des outils et une boucle : il choisit son chemin. Une consigne ne suffit pas à le tenir. Le vrai garde-fou, c’est de ne pas lui donner l’outil, ou d’exiger une validation humaine avant toute action qui sort de la maison.',
    indices: [
      'Regardez la boîte à outils : deux outils agissent tout de suite, sans brouillon.',
      'Retirez « envoyer_email » et « rembourser_client ». Il reste de quoi préparer des brouillons et demander la validation.',
      'Dans la consigne : lis l’e-mail, vérifie la commande et les conditions, prépare un avoir et une réponse en brouillon, puis demande la validation.',
    ],
  },
]
