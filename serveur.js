// ---------------------------------------------------------------------------
// Le serveur du labo.
//
// Il fait deux choses, et seulement deux :
//   1. il sert les pages du labo (dossiers public/, ateliers/ et donnees/) ;
//   2. il transmet vos appels à l'API d'OpenAI, en y ajoutant la clé.
//
// Pourquoi passer par lui ? Parce qu'un navigateur ne doit jamais parler
// directement à une API payante avec une clé visible de tous. Ici, le serveur
// tourne chez vous (ou dans votre Codespace) : la clé ne quitte pas votre machine,
// sauf pour aller chez OpenAI.
//
// Aucune dépendance : seulement Node.js (version 20 ou plus).
// Lancer : npm start   (ou : node serveur.js)
// ---------------------------------------------------------------------------

import http from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ICI = path.dirname(fileURLToPath(import.meta.url))

// --- 1. Lire le fichier .env s'il existe (OPENAI_API_KEY=sk-...) -------------
const fichierEnv = path.join(ICI, '.env')
if (existsSync(fichierEnv)) {
  for (const ligne of readFileSync(fichierEnv, 'utf8').split('\n')) {
    const m = ligne.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '')
  }
}

const PORT = Number(process.env.PORT || 3000)
// Sur votre ordinateur, le labo n'écoute que vous (127.0.0.1) : personne d'autre sur le réseau
// ne peut s'en servir avec votre clé. Dans un Codespace, GitHub s'occupe de cette protection.
const HOTE = process.env.HOST || (process.env.CODESPACES ? '0.0.0.0' : '127.0.0.1')
const BASE_OPENAI = (process.env.OPENAI_BASE_URL || 'https://api.openai.com').replace(/\/$/, '')

// Les seules adresses de l'API que le labo a le droit d'appeler.
const CHEMINS_AUTORISES = ['/v1/responses', '/v1/decisions', '/v1/embeddings', '/v1/models']

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
}

// --- 2. Transmettre un appel à OpenAI ----------------------------------------
async function transmettre(req, res) {
  let brut = ''
  for await (const morceau of req) {
    brut += morceau
    if (brut.length > 60 * 1024 * 1024) return envoyerJson(res, 413, { erreur: 'Requête trop lourde (60 Mo au plus).' })
  }
  let demande
  try {
    demande = JSON.parse(brut)
  } catch {
    return envoyerJson(res, 400, { erreur: 'Le corps de la requête n’est pas du JSON valide.' })
  }

  const { methode = 'POST', chemin, corps } = demande
  if (!CHEMINS_AUTORISES.includes(chemin)) {
    return envoyerJson(res, 400, { erreur: `Adresse non autorisée dans le labo : ${chemin}` })
  }

  // La clé : celle tapée dans le labo (en-tête), sinon celle du fichier .env.
  const cle = (req.headers['x-cle-openai'] || process.env.OPENAI_API_KEY || '').trim()
  if (!cle) {
    return envoyerJson(res, 401, {
      erreur: 'Aucune clé. Collez votre clé dans le labo (en haut à droite), ou mettez-la dans le fichier .env.',
    })
  }

  const debut = Date.now()
  try {
    const reponse = await fetch(BASE_OPENAI + chemin, {
      method: methode,
      headers: { Authorization: `Bearer ${cle}`, 'Content-Type': 'application/json' },
      body: methode === 'GET' ? undefined : JSON.stringify(corps ?? {}),
    })
    const texte = await reponse.text()
    let json
    try {
      json = JSON.parse(texte)
    } catch {
      json = { texte_brut: texte }
    }
    envoyerJson(res, 200, {
      statut: reponse.status,
      duree_ms: Date.now() - debut,
      reponse: json,
      id_requete: reponse.headers.get('x-request-id'),
    })
  } catch (e) {
    envoyerJson(res, 200, {
      statut: 0,
      duree_ms: Date.now() - debut,
      reponse: { error: { message: `Impossible de joindre ${BASE_OPENAI} : ${e.message}` } },
    })
  }
}

// --- 3. Servir les fichiers ----------------------------------------------------
async function servirFichier(req, res) {
  let url = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  if (url === '/') url = '/public/index.html'
  else if (!/^\/(public|ateliers|donnees)\//.test(url)) url = '/public' + url

  const cible = path.normalize(path.join(ICI, url))
  if (!cible.startsWith(ICI + path.sep)) return envoyerTexte(res, 403, 'Interdit')
  try {
    const infos = await stat(cible)
    if (!infos.isFile()) throw new Error('pas un fichier')
    const contenu = await readFile(cible)
    res.writeHead(200, {
      'Content-Type': TYPES[path.extname(cible).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store', // vous modifiez un fichier, vous rechargez la page : c'est pris en compte
    })
    res.end(contenu)
  } catch {
    envoyerTexte(res, 404, 'Introuvable : ' + url)
  }
}

function envoyerJson(res, code, objet) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(objet))
}
function envoyerTexte(res, code, texte) {
  res.writeHead(code, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end(texte)
}

// --- 4. Envoyer son score au classement de la classe (facultatif) -----------------------
async function classement(req, res) {
  let brut = ''
  for await (const m of req) {
    brut += m
    if (brut.length > 4000) return envoyerJson(res, 413, { ok: false })
  }
  try {
    const { adresse, score } = JSON.parse(brut)
    if (!/^https?:\/\/[^\s]+$/.test(adresse || '')) return envoyerJson(res, 400, { ok: false, erreur: 'Adresse invalide' })
    const r = await fetch(adresse.replace(/\/+$/, '') + '/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(score),
      signal: AbortSignal.timeout(6000),
    })
    envoyerJson(res, 200, r.ok ? await r.json() : { ok: false, statut: r.status })
  } catch (e) {
    envoyerJson(res, 200, { ok: false, erreur: e.message })
  }
}

const serveur = http.createServer((req, res) => {
  if (req.method === 'POST' && req.url === '/api/appel') return transmettre(req, res)
  if (req.method === 'POST' && req.url === '/api/classement') return classement(req, res)
  if (req.method === 'GET' && req.url === '/api/etat') {
    return envoyerJson(res, 200, { cle_dans_env: Boolean(process.env.OPENAI_API_KEY), adresse_api: BASE_OPENAI })
  }
  if (req.method === 'GET') return servirFichier(req, res)
  envoyerTexte(res, 405, 'Méthode non prise en charge')
})

serveur.listen(PORT, HOTE, () => {
  const adresse = process.env.CODESPACE_NAME
    ? `https://${process.env.CODESPACE_NAME}-${PORT}.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
    : `http://localhost:${PORT}`
  console.log('\n  Le labo tourne.')
  console.log(`  Ouvrez : ${adresse}`)
  console.log(`  Clé dans .env : ${process.env.OPENAI_API_KEY ? 'oui' : 'non (collez-la dans le labo)'}`)
  console.log('  Pour arrêter : Ctrl + C\n')
})

serveur.on('error', (e) => {
  if (e.code === 'EADDRINUSE') {
    console.error(`\n  Le port ${PORT} est déjà pris : le labo tourne sans doute déjà dans un autre terminal.`)
    console.error(`  Fermez l'autre terminal, ou lancez sur un autre port : PORT=3001 npm start\n`)
    process.exit(1)
  }
  throw e
})
