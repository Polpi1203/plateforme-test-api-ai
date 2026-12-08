// ---------------------------------------------------------------------------
// Atelier 4 · Les outils
//
// Un modèle ne peut rien FAIRE : il ne peut qu'écrire. Pour qu'il consulte un
// agenda ou un stock, on lui décrit des « outils » (nom, à quoi ça sert, quelles
// informations donner). Quand il en a besoin, il écrit : « appelle tel outil avec
// telles valeurs ». C'est LE PROGRAMME (ici, ce fichier) qui exécute, puis qui lui
// renvoie le résultat.
//
// Chaque outil a donc deux parties :
//   - ce que le modèle voit : name, description, parameters ;
//   - ce que le programme exécute : la fonction executer().
//
// À modifier : les données du garage, ou ajoutez un outil (copiez un bloc).
// ---------------------------------------------------------------------------

export const CONSIGNE =
  'Tu es l’assistant interne du Garage des Alpes SA. Tu réponds aux questions de l’équipe en français, brièvement. ' +
  'Utilise les outils pour toute information sur les clients, l’agenda, les pièces ou les prix : n’invente jamais un chiffre.'

export const SUGGESTIONS = [
  'Quels créneaux sont libres jeudi ?',
  'Combien coûtent des plaquettes de frein avant pour une Golf 7, pose comprise ?',
  'Quelle voiture a Mme Beney, et quand est-elle venue la dernière fois ?',
  'Quel temps fera-t-il demain à Bulle ?',
]

// --- Les données du garage (inventées) --------------------------------------

const CLIENTS = [
  { nom: 'Léa Martin', voiture: 'Peugeot 208 (2019)', derniere_visite: '2026-11-14', note: 'Diagnostic + remplacement batterie' },
  { nom: 'Paul Rochat', voiture: 'VW Golf 7 (2016)', derniere_visite: '2026-04-02', note: 'Pneus d’été' },
  { nom: 'Sandra Beney', voiture: 'Toyota Yaris (2021)', derniere_visite: '2026-12-07', note: 'Révision 60 000 km' },
  { nom: 'Marc Jaquier', voiture: 'Skoda Octavia (2018)', derniere_visite: '2025-10-21', note: 'Embrayage' },
]

const AGENDA = {
  lundi: ['8h00', '14h00'],
  mardi: [],
  mercredi: ['10h30'],
  jeudi: ['8h00', '9h30', '15h00'],
  vendredi: ['13h30'],
}

const PIECES = [
  { piece: 'plaquettes de frein avant', modeles: ['VW Golf 7', 'Skoda Octavia'], prix: 89.0, stock: 4, pose_heures: 1.0 },
  { piece: 'plaquettes de frein avant', modeles: ['Peugeot 208'], prix: 72.5, stock: 0, pose_heures: 1.0 },
  { piece: 'disques de frein avant (paire)', modeles: ['VW Golf 7'], prix: 164.0, stock: 2, pose_heures: 1.5 },
  { piece: 'batterie 70 Ah', modeles: ['VW Golf 7', 'Peugeot 208', 'Toyota Yaris'], prix: 189.0, stock: 3, pose_heures: 0.5 },
  { piece: 'pneu hiver 205/55 R16', modeles: ['VW Golf 7', 'Skoda Octavia'], prix: 118.0, stock: 12, pose_heures: 0.25 },
]

const TAUX_HORAIRE = 135 // CHF par heure d'atelier
const TVA = 0.081

// --- Les outils ---------------------------------------------------------------

export const OUTILS = [
  {
    name: 'chercher_client',
    description: 'Retrouve un client du garage par son nom : sa voiture, sa dernière visite et ce qui a été fait.',
    parameters: {
      type: 'object',
      properties: { nom: { type: 'string', description: 'Nom ou partie du nom du client' } },
      required: ['nom'],
      additionalProperties: false,
    },
    executer: ({ nom }) => {
      const trouves = CLIENTS.filter((c) => c.nom.toLowerCase().includes(String(nom).toLowerCase()))
      return trouves.length ? trouves : { resultat: 'Aucun client trouvé avec ce nom.' }
    },
  },
  {
    name: 'voir_disponibilites',
    description: 'Donne les créneaux libres de l’atelier pour un jour de la semaine (lundi à vendredi).',
    parameters: {
      type: 'object',
      properties: { jour: { type: 'string', enum: ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'] } },
      required: ['jour'],
      additionalProperties: false,
    },
    executer: ({ jour }) => ({ jour, creneaux_libres: AGENDA[jour] ?? [] }),
  },
  {
    name: 'chercher_piece',
    description: 'Cherche une pièce dans le catalogue du garage pour un modèle de voiture : prix, stock, temps de pose.',
    parameters: {
      type: 'object',
      properties: {
        piece: { type: 'string', description: 'La pièce cherchée, par exemple « plaquettes de frein avant »' },
        modele: { type: 'string', description: 'Le modèle de voiture, par exemple « VW Golf 7 »' },
      },
      required: ['piece', 'modele'],
      additionalProperties: false,
    },
    executer: ({ piece, modele }) => {
      const p = String(piece).toLowerCase()
      const m = String(modele).toLowerCase()
      // Même famille de pièce (plaquettes, disques, batterie, pneu)…
      const memePiece = (x) => p.includes(x.piece.split(' ')[0].replace(/s$/, ''))
      // … et le modèle de voiture : on cherche « golf », « 208 », « yaris », « octavia ».
      const memeModele = (x) => x.modeles.some((mod) => m.includes(mod.toLowerCase().split(' ')[1]))
      const trouvees = PIECES.filter((x) => memePiece(x) && memeModele(x))
      return trouvees.length
        ? trouvees.map(({ piece, prix, stock, pose_heures }) => ({ piece, prix_chf_ht: prix, en_stock: stock, pose_heures }))
        : { resultat: 'Pièce introuvable pour ce modèle.' }
    },
  },
  {
    name: 'calculer_devis',
    description: 'Calcule un devis exact : prix des pièces + heures de main-d’œuvre, TVA comprise. À utiliser pour tout prix.',
    parameters: {
      type: 'object',
      properties: {
        prix_pieces_ht: { type: 'number', description: 'Total des pièces, hors TVA, en CHF' },
        heures: { type: 'number', description: 'Heures de main-d’œuvre' },
      },
      required: ['prix_pieces_ht', 'heures'],
      additionalProperties: false,
    },
    // Ici, pas d'IA : une règle de calcul. Toujours le même résultat, au centime.
    executer: ({ prix_pieces_ht, heures }) => {
      const main_oeuvre = heures * TAUX_HORAIRE
      const total_ht = prix_pieces_ht + main_oeuvre
      const tva = Math.round(total_ht * TVA * 20) / 20
      return {
        pieces_ht: prix_pieces_ht,
        main_oeuvre_ht: main_oeuvre,
        total_ht,
        tva_8_1: tva,
        total_ttc: Math.round((total_ht + tva) * 20) / 20,
      }
    },
  },
]
