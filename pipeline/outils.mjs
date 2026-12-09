// ---------------------------------------------------------------------------
// Les outils de l'exercice final. Vous n'avez pas besoin de les modifier.
//
//   listerDocuments()        → les noms des fichiers du dossier documents/
//   lireDocument(nom)        → { nom, sorte: 'texte', texte } ou { nom, sorte: 'pdf', dataUrl }
//   appeler(chemin, corps)   → appelle l'API d'OpenAI avec votre clé, note le coût, rend le JSON
//   texteDe(reponse)         → le texte écrit par le modèle dans une réponse de /v1/responses
//   ouvrirBase()             → la base de données SQLite (fichier base.sqlite), tables déjà créées
//   fournisseurs()           → la liste des fournisseurs connus (fournisseurs.json)
// ---------------------------------------------------------------------------

import { existsSync, readFileSync, readdirSync, appendFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'

export const ICI = path.dirname(fileURLToPath(import.meta.url))
const DOSSIER = path.join(ICI, 'documents')
const COUTS = path.join(ICI, 'couts.jsonl')

// --- La clé : variable OPENAI_API_KEY, ou fichier .env à la racine du labo -----------
export function lireCle() {
  if (process.env.OPENAI_API_KEY) return process.env.OPENAI_API_KEY.trim()
  const env = path.join(ICI, '..', '.env')
  if (existsSync(env)) {
    const m = readFileSync(env, 'utf8').match(/^\s*OPENAI_API_KEY\s*=\s*['"]?([^'"\s]+)/m)
    if (m) return m[1]
  }
  console.error('\n  Pas de clé. À la racine du labo : copiez .env.exemple en .env, et collez la clé après OPENAI_API_KEY=\n')
  process.exit(1)
}

export function listerDocuments() {
  return readdirSync(DOSSIER).filter((f) => /^doc-\d+\.(txt|pdf)$/.test(f)).sort()
}

export function lireDocument(nom) {
  const p = path.join(DOSSIER, nom)
  if (nom.endsWith('.pdf')) return { nom, sorte: 'pdf', dataUrl: 'data:application/pdf;base64,' + readFileSync(p).toString('base64') }
  return { nom, sorte: 'texte', texte: readFileSync(p, 'utf8') }
}

export function fournisseurs() {
  return JSON.parse(readFileSync(path.join(ICI, 'fournisseurs.json'), 'utf8'))
}

// --- Un appel à l'API, avec le décompte des jetons ------------------------------------
// chemin : '/v1/decisions' ou '/v1/responses'. etiquette : par exemple le nom du document.
export async function appeler(chemin, corps, etiquette = '') {
  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com').replace(/\/$/, '')
  const r = await fetch(base + chemin, {
    method: 'POST',
    headers: { Authorization: `Bearer ${lireCle()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(corps),
  })
  const json = await r.json().catch(() => ({}))
  const u = json.usage || {}
  appendFileSync(COUTS, JSON.stringify({
    quand: new Date().toISOString(), chemin, modele: corps.model, etiquette, statut: r.status,
    entree: u.input_tokens ?? u.prompt_tokens ?? 0,
    cache: u.input_tokens_details?.cached_tokens ?? 0,
    sortie: u.output_tokens ?? u.completion_tokens ?? 0,
  }) + '\n')
  if (!r.ok) {
    const e = new Error(`Erreur ${r.status} sur ${chemin} : ${json.error?.message || 'réponse illisible'}`)
    e.statut = r.status
    throw e
  }
  return json
}

export function texteDe(reponse) {
  if (typeof reponse?.output_text === 'string') return reponse.output_text
  return (reponse?.output || [])
    .filter((x) => x.type === 'message')
    .flatMap((x) => x.content || [])
    .filter((c) => c.type === 'output_text')
    .map((c) => c.text)
    .join('\n')
}

// --- La base de données ----------------------------------------------------------------
// Deux tables. Le vérificateur ne lit que celles-ci, avec ces colonnes.
export function ouvrirBase() {
  const db = new DatabaseSync(path.join(ICI, 'base.sqlite'))
  db.exec(`
    CREATE TABLE IF NOT EXISTS factures (
      document    TEXT NOT NULL,   -- le nom du fichier, ex. doc-01.txt
      fournisseur TEXT,
      numero      TEXT,
      date        TEXT,            -- AAAA-MM-JJ
      echeance    TEXT,            -- AAAA-MM-JJ
      montant_ttc REAL,
      devise      TEXT,            -- CHF ou EUR
      iban        TEXT
    );
    CREATE TABLE IF NOT EXISTS a_verifier (
      document TEXT NOT NULL,
      raison   TEXT                -- incertain, rappel, iban, nouveau fournisseur, doublon…
    );`)
  return db
}
