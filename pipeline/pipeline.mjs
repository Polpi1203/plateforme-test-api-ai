// ---------------------------------------------------------------------------
// Votre pipeline. C'est ce fichier que vous complétez (avec l'aide de Claude,
// ChatGPT ou Copilot si vous voulez : lisez d'abord MISSION.md, et donnez-la-leur).
//
// Lancer :     npm run pipeline
// Vérifier :   npm run verifier
// Repartir de zéro (vide la base et les coûts) : npm run pipeline:vider
//
// Ce qui est déjà là : un exemple de décision et un exemple d'extraction,
// sur UN document. À vous de faire le reste.
// ---------------------------------------------------------------------------

import { listerDocuments, lireDocument, appeler, texteDe, ouvrirBase, fournisseurs } from './outils.mjs'

const db = ouvrirBase()
const docs = listerDocuments()
console.log(`${docs.length} documents dans la boîte.`)

// --- Exemple 1 : une décision (l'API de décision lit du TEXTE) ------------------------
const doc = lireDocument('doc-01.txt')
const decision = await appeler('/v1/decisions', {
  model: 'gpt-6-luna',
  input: doc.texte,
  questions: [
    {
      type: 'choice',
      name: 'sorte',
      instructions: 'Quelle sorte de document est-ce ?',
      choices: [
        { value: 'facture', description: 'une facture à payer' },
        { value: 'autre', description: 'tout le reste' },
      ],
    },
  ],
}, doc.nom)
const reponse = decision.answers[0]
console.log(`${doc.nom} : ${reponse.choice} (confiance ${Math.round(reponse.confidence * 100)} %)`)

// --- Exemple 2 : une extraction, au format imposé (schéma JSON) --------------------------
const extraction = await appeler('/v1/responses', {
  model: 'gpt-6-luna',
  reasoning: { effort: 'low' },
  input: [{ role: 'user', content: [{ type: 'input_text', text: 'Extrais les informations de cette facture.\n\n' + doc.texte }] }],
  text: {
    format: {
      type: 'json_schema',
      name: 'facture',
      strict: true,
      schema: {
        type: 'object',
        properties: { fournisseur: { type: 'string' }, montant_ttc: { type: 'number' } },
        required: ['fournisseur', 'montant_ttc'],
        additionalProperties: false,
      },
    },
  },
}, doc.nom)
const champs = JSON.parse(texteDe(extraction))
console.log(champs)

// --- À VOUS ---------------------------------------------------------------------------------
// 1. Faire passer TOUS les documents (et ceux qui arriveront plus tard).
// 2. Les PDF : l'API de décision ne lit que du texte. Comment faire ?
// 3. Extraire tous les champs de la table factures (voir outils.mjs, ouvrirBase).
// 4. Appliquer les règles de MISSION.md avant d'enregistrer.
// 5. Enregistrer :
//      db.prepare('INSERT INTO factures (document, fournisseur, numero, date, echeance, montant_ttc, devise, iban) VALUES (?,?,?,?,?,?,?,?)').run(...)
//      db.prepare('INSERT INTO a_verifier (document, raison) VALUES (?,?)').run(doc.nom, 'rappel')
