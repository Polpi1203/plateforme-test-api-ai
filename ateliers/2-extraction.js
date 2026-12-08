// ---------------------------------------------------------------------------
// Atelier 2 · L'extraction d'un document
//
// On donne au modèle un document (PDF ou image) et la liste des champs à
// remplir. Grâce au « format imposé » (structured outputs), il ne peut répondre
// QUE par un objet JSON qui respecte cette liste : le programme peut alors
// ranger les valeurs directement dans un logiciel (compta, ERP…).
//
// À modifier : les champs proposés au départ, ou ajoutez vos propres documents
// dans le dossier donnees/factures/ et dans la liste ci-dessous.
//
// « attendu » = le jeu de référence : les bonnes réponses écrites AVANT par un
// humain. C'est ce qui permet de dire si l'IA a juste, champ par champ.
// ---------------------------------------------------------------------------

export const DOCUMENTS = [
  {
    fichier: 'donnees/factures/facture-1-pneus.pdf',
    nom: 'Facture 1 · Pneus',
    note: 'Une facture propre, bien rangée.',
    // Les bonnes réponses, lues par un humain : le labo s'en sert pour corriger.
    attendu: { fournisseur: 'Pneus Gruyère Sàrl', numero_facture: 'PG-26-0458', date_facture: '2026-11-18', total_ttc: 843.2, montant_tva: 63.18, iban: 'CH93 0076 2011 6238 5295 7' },
  },
  {
    fichier: 'donnees/factures/facture-2-pieces.pdf',
    nom: 'Facture 2 · Pièces détachées',
    note: 'Plusieurs lignes, un rabais et deux taux de TVA.',
    attendu: { fournisseur: 'Autoparts Romandie SA', numero_facture: '2026-78123', date_facture: '2026-12-02', total_ttc: 901.6, montant_tva: 65.12, iban: 'CH56 0483 5012 3456 7800 9' },
  },
  {
    fichier: 'donnees/factures/facture-3-electricite.pdf',
    nom: 'Facture 3 · Électricien',
    note: 'Regardez bien les montants, et ce qui manque…',
    attendu: { fournisseur: 'Électricité Clément & Fils Sàrl', numero_facture: '1145', date_facture: '2026-12-03', total_ttc: 1340.45, montant_tva: 100.44, iban: null },
  },
]

// Les types possibles : texte, nombre, date, oui/non.
// La description compte : c'est la consigne que lit le modèle pour CE champ.
export const CHAMPS_DEPART = [
  { nom: 'fournisseur', type: 'texte', description: 'Nom de l’entreprise qui envoie la facture' },
  { nom: 'numero_facture', type: 'texte', description: 'Numéro de la facture' },
  { nom: 'date_facture', type: 'date', description: 'Date de la facture, au format AAAA-MM-JJ' },
  { nom: 'total_ttc', type: 'nombre', description: 'Montant total à payer, TVA comprise, en CHF' },
  { nom: 'montant_tva', type: 'nombre', description: 'Montant total de la TVA, en CHF' },
  { nom: 'iban', type: 'texte', description: 'IBAN du fournisseur pour le paiement' },
]

export const CONSIGNE =
  'Tu lis une facture fournisseur reçue par le Garage des Alpes SA et tu remplis les champs demandés. ' +
  'Si une information n’apparaît pas sur le document, mets null : n’invente jamais.'
