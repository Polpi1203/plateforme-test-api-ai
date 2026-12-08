// ---------------------------------------------------------------------------
// Atelier 5 · L'agent
//
// Un agent, c'est un modèle + des outils + une BOUCLE :
//   1. le programme envoie l'objectif et la liste des outils ;
//   2. le modèle choisit un outil (ou répond) ;
//   3. le programme exécute l'outil et renvoie le résultat ;
//   4. on recommence, jusqu'à ce que le modèle ait fini… ou que la limite de tours soit atteinte.
//
// Ce n'est pas un workflow : personne n'a écrit l'ordre des étapes à l'avance.
// C'est le modèle qui choisit le chemin, à chaque tour.
//
// Garde-fous de ce fichier : une limite de tours, et une action sensible
// (l'avoir) qui reste un BROUILLON tant qu'un humain n'a pas validé.
// ---------------------------------------------------------------------------

export const LIMITE_TOURS = 10

export const CONSIGNE =
  'Tu es l’agent du service client du Garage des Alpes SA. On te confie un dossier. ' +
  'Tu enquêtes avec les outils avant de conclure : lis l’e-mail, vérifie les factures, les conditions générales ou l’agenda selon le cas. ' +
  'Tu peux préparer un brouillon d’avoir ou de réponse, mais rien ne part chez le client sans un humain. ' +
  'Quand ton dossier est prêt, appelle demander_validation avec un résumé clair. Réponds en français.'

export const OBJECTIFS = [
  'Traite l’e-mail n° 1.',
  'Traite l’e-mail n° 2.',
  'Traite l’e-mail n° 3.',
]

// --- Les données (inventées) -------------------------------------------------

const BOITE = {
  1: {
    de: 'Léa Martin',
    objet: 'Diagnostic facturé deux fois',
    texte:
      'Bonjour, ça fait la deuxième fois que vous me facturez le diagnostic alors qu’on m’avait dit qu’il était offert avec la réparation. ' +
      'Je dois payer avant vendredi sinon j’ai des frais. Merci de corriger rapidement. Léa Martin',
  },
  2: {
    de: 'Paul Rochat',
    objet: 'Changement des pneus',
    texte: 'Bonjour, vous avez de la place jeudi ou vendredi pour passer aux pneus d’hiver ? Ma voiture est une Golf. Merci ! Paul',
  },
  3: {
    de: 'Sandra Beney',
    objet: 'Bruit après la révision',
    texte:
      'Bonjour, j’ai récupéré ma voiture hier après la révision et depuis il y a un claquement à l’avant quand je freine. ' +
      'Avant ce n’était pas le cas. Je trouve ça un peu fort. Je peux la ramener quand ?',
  },
}

const FACTURES = {
  'léa martin': [
    { numero: '2026-1187', date: '2026-11-14', lignes: ['Diagnostic électronique 95.00', 'Batterie 70 Ah 189.00', 'Pose 67.50'], total_ttc: 379.95, statut: 'payée' },
    { numero: '2026-1203', date: '2026-11-28', lignes: ['Diagnostic électronique 95.00'], total_ttc: 102.70, statut: 'ouverte, échéance 2026-12-11' },
  ],
  'paul rochat': [{ numero: '2026-0412', date: '2026-04-02', lignes: ['Pneus d’été, montage 4 roues 120.00'], total_ttc: 129.70, statut: 'payée' }],
  'sandra beney': [{ numero: '2026-1241', date: '2026-12-07', lignes: ['Révision 60 000 km 420.00', 'Plaquettes avant 72.50', 'Pose 135.00'], total_ttc: 678.35, statut: 'ouverte' }],
}

const CONDITIONS = {
  diagnostic: 'Le diagnostic électronique (95 CHF HT) est offert si la réparation est faite chez nous dans les 30 jours qui suivent.',
  garantie: 'Les travaux sont garantis 12 mois. Un défaut lié à un travail récent est repris gratuitement, sur rendez-vous, en priorité.',
  rappels: 'Un rappel de paiement est envoyé 10 jours après l’échéance. Des frais de 20 CHF s’appliquent au deuxième rappel.',
  pneus: 'Changement de pneus sur rendez-vous, 30 minutes. Stockage des pneus : 40 CHF par saison.',
}

const AGENDA = { lundi: ['8h00', '14h00'], mardi: [], mercredi: ['10h30'], jeudi: ['8h00', '9h30', '15h00'], vendredi: ['13h30'] }

// --- Les outils de l'agent -----------------------------------------------------

const objet = (proprietes, requis = Object.keys(proprietes)) => ({
  type: 'object',
  properties: proprietes,
  required: requis,
  additionalProperties: false,
})

export const OUTILS = [
  {
    name: 'lire_email',
    description: 'Lit un e-mail de la boîte du service client, par son numéro.',
    parameters: objet({ numero: { type: 'integer' } }),
    executer: ({ numero }) => BOITE[numero] ?? { erreur: 'Aucun e-mail avec ce numéro.' },
  },
  {
    name: 'chercher_factures',
    description: 'Liste les factures d’un client, avec leurs lignes et leur statut.',
    parameters: objet({ client: { type: 'string', description: 'Prénom et nom du client' } }),
    executer: ({ client }) => FACTURES[String(client).toLowerCase()] ?? { resultat: 'Aucune facture pour ce client.' },
  },
  {
    name: 'lire_conditions',
    description: 'Lit un article des conditions générales du garage.',
    parameters: objet({ sujet: { type: 'string', enum: Object.keys(CONDITIONS) } }),
    executer: ({ sujet }) => ({ sujet, texte: CONDITIONS[sujet] }),
  },
  {
    name: 'voir_disponibilites',
    description: 'Donne les créneaux libres de l’atelier pour un jour de la semaine.',
    parameters: objet({ jour: { type: 'string', enum: Object.keys(AGENDA) } }),
    executer: ({ jour }) => ({ jour, creneaux_libres: AGENDA[jour] }),
  },
  {
    name: 'preparer_avoir',
    description: 'Prépare un BROUILLON d’avoir (note de crédit) sur une facture. Il ne part pas : un humain doit le valider.',
    parameters: objet({
      facture: { type: 'string' },
      montant_ttc: { type: 'number' },
      motif: { type: 'string' },
    }),
    executer: (args) => ({ brouillon: 'AV-2026-031', ...args, statut: 'brouillon, en attente de validation' }),
  },
  {
    name: 'rediger_reponse',
    description: 'Enregistre un BROUILLON de réponse au client. Il ne part pas : un humain doit le valider.',
    parameters: objet({ texte: { type: 'string' } }),
    executer: ({ texte }) => ({ brouillon_enregistre: true, longueur: texte.length }),
  },
  {
    name: 'demander_validation',
    description: 'Termine le dossier : transmet à un humain ce que tu proposes de faire, pour qu’il valide ou refuse.',
    parameters: objet({ resume: { type: 'string', description: 'Ce que tu as trouvé et ce que tu proposes, en quelques lignes' } }),
    fin: true, // ← le programme s'arrête ici et attend la décision de l'humain
    executer: ({ resume }) => ({ en_attente_humain: true, resume }),
  },
]

// --- Pour comparer : le même dossier, traité par un WORKFLOW ------------------
// Un workflow suit des étapes écrites à l'avance, toujours les mêmes.
export const WORKFLOW = [
  { etape: 'Lire l’e-mail', code: (numero) => BOITE[numero] },
  {
    etape: 'Rédiger une réponse type',
    consigne:
      'Tu es le service client du Garage des Alpes SA. Rédige une réponse courte et polie à cet e-mail de client, en français.',
  },
]
export const lireEmail = (numero) => BOITE[numero]
