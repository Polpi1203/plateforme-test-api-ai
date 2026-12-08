// ---------------------------------------------------------------------------
// Un appel à l'API d'OpenAI, sans le labo, sans interface.
//
// Lancer, dans le terminal :
//   node exemples/1-premier-appel.mjs "Explique-moi ce qu'est une API"
//
// La clé est lue dans le fichier .env (OPENAI_API_KEY=sk-...).
// ---------------------------------------------------------------------------

import { lireCle, texteDe } from './cle.mjs'

const question = process.argv[2] || 'Explique en une phrase ce qu’est une API, à un garagiste.'

// 1. On prépare la requête : une adresse, une clé, un corps en JSON.
const reponse = await fetch('https://api.openai.com/v1/responses', {
  method: 'POST',
  headers: {
    Authorization: `Bearer ${lireCle()}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    model: 'gpt-6-luna',
    reasoning: { effort: 'low' },
    input: question,
  }),
})

// 2. On lit la réponse : un code, puis du JSON.
const json = await reponse.json()
if (!reponse.ok) {
  console.error(`Erreur ${reponse.status} :`, json.error?.message)
  process.exit(1)
}

// 3. On va chercher le texte et le décompte des jetons.
console.log('\n' + texteDe(json) + '\n')
console.log(`Jetons : ${json.usage.input_tokens} envoyés, ${json.usage.output_tokens} écrits.`)
