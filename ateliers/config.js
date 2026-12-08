// ---------------------------------------------------------------------------
// Réglages communs à tous les ateliers.
//
// Vous pouvez modifier ce fichier : enregistrez, puis rechargez la page du labo.
// ---------------------------------------------------------------------------

// Les modèles proposés dans les ateliers, du moins cher au plus cher.
// Prix en dollars américains par million de jetons, relevés sur la page
// « Models » d'OpenAI le 8 décembre 2026. Ils changent souvent : vérifiez-les
// sur https://developers.openai.com/api/docs/models avant un vrai chiffrage.
export const MODELES = [
  {
    id: 'gpt-6-luna',
    nom: 'GPT-6 Luna',
    resume: 'Le plus petit et le moins cher. Pour les tâches simples et répétées en grand nombre.',
    prix: { entree: 0.1, entree_cache: 0.01, sortie: 0.5 },
    efforts: ['none', 'low', 'medium', 'high'],
  },
  {
    id: 'gpt-6.1-terra',
    nom: 'GPT-6.1 Terra',
    resume: 'Le milieu de gamme : rapide, bon en lecture d’images et en rédaction.',
    prix: { entree: 1.0, entree_cache: 0.05, sortie: 5.0 },
    efforts: ['none', 'low', 'medium', 'high'],
  },
  {
    id: 'gpt-6.2-sol',
    nom: 'GPT-6.2 Sol',
    resume: 'Plus intelligent et plus cher. Il réfléchit toujours un peu (pas d’effort « aucun »).',
    prix: { entree: 2.0, entree_cache: 0.1, sortie: 10.0 },
    efforts: ['low', 'medium', 'high'],
  },
]

// Le modèle choisi au départ dans chaque atelier.
export const MODELE_PAR_DEFAUT = 'gpt-6-luna'

// L'effort de réflexion : combien le modèle « réfléchit » (en jetons cachés)
// avant d'écrire sa réponse. Plus d'effort = souvent plus juste, mais plus lent et plus cher.
export const EFFORTS = {
  none: 'Aucun',
  low: 'Faible',
  medium: 'Moyen',
  high: 'Élevé',
}
export const EFFORT_PAR_DEFAUT = 'low'

// Le modèle « de décision » (atelier 3) et le modèle qui transforme un texte en vecteur (atelier 6).
export const MODELE_DECISION = { id: 'gpt-6-luna', prix: { entree: 0.1, entree_cache: 0.01, sortie: 0 } }
export const MODELE_VECTEURS = { id: 'text-embedding-3-small', prix: { entree: 0.02, sortie: 0 } }

// Pour afficher les coûts aussi en francs (taux approximatif, à adapter).
export const TAUX_USD_CHF = 0.8
