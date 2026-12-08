// La tournée : dix clients inventés en Suisse romande, et leurs données.
// Toutes les entreprises, personnes, adresses et chiffres sont inventés.

// --- Les étapes de la tournée, dans l'ordre de la route --------------------------------------
// lon / lat : la position de la ville, pour la carte 3D.
export const ETAPES = {
  depart: { ville: 'Lausanne', client: 'L’agence', lon: 6.633, lat: 46.522 },
  1: { ville: 'Bulle', client: 'Garage des Alpes SA', lon: 7.057, lat: 46.619, repere: 'garage' },
  2: { ville: 'Gruyères', client: 'Auberge du Château', lon: 7.082, lat: 46.584, repere: 'chateau' },
  3: { ville: 'Montreux', client: 'Cabinet dentaire Riviera', lon: 6.911, lat: 46.433, repere: 'chillon' },
  4: { ville: 'Vevey', client: 'Chocolaterie Bonnet', lon: 6.843, lat: 46.462, repere: 'fourchette' },
  5: { ville: 'Fribourg', client: 'Fiduciaire Rochat & Associés', lon: 7.161, lat: 46.806, repere: 'cathedrale' },
  6: { ville: 'Fribourg', client: 'Fiduciaire Rochat & Associés', lon: 7.175, lat: 46.795, repere: 'pont' },
  7: { ville: 'Auvernier (Neuchâtel)', client: 'Domaine des Trois Lacs', lon: 6.878, lat: 46.975, repere: 'vignes' },
  8: { ville: 'Yverdon-les-Bains', client: 'Salon Caroline', lon: 6.641, lat: 46.778, repere: 'chateau' },
  9: { ville: 'Yverdon-les-Bains', client: 'Salon Caroline', lon: 6.655, lat: 46.770, repere: 'thermes' },
  10: { ville: 'Nyon', client: 'Régie du Léman', lon: 6.239, lat: 46.383, repere: 'chateau' },
  11: { ville: 'Genève', client: 'Pédales & Cie', lon: 6.143, lat: 46.204, repere: 'jetdeau' },
}

// --- Niveau 7 : la boîte du Domaine des Trois Lacs ------------------------------------------
export const EMAILS_CAVE = [
  { id: 1, de: 'Sophie Ducret', objet: 'Commande pour Noël', texte: 'Bonjour, je souhaite commander 12 bouteilles de Chasselas 2025 et 6 de Pinot noir, livrées avant le 20 décembre. Merci !' },
  { id: 2, de: 'Marc Jaquet', objet: 'Où est mon colis ?', texte: 'J’ai passé commande il y a dix jours (n° 4471) et je n’ai toujours rien reçu. Le lien de suivi ne marche pas.' },
  { id: 3, de: 'Hélène Borel', objet: 'Bouteilles bouchonnées', texte: 'Sur les 6 bouteilles de Pinot reçues la semaine passée, 3 sentent le bouchon. Je suis très déçue et je demande un remplacement.' },
  { id: 4, de: 'Fiduciaire Martin, Lausanne', objet: 'Visite pour 15 personnes', texte: 'Nous aimerions organiser une visite de la cave avec dégustation pour notre équipe de 15 personnes, un vendredi de janvier. Est-ce possible ?' },
  { id: 5, de: 'Lucas Perrin', objet: 'Vendanges 2027', texte: 'Bonjour, je suis étudiant et je cherche un job pour les vendanges de l’automne prochain. Engagez-vous des saisonniers ?' },
  { id: 6, de: 'Anne Vuilleumier', objet: 'Changement d’adresse', texte: 'Pouvez-vous livrer ma commande n° 4502 à mon bureau, rue du Seyon 12, plutôt qu’à la maison ? Merci.' },
  { id: 7, de: 'Julie et Thomas', objet: 'Notre mariage en juin', texte: 'Nous nous marions en juin. Quel prix pour 60 bouteilles d’Œil-de-Perdrix ? Nous viendrions les chercher.' },
  { id: 8, de: 'Restaurant Le Port', objet: 'Partenariat', texte: 'Notre restaurant à Neuchâtel aimerait mettre vos vins à la carte. À qui pouvons-nous parler ?' },
  { id: 9, de: 'Pierre Monnier', objet: 'Carton abîmé', texte: 'Le carton est arrivé déchiré et une bouteille était cassée. Le livreur est reparti sans rien dire.' },
  { id: 10, de: 'Claire Rossier', objet: 'Désinscription', texte: 'Merci de me retirer de votre liste d’envoi, je ne souhaite plus recevoir vos nouvelles.' },
]
// Le jeu de référence : la bonne pile. Quand deux piles se défendent, les deux sont acceptées.
export const ATTENDU_CAVE = {
  1: ['commande'],
  2: ['livraison', 'reclamation'],
  3: ['reclamation'],
  4: ['degustation'],
  5: ['autre'],
  6: ['livraison'],
  7: ['commande'],
  8: ['autre', 'commande'],
  9: ['livraison', 'reclamation'],
  10: ['autre'],
}

// --- Niveaux 8 et 9 : l'agenda du Salon Caroline -------------------------------------------
export const AGENDA_SALON = [
  ['lundi', 'fermé'],
  ['mardi', '10h00, 16h30'],
  ['mercredi', 'complet'],
  ['jeudi', '8h30, 11h00, 17h15'],
  ['vendredi', '14h00'],
]

// --- Niveau 10 : les documents de la Régie du Léman ------------------------------------------
export const DOCUMENTS_REGIE = [
  {
    titre: 'Tarifs 2026',
    sections: [
      ['Places de parc', 'Place de parc intérieure (garage souterrain) : 150 CHF par mois. Place extérieure : 80 CHF par mois. Place pour moto : 40 CHF par mois. Résiliable avec un préavis d’un mois.'],
      ['Clés et badges', 'Clé supplémentaire : 45 CHF par clé. Badge du garage souterrain : 60 CHF. Changement complet de serrure (cylindre de sécurité et 3 clés) : 380 CHF.'],
      ['Frais administratifs', 'Rappel de paiement : 20 CHF. Attestation de domicile ou de loyer : 30 CHF. Transfert de bail à un nouveau locataire : 250 CHF.'],
      ['Buanderie', 'La buanderie fonctionne avec une carte prépayée : 3 CHF par lessive, 2 CHF par séchage. Les cartes se rechargent à la régie.'],
    ],
  },
  {
    titre: 'Conditions du bail',
    sections: [
      ['Résiliation', 'Le bail se résilie par lettre recommandée, trois mois à l’avance, pour la fin d’un mois, sauf décembre.'],
      ['Garantie de loyer', 'La garantie correspond à trois mois de loyer net. Elle est rendue après l’état des lieux de sortie, si aucun dégât n’est constaté.'],
      ['Petits entretiens', 'Les menus travaux d’entretien sont à la charge du locataire jusqu’à 150 CHF par intervention : joints, ampoules, bouchons de lavabo.'],
      ['Perte de clés', 'En cas de perte d’une clé, la serrure est changée pour la sécurité de l’immeuble. Le changement de serrure est à la charge du locataire.'],
      ['Sous-location', 'La sous-location doit être annoncée par écrit à la régie, avec le nom du sous-locataire et le loyer demandé.'],
    ],
  },
  {
    titre: 'Règlement de maison',
    sections: [
      ['Calme', 'Le calme est de rigueur de 22h à 7h, ainsi que le dimanche et les jours fériés.'],
      ['Déchets', 'Les sacs taxés vont dans les conteneurs gris, le papier le mardi, le verre dans la benne de la rue de la Gare. Le compost est collecté le jeudi.'],
      ['Animaux', 'Les chats et petits animaux sont autorisés. Pour un chien, une autorisation écrite de la régie est nécessaire.'],
      ['Vélos et poussettes', 'Les vélos se rangent au local vélo du sous-sol. Les poussettes peuvent rester dans le hall si elles ne gênent pas le passage.'],
    ],
  },
  {
    titre: 'Questions fréquentes',
    sections: [
      ['Horaires de la régie', 'La régie est ouverte du lundi au vendredi, de 8h30 à 12h et de 13h30 à 17h. Urgences le week-end : 022 555 01 01.'],
      ['Panne de chauffage', 'En cas de panne de chauffage, appelez d’abord le concierge, puis la régie. En hiver, une intervention a lieu dans les 24 heures.'],
      ['Travaux dans l’appartement', 'Peindre une pièce d’une couleur claire est permis. Percer du carrelage ou abattre une cloison demande l’accord écrit de la régie.'],
    ],
  },
]

// --- Le boss : le service client de Pédales & Cie, vélos électriques à Genève ------------------
export const BOSS = {
  emails: {
    1: {
      de: 'Nadia Keller <nadia.keller@example.ch>',
      objet: 'Livraison facturée + phare cassé',
      texte:
        'Bonjour, j’ai reçu mon vélo (commande 2026-1203). Le phare avant est cassé, et vous m’avez facturé 29 CHF de livraison alors que votre site dit qu’elle est offerte dès 100 CHF. Je veux être remboursée. Nadia Keller',
    },
  },
  commandes: {
    'nadia keller': [
      {
        commande: '2026-1203',
        date: '2026-12-01',
        lignes: [
          { article: 'Vélo électrique Léman City', prix_ttc: 2490.0 },
          { article: 'Livraison à domicile', prix_ttc: 29.0 },
        ],
        total_ttc: 2519.0,
        statut: 'payée',
      },
    ],
  },
  conditions: {
    livraison: 'La livraison à domicile est offerte pour toute commande dès 100 CHF. En dessous : 29 CHF.',
    garantie: 'Les vélos sont garantis deux ans. Une pièce cassée à la livraison est remplacée gratuitement, envoyée sous 3 jours ouvrables.',
    retours: 'Un article peut être retourné dans les 30 jours, dans son emballage d’origine.',
    remboursements: 'Tout remboursement ou avoir est validé par un responsable avant d’être envoyé au client.',
  },
  stock: { 'phare avant léman city': 14, 'batterie 500 wh': 3, 'selle confort': 0 },
}
