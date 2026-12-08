// ---------------------------------------------------------------------------
// Un agent complet, sans interface : un objectif, deux outils, une boucle.
//
// Lancer, dans le terminal :
//   node exemples/2-agent-minimal.mjs
//   node exemples/2-agent-minimal.mjs "Trouve un créneau pour Paul Rochat et dis-moi quand"
//
// Tout l'atelier 5 tient dans ces lignes. Le modèle ne fait qu'écrire :
//   - soit une réponse finale,
//   - soit « appelle tel outil avec telles valeurs ».
// C'est la boucle (le programme) qui exécute l'outil et lui renvoie le résultat.
// ---------------------------------------------------------------------------

import { lireCle, texteDe } from './cle.mjs'

const OBJECTIF = process.argv[2] || 'Léa Martin a-t-elle une facture encore ouverte ? Si oui, laquelle et de combien ?'

// --- Les outils : ce que le modèle voit, et ce que le programme exécute -------

const FACTURES = [
  { client: 'Léa Martin', numero: '2026-1187', montant: 379.95, statut: 'payée' },
  { client: 'Léa Martin', numero: '2026-1203', montant: 102.7, statut: 'ouverte' },
  { client: 'Paul Rochat', numero: '2026-0412', montant: 129.7, statut: 'payée' },
]
const AGENDA = { lundi: ['8h00'], mardi: [], mercredi: ['10h30'], jeudi: ['9h30', '15h00'], vendredi: [] }

const OUTILS = [
  {
    type: 'function',
    name: 'chercher_factures',
    description: 'Liste les factures d’un client du garage, avec leur statut (payée ou ouverte).',
    parameters: {
      type: 'object',
      properties: { client: { type: 'string', description: 'Nom du client' } },
      required: ['client'],
      additionalProperties: false,
    },
    strict: true,
  },
  {
    type: 'function',
    name: 'voir_disponibilites',
    description: 'Donne les créneaux libres de l’atelier pour un jour de la semaine.',
    parameters: {
      type: 'object',
      properties: { jour: { type: 'string', enum: Object.keys(AGENDA) } },
      required: ['jour'],
      additionalProperties: false,
    },
    strict: true,
  },
]

function executer(nom, args) {
  if (nom === 'chercher_factures') return FACTURES.filter((f) => f.client.toLowerCase().includes(args.client.toLowerCase()))
  if (nom === 'voir_disponibilites') return { jour: args.jour, libres: AGENDA[args.jour] }
  return { erreur: `Outil inconnu : ${nom}` }
}

// --- La boucle ------------------------------------------------------------------

const input = [
  { role: 'system', content: 'Tu es l’assistant interne du Garage des Alpes SA. Utilise les outils, n’invente rien. Réponds en français, brièvement.' },
  { role: 'user', content: OBJECTIF },
]

console.log(`\nObjectif : ${OBJECTIF}\n`)

for (let tour = 1; tour <= 8; tour++) {
  const r = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { Authorization: `Bearer ${lireCle()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'gpt-6-luna', reasoning: { effort: 'low' }, input, tools: OUTILS }),
  })
  const reponse = await r.json()
  if (!r.ok) {
    console.error(`Erreur ${r.status} :`, reponse.error?.message)
    process.exit(1)
  }

  // Tout ce que le modèle a écrit revient dans la conversation : il ne se souvient de rien.
  input.push(...reponse.output)

  const demandes = reponse.output.filter((x) => x.type === 'function_call')
  if (demandes.length === 0) {
    console.log(`Tour ${tour} · réponse finale :\n\n${texteDe(reponse)}\n`)
    break
  }

  for (const d of demandes) {
    const args = JSON.parse(d.arguments)
    const resultat = executer(d.name, args)
    console.log(`Tour ${tour} · le modèle demande ${d.name}(${JSON.stringify(args)})`)
    console.log(`         le programme répond ${JSON.stringify(resultat)}`)
    input.push({ type: 'function_call_output', call_id: d.call_id, output: JSON.stringify(resultat) })
  }
}
