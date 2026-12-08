// ---------------------------------------------------------------------------
// Atelier 3 · Décider
//
// Ici, on ne demande pas au modèle d'écrire. On lui pose des questions fermées
// sur un texte, et il rend, pour chaque réponse possible, une PROBABILITÉ.
// On utilise pour ça l'API « Decisions » d'OpenAI (POST /v1/decisions).
//
// Trois sortes de questions :
//   - predicate : oui ou non             → une probabilité entre 0 et 1
//   - choice    : une option dans une liste → la probabilité de chaque option
//   - score     : un niveau sur une échelle → la probabilité de chaque niveau
//
// À modifier : les questions et les e-mails ci-dessous.
// ---------------------------------------------------------------------------

export const QUESTIONS = [
  {
    type: 'predicate',
    name: 'mecontent',
    instructions: 'Le client est-il mécontent ?',
  },
  {
    type: 'choice',
    name: 'service',
    instructions: 'À quel service du garage faut-il transmettre cet e-mail ?',
    choices: [
      { value: 'facturation', description: 'facture, paiement, rappel, avoir' },
      { value: 'atelier', description: 'rendez-vous, réparation, entretien, pneus' },
      { value: 'vente', description: 'achat ou reprise d’un véhicule, devis' },
      { value: 'reclamation', description: 'plainte sur un travail déjà fait' },
      { value: 'autre', description: 'tout le reste, y compris la publicité' },
    ],
  },
  {
    type: 'score',
    name: 'urgence',
    instructions: 'Quelle est l’urgence de cet e-mail ?',
    levels: [
      { label: 'basse', description: 'peut attendre la semaine prochaine' },
      { label: 'moyenne', description: 'à traiter dans les 48 heures' },
      { label: 'haute', description: 'aujourd’hui : véhicule immobilisé, échéance, risque de frais' },
    ],
  },
]

// En dessous de ce seuil de confiance, le programme ne décide pas seul :
// l'e-mail part dans la pile « un humain tranche ».
export const SEUIL_DEPART = 0.8

export const EMAILS = [
  {
    id: 1,
    de: 'Léa Martin',
    objet: 'Diagnostic facturé deux fois',
    texte:
      'Bonjour, ça fait la deuxième fois que vous me facturez le diagnostic alors qu’on m’avait dit qu’il était offert avec la réparation. ' +
      'Je dois payer avant vendredi sinon j’ai des frais. Merci de corriger rapidement. Léa Martin',
  },
  {
    id: 2,
    de: 'Paul Rochat',
    objet: 'Changement des pneus',
    texte: 'Bonjour, vous avez de la place jeudi ou vendredi pour passer aux pneus d’hiver ? Ma voiture est une Golf. Merci ! Paul',
  },
  {
    id: 3,
    de: 'Sandra Beney',
    objet: 'Bruit après la révision',
    texte:
      'Bonjour, j’ai récupéré ma voiture hier après la révision et depuis il y a un claquement à l’avant quand je freine. ' +
      'Avant ce n’était pas le cas. Je trouve ça un peu fort. Je peux la ramener quand ?',
  },
  {
    id: 4,
    de: 'Auto-Leasing Romand',
    objet: 'Offre de partenariat',
    texte: 'Madame, Monsieur, découvrez nos nouvelles conditions de leasing pour les garages indépendants. Contactez-nous pour une présentation.',
  },
  {
    id: 5,
    de: 'Marc Jaquier',
    objet: 'En panne sur l’autoroute',
    texte:
      'Je suis bloqué sur l’A12 à la sortie de Bulle, le moteur s’est coupé et ne redémarre plus. ' +
      'La dépanneuse peut me déposer chez vous dans une heure ? Répondez vite svp.',
  },
  {
    id: 6,
    de: 'Nathalie Pittet',
    objet: 'Reprise de ma Clio',
    texte: 'Bonjour, je pense changer de voiture au printemps. Vous reprenez les anciennes ? J’ai une Clio de 2017, 98 000 km.',
  },
  {
    id: 7,
    de: 'Fiduciaire Morel',
    objet: 'Facture n° 2026-1187',
    texte:
      'Bonjour, pour la comptabilité de notre client, pourriez-vous nous renvoyer une copie de la facture 2026-1187 avec le détail de la TVA ? Merci d’avance.',
  },
  {
    id: 8,
    de: 'Julien Favre',
    objet: 'Merci',
    texte: 'Juste un petit mot pour vous remercier, la voiture roule parfaitement depuis le changement d’embrayage. À bientôt !',
  },
  {
    id: 9,
    de: 'Claire Dupasquier',
    objet: 'Rappel ?',
    texte:
      'Bonjour, j’ai reçu un rappel de paiement mais je suis sûre d’avoir payé le mois dernier. Pouvez-vous vérifier ? ' +
      'Je ne veux pas de frais supplémentaires.',
  },
  {
    id: 10,
    de: 'Bernard Gex',
    objet: 'Question',
    texte: 'Bonjour, est-ce que c’est vous qui avez fait l’expertise de ma voiture ou c’était l’autre garage ? Je ne sais plus.',
  },
]
