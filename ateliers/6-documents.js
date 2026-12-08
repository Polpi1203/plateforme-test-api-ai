// ---------------------------------------------------------------------------
// Atelier 6 · Chercher dans ses documents (en anglais : RAG)
//
// Le modèle ne connaît pas VOS documents. Trois façons de lui répondre :
//   A. sans documents          → il devine (ou il invente) ;
//   B. avec tous les documents → juste, mais on paie tout le texte à chaque question ;
//   C. avec les bons passages  → on cherche d'abord les 3 passages les plus proches
//                                 de la question, et on n'envoie qu'eux.
//
// Pour « chercher les passages proches », on transforme chaque passage en une
// liste de nombres (un vecteur) qui représente son SENS. Deux textes qui parlent
// de la même chose ont des vecteurs proches, même avec des mots différents.
//
// À modifier : la taille des passages, le nombre de passages envoyés,
// ou ajoutez votre propre document (.md) dans donnees/documents/.
// ---------------------------------------------------------------------------

export const DOCUMENTS = [
  'donnees/documents/conditions-generales.md',
  'donnees/documents/tarifs-2026.md',
  'donnees/documents/questions-frequentes.md',
  'donnees/documents/reglement-interne.md',
]

// Combien de passages on envoie au modèle (option C).
export const NOMBRE_DE_PASSAGES = 3

// On coupe les documents en passages d'environ cette longueur (en caractères).
export const TAILLE_PASSAGE = 600

export const CONSIGNE =
  'Tu es l’assistant du Garage des Alpes SA. Réponds à la question en français, en trois phrases au plus. ' +
  'Si des extraits de documents sont fournis, réponds UNIQUEMENT à partir d’eux et cite le document. ' +
  'Si la réponse n’y est pas, dis-le.'

export const QUESTIONS = [
  'Le diagnostic est-il payant si je fais la réparation chez vous ?',
  'Combien coûte le stockage de mes pneus pour l’hiver ?',
  'Je peux venir chercher ma voiture le samedi ?',
  'Combien de jours de vacances a un mécanicien de 52 ans ?',
  'Est-ce que vous acceptez TWINT ?',
]
