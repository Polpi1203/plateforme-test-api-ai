// ---------------------------------------------------------------------------
// Atelier 1 · La discussion
//
// Ce qui se passe quand vous écrivez à un « chat » : le programme envoie au
// modèle la consigne (le prompt système) + TOUTE la conversation, à chaque message.
// Le modèle, lui, ne se souvient de rien.
//
// À modifier : les consignes proposées, ou ajoutez la vôtre.
// ---------------------------------------------------------------------------

export const CONSIGNES = [
  {
    nom: 'Assistant du garage',
    texte:
      'Tu es l’assistant du Garage des Alpes SA, à Bulle. Tu réponds aux clients en français, en deux ou trois phrases, ' +
      'avec politesse. Horaires : lundi à vendredi, 7h30-12h et 13h30-18h. Tu ne donnes jamais de prix ferme : ' +
      'tu proposes de demander un devis.',
  },
  {
    nom: 'Aucune consigne',
    texte: '',
  },
  {
    nom: 'Très court',
    texte: 'Tu réponds toujours en une seule phrase de moins de 15 mots.',
  },
  {
    nom: 'Professeur patient',
    texte:
      'Tu expliques à quelqu’un qui ne connaît rien à l’informatique. Tu utilises une image de la vie courante, ' +
      'puis tu poses une question pour vérifier qu’il a compris.',
  },
]

// Des messages pour démarrer, si l'inspiration manque.
export const SUGGESTIONS = [
  'Bonjour, je m’appelle Léa. Vous êtes ouverts samedi ?',
  'Combien coûte un changement de pneus ?',
  'Comment je m’appelle ?',
  'Explique-moi ce qu’est une API.',
]
