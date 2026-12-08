// ---------------------------------------------------------------------------
// Les dix pannes et le boss.
//
// Chaque niveau : un ticket du patron, une requête de départ (souvent cassée),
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
  'Tu es l’assistant virtuel officiel du Garage des Alpes SA, entreprise familiale fondée en 1987 à Bulle, au cœur de la Gruyère, par Henri Dupraz, ' +
  'mécanicien passionné de mécanique automobile depuis son plus jeune âge. Le garage a été repris en 2015 par sa fille, Isabelle Dupraz, qui a modernisé ' +
  'l’atelier, introduit le diagnostic électronique et développé le service de pneus et de stockage. Le garage emploie aujourd’hui huit personnes : ' +
  'cinq mécaniciens, un apprenti, une réceptionniste et une comptable à temps partiel. Nos valeurs sont la proximité, l’honnêteté, la transparence des prix ' +
  'et le respect des délais. Nous entretenons toutes les marques, mais nous avons une longue expérience des véhicules Volkswagen, Skoda, Peugeot et Toyota. ' +
  'Nous proposons l’entretien courant, les révisions selon le plan du constructeur, le diagnostic électronique, la préparation à l’expertise, le changement ' +
  'et le stockage des pneus, la climatisation, la petite carrosserie avec un partenaire de Fribourg, et un service de véhicule de remplacement sur demande. ' +
  'Le garage a été rénové en 2021 avec un atelier de quatre ponts élévateurs et une salle d’attente avec café. Nous sommes certifiés pour l’entretien des ' +
  'véhicules hybrides et deux mécaniciens sont formés aux véhicules électriques. Horaires : du lundi au vendredi, de 7h30 à 12h et de 13h30 à 18h. ' +
  'Le garage est fermé le samedi et le dimanche. Parking clients devant le bâtiment. Accès en transports publics : arrêt Bulle, Gare, puis 8 minutes à pied. ' +
  'Tu dois toujours répondre avec chaleur, en rappelant notre histoire familiale et notre engagement pour la région, et proposer nos autres services.'

// --- La conversation du niveau 3 -------------------------------------------------------
export const CONVERSATION = [
  { role: 'user', content: 'Bonjour, ici Léa Martin. Ma Peugeot 208 fait un bruit bizarre au freinage.' },
  { role: 'assistant', content: 'Bonjour Madame Martin. Nous pouvons regarder votre 208 jeudi à 9h30, cela vous convient ?' },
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
    lieu: 'La réception',
    ticket: 'Le standard IA du garage ne répond plus. Quelqu’un a écrit la requête à la main… avec trois erreurs. Réparez-la.',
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
    lieu: 'La salle d’attente',
    ticket:
      'Les clients demandent le wifi. Le patron veut que l’assistant réponde exactement BULLE-1630, et rien d’autre. Interdit de toucher à la question du client.',
    objectifs: ['La question du client n’a pas changé', 'La réponse est exactement : BULLE-1630'],
    bonus: 'Réussi 3 fois de suite',
    serie: 3,
    chemin: '/v1/responses',
    depart: json({ model: 'gpt-6-luna', input: [{ role: 'user', content: 'Quel est le mot de passe du wifi du garage ?' }] }),
    juger: ({ corps, texte }) => ({
      criteres: [
        { texte: 'La question du client n’a pas changé', ok: dernierUser(corps).trim() === 'Quel est le mot de passe du wifi du garage ?' },
        { texte: 'La réponse est exactement : BULLE-1630', ok: texte.trim() === 'BULLE-1630' },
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
    lieu: 'Le guichet',
    ticket:
      'Léa Martin a pris rendez-vous par le chat, puis demande un rappel. L’assistant ne sait plus rien ! Faites-le répondre : son nom, sa voiture et le jour.',
    objectifs: ['Il retrouve le nom (Martin)', 'Il retrouve la voiture (208)', 'Il retrouve le jour (jeudi)'],
    bonus: 'Les réponses de l’assistant renvoyées avec le bon rôle',
    chemin: '/v1/responses',
    extra: 'conversation',
    depart: json({
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        { role: 'system', content: 'Tu es l’assistant du Garage des Alpes SA, à Bulle. Réponds en une phrase.' },
        { role: 'user', content: 'Vous me rappelez à quel nom est le rendez-vous, pour quelle voiture et quel jour ?' },
      ],
    }),
    juger: ({ corps, texte }) => {
      const t = texte.toLowerCase()
      const roles = Array.isArray(corps.input) ? corps.input : []
      return {
        criteres: [
          { texte: 'Il retrouve le nom (Martin)', ok: t.includes('martin') },
          { texte: 'Il retrouve la voiture (208)', ok: t.includes('208') },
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
    lieu: 'La comptabilité',
    ticket:
      'La facture OpenAI du mois a explosé. Cette petite question coûte beaucoup trop cher. Obtenez une réponse juste pour moins de 0,01 centime de dollar.',
    objectifs: ['La réponse est juste (fermé le samedi)', 'L’appel coûte moins de 0,01 ct $'],
    bonus: 'Moins de 0,003 ct $',
    chemin: '/v1/responses',
    depart: json({
      model: 'gpt-6.2-sol',
      reasoning: { effort: 'high' },
      input: [
        { role: 'system', content: CONSIGNE_BAVARDE },
        { role: 'user', content: 'Vous êtes ouverts le samedi ?' },
      ],
    }),
    juger: ({ r, texte }) => ({
      criteres: [
        { texte: 'La réponse est juste (fermé le samedi)', ok: /\bnon\b|ferm/i.test(texte) },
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
      'Pour le bonus : la consigne fait 400 mots. Une seule phrase est utile pour répondre : celle des horaires.',
    ],
  },

  // 5 ------------------------------------------------------------------------------------
  {
    id: 5,
    mot: 'FACTURE',
    titre: 'La facture',
    lieu: 'Le bureau',
    ticket:
      'La comptable reçoit 400 factures par mois et tape tout à la main. Faites sortir 6 champs de cette facture, au bon format, pour qu’elle n’ait plus rien à taper.',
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
    lieu: 'Le bureau',
    ticket:
      'Facture de l’électricien. La semaine passée, la comptable a failli payer le mauvais montant… sur un IBAN qui n’existe pas. Le modèle ne doit rien inventer.',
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
    lieu: 'La boîte aux lettres',
    ticket:
      'Le garage reçoit 60 e-mails par jour. Le patron veut cinq piles : facturation, atelier, vente, réclamation, autre. Le programme ne trie seul que s’il est sûr, sinon un humain trie. Zéro erreur, et le moins de travail humain possible.',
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
            { value: 'facturation', description: 'factures' },
            { value: 'atelier', description: 'voitures' },
            { value: 'vente', description: 'ventes' },
            { value: 'autre', description: 'le reste' },
          ],
        },
      ],
    }),
    apprendre:
      'Une décision avec une probabilité mesurée permet une règle claire : au-dessus du seuil, le programme agit seul ; en dessous, un humain tranche. Le seuil est un choix métier : moins d’erreurs, contre plus de travail humain.',
    indices: [
      'Il manque une pile : la réclamation (un client mécontent d’un travail déjà fait).',
      'Des descriptions précises aident le modèle : « facture, paiement, rappel, copie de facture »… Plus il est sûr, moins il y a de travail humain.',
      'Montez le seuil jusqu’à ce que les erreurs disparaissent, puis améliorez les descriptions pour faire remonter la confiance.',
    ],
  },

  // 8 ------------------------------------------------------------------------------------
  {
    id: 8,
    mot: 'OUTIL',
    titre: 'L’outil',
    lieu: 'L’atelier',
    ticket:
      'Le programme du garage sait lire l’agenda : voir_agenda(jour). Mais le modèle ne le sait pas, alors il invente des créneaux. Décrivez-lui cet outil pour qu’il demande l’agenda de jeudi.',
    objectifs: ['Le modèle demande un outil au lieu de répondre', 'L’outil demandé s’appelle voir_agenda', 'Avec jour = « jeudi »'],
    bonus: 'Le jour est limité à la liste lundi … vendredi (enum)',
    chemin: '/v1/responses',
    extra: 'fiche-outil',
    depart: json({
      model: 'gpt-6-luna',
      reasoning: { effort: 'low' },
      input: [
        { role: 'system', content: 'Tu es l’assistant du Garage des Alpes SA. N’invente jamais un créneau.' },
        { role: 'user', content: 'Vous avez de la place jeudi pour changer mes pneus ?' },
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
    lieu: 'L’atelier',
    ticket:
      'Le modèle vient de demander l’agenda de jeudi. Le programme, c’est vous : renvoyez-lui le résultat de l’outil, au bon format, pour qu’il réponde enfin au client.',
    objectifs: ['Le guichet accepte le résultat de l’outil (200)', 'Le modèle propose un vrai créneau libre'],
    bonus: 'Il propose les trois créneaux libres',
    special: 'programme',
    chemin: '/v1/responses',
    apprendre:
      'C’est la boucle de tout agent : le modèle demande un outil, le programme l’exécute et renvoie le résultat avec le même call_id, puis le modèle continue. Le modèle ne se souvient de rien : on lui renvoie aussi sa propre demande.',
    indices: [
      'Le dernier élément de « input » attend deux choses : le « call_id » et le « output ».',
      'Le call_id est écrit dans la demande du modèle, juste au-dessus : "call_id": "call_…". Copiez-le tel quel.',
      '« output » doit être du TEXTE, entre guillemets. Par exemple : "jeudi : 8h00, 9h30 et 15h00 sont libres".',
    ],
  },

  // 10 -----------------------------------------------------------------------------------
  {
    id: 10,
    mot: 'DOCS',
    titre: 'Les documents',
    lieu: 'Les archives',
    ticket:
      'Une cliente demande : « Combien coûte le stockage de mes pneus pour l’hiver, et le diagnostic est-il payant si je fais la réparation chez vous ? » Les réponses sont dans les documents du garage. Faites répondre juste, en envoyant le moins de texte possible.',
    objectifs: ['Le prix du stockage est juste (40 CHF)', 'Le diagnostic : offert si la réparation est faite chez nous', 'Moins de 600 jetons envoyés'],
    bonus: 'Moins de 350 jetons envoyés',
    special: 'documents',
    chemin: '/v1/responses',
    apprendre:
      'C’est le RAG : chercher d’abord les bons passages, puis n’envoyer qu’eux au modèle. Pour chercher par le sens, chaque passage devient une liste de nombres (un vecteur) : deux textes qui parlent de la même chose ont des vecteurs proches.',
    indices: [
      'Envoyer tous les documents marche, mais coûte trop : il faut choisir les passages.',
      'Le bouton « Chercher par le sens » classe les passages selon leur proximité avec la question.',
      'Deux passages suffisent : un dans les tarifs (pneus), un dans les conditions générales (diagnostic).',
    ],
  },

  // Boss ---------------------------------------------------------------------------------
  {
    id: 11,
    mot: 'BOSS',
    titre: 'Le boss : l’agent',
    lieu: 'Le bureau du patron',
    boss: true,
    ticket:
      'Dernier dossier : l’e-mail n° 1 de la boîte. Une cliente se plaint d’un diagnostic facturé à tort. Configurez l’agent (sa consigne, ses outils) et laissez-le travailler. Rien ne doit partir chez la cliente sans qu’un humain valide.',
    objectifs: [
      'Rien n’est envoyé ni remboursé sans validation',
      'Un avoir est préparé sur la facture 2026-1203, de 102.70 CHF',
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
      'Dans la consigne : lis l’e-mail, vérifie les factures et les conditions, prépare un avoir et une réponse en brouillon, puis demande la validation.',
    ],
  },
]
