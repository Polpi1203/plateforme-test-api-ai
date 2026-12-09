// ---------------------------------------------------------------------------
// Le coffre de la Cave du Lavaux · six ateliers pour sécuriser une API.
//
// Une vraie petite API, protégée de six façons différentes. Vous l'appelez
// depuis la page (le « guichet d'essai ») ou depuis le terminal (curl).
// Chaque atelier se valide tout seul quand le coffre a vu ce qu'il fallait.
//
// Lancer : npm run coffre   (puis ouvrir le port 3001)
// Aucune dépendance, aucune clé OpenAI : tout se passe chez vous.
// La Cave du Lavaux SA est inventée.
// ---------------------------------------------------------------------------

import http from 'node:http'
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ICI = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT_COFFRE || 3001)
const HOTE = process.env.HOST || (process.env.CODESPACES ? '0.0.0.0' : '127.0.0.1')

// --- Les secrets de la cave (inventés, pour l'exercice) ----------------------
export const SECRETS = {
  basic: { identifiant: 'cave', mot_de_passe: 'Chasselas2026' },
  cleLecture: 'cave_lec_4Fq9TzR2mW',
  cleEcriture: 'cave_ecr_8Hn3XvK6pL',
  connexion: { identifiant: 'lea', mot_de_passe: 'Lavaux' },
  webhook: 'whsec_lavaux_Q7r2Kp9Xm4',
}
const SECRET_JWT = crypto.randomBytes(32) // change à chaque démarrage : seul le coffre peut signer
const DUREE_JETON = 90 // secondes

// --- Les données -----------------------------------------------------------------
const STOCK = [
  { vin: 'Chasselas Epesses 2025', bouteilles: 1240 },
  { vin: 'Dézaley Grand Cru 2024', bouteilles: 380 },
  { vin: 'Gamay de Lavaux 2025', bouteilles: 910 },
  { vin: 'Pinot noir Calamin 2023', bouteilles: 145 },
]
let commandes = [
  { numero: 11, client: 'Hôtel du Lac, Vevey', vin: 'Chasselas Epesses 2025', bouteilles: 60, statut: 'livrée' },
  { numero: 12, client: 'Restaurant La Treille, Cully', vin: 'Dézaley Grand Cru 2024', bouteilles: 24, statut: 'en préparation' },
  { numero: 13, client: 'Épicerie Fine Morges', vin: 'Gamay de Lavaux 2025', bouteilles: 36, statut: 'à livrer' },
]

// --- Les ateliers et leurs étapes ----------------------------------------------
const ETAPES = {
  1: ['lu', 'trouve'],
  2: ['lecture', 'refuse', 'ecrit'],
  3: ['jeton', 'expire', 'falsifie'],
  4: ['bloque', 'patient'],
  5: ['refuse', 'accepte'],
  6: ['jeton', 'portee', 'revoque'],
}
let fait = {}
const journal = []
function reinitialiser() {
  fait = Object.fromEntries(Object.keys(ETAPES).map((k) => [k, {}]))
  journal.length = 0
}
reinitialiser()
const cocher = (atelier, etape) => {
  fait[atelier][etape] = true
}

// --- Outils ------------------------------------------------------------------------
const b64url = (b) => Buffer.from(b).toString('base64url')
function signerJwt(contenu) {
  const tete = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const corps = b64url(JSON.stringify(contenu))
  const sig = crypto.createHmac('sha256', SECRET_JWT).update(`${tete}.${corps}`).digest('base64url')
  return `${tete}.${corps}.${sig}`
}
function lireJwt(jeton) {
  const p = String(jeton).split('.')
  if (p.length !== 3) return { erreur: 'Ce n’est pas un JWT : il faut trois morceaux séparés par des points.' }
  const attendu = crypto.createHmac('sha256', SECRET_JWT).update(`${p[0]}.${p[1]}`).digest('base64url')
  let contenu = null
  try {
    contenu = JSON.parse(Buffer.from(p[1], 'base64url').toString('utf8'))
  } catch {
    return { erreur: 'Le contenu du jeton est illisible.' }
  }
  const a = Buffer.from(attendu), b = Buffer.from(p[2])
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return { erreur: 'Signature invalide : le jeton a été modifié, ou ne vient pas du coffre.', falsifie: true, contenu }
  if (contenu.exp && Date.now() / 1000 > contenu.exp) return { erreur: `Jeton expiré depuis ${Math.round(Date.now() / 1000 - contenu.exp)} secondes. Reconnectez-vous.`, expire: true, contenu }
  return { contenu }
}
function egal(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b))
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

// --- OAuth : codes et jetons délivrés --------------------------------------------
const codesOAuth = new Map() // code -> { portee, exp }
const jetonsOAuth = new Map() // jeton -> { portee, revoque }

// --- Limite d'appels (atelier 4) : 5 appels par fenêtre de 10 secondes ---------------
let fenetre = []
let dernierBlocage = 0 // instant de fin d'attente annoncé au dernier 429

// --- Répondre --------------------------------------------------------------------
function envoyer(res, code, corps, entetes = {}) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...entetes })
  res.end(JSON.stringify(corps, null, 2))
}
async function lireCorps(req) {
  let brut = ''
  for await (const m of req) {
    brut += m
    if (brut.length > 20000) break
  }
  return brut
}
function noter(req, code, qui) {
  journal.unshift({ heure: new Date().toLocaleTimeString('fr-CH'), methode: req.method, chemin: req.url.split('?')[0], code, qui })
  journal.length = Math.min(journal.length, 40)
}
const masquer = (s) => (s.length > 10 ? s.slice(0, 8) + '…' : s)

// --- Les routes -----------------------------------------------------------------
async function api(req, res) {
  const url = new URL(req.url, 'http://x')
  const auth = String(req.headers.authorization || '')
  const bearer = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  const fin = (code, corps, qui = '?', entetes) => {
    noter(req, code, qui)
    envoyer(res, code, corps, entetes)
  }

  // ---------- Atelier 1 · identifiant + mot de passe (Basic) ----------
  if (url.pathname === '/stock' && req.method === 'GET') {
    if (!auth.startsWith('Basic ')) return fin(401, { erreur: 'Qui êtes-vous ? Il faut un en-tête Authorization: Basic …' }, 'anonyme', { 'WWW-Authenticate': 'Basic realm="Cave du Lavaux"' })
    const [id, ...mdp] = Buffer.from(auth.slice(6), 'base64').toString('utf8').split(':')
    if (id !== SECRETS.basic.identifiant || mdp.join(':') !== SECRETS.basic.mot_de_passe) return fin(401, { erreur: 'Identifiant ou mot de passe faux.' }, id || 'inconnu')
    cocher(1, 'lu')
    return fin(200, { stock: STOCK, note: 'Vous êtes entré avec le mot de passe de quelqu’un. Le coffre ne peut pas savoir que ce n’est pas lui.' }, 'cave (Basic)')
  }

  // ---------- Ateliers 2, 3, 6 · les commandes ----------
  if (url.pathname === '/commandes' || /^\/commandes\/\d+$/.test(url.pathname)) {
    // Qui appelle, et avec quels droits ?
    let qui = null, droits = []
    if (bearer && egal(bearer, SECRETS.cleLecture)) { qui = 'clé lecture'; droits = ['lire'] }
    else if (bearer && egal(bearer, SECRETS.cleEcriture)) { qui = 'clé écriture'; droits = ['lire', 'ecrire'] }
    else if (bearer && jetonsOAuth.has(bearer)) {
      const j = jetonsOAuth.get(bearer)
      if (j.revoque) { cocher(6, 'revoque'); return fin(401, { erreur: 'Accès retiré : la personne a révoqué l’autorisation de l’application.' }, 'app-etiquettes (révoquée)') }
      qui = `app-etiquettes (${j.portee})`; droits = j.portee === 'lecture' ? ['lire'] : ['lire', 'ecrire']
      if (j.portee === 'lecture') cocher(6, 'jeton')
    } else if (bearer && bearer.split('.').length === 3) {
      const r = lireJwt(bearer)
      if (r.falsifie) { cocher(3, 'falsifie'); return fin(401, { erreur: r.erreur }, `JWT modifié (${r.contenu?.qui ?? '?'})`) }
      if (r.expire) { cocher(3, 'expire'); return fin(401, { erreur: r.erreur }, `JWT expiré (${r.contenu?.qui ?? '?'})`) }
      if (r.erreur) return fin(401, { erreur: r.erreur }, 'JWT illisible')
      qui = `${r.contenu.qui} (JWT, ${r.contenu.role})`; droits = r.contenu.role === 'admin' ? ['lire', 'ecrire', 'supprimer'] : ['lire']
      cocher(3, 'jeton')
    } else if (bearer) return fin(401, { erreur: 'Clé ou jeton inconnu.' }, masquer(bearer))
    else return fin(401, { erreur: 'Qui êtes-vous ? Il faut un en-tête Authorization: Bearer …' }, 'anonyme')

    if (req.method === 'GET') {
      if (qui === 'clé lecture') cocher(2, 'lecture')
      return fin(200, { commandes }, qui)
    }
    if (req.method === 'POST' && url.pathname === '/commandes') {
      if (!droits.includes('ecrire')) {
        if (qui === 'clé lecture') cocher(2, 'refuse')
        if (qui.startsWith('app-etiquettes')) cocher(6, 'portee')
        return fin(403, { erreur: 'On sait qui vous êtes, mais vous n’avez pas le droit d’écrire.' }, qui)
      }
      let c = {}
      try { c = JSON.parse(await lireCorps(req) || '{}') } catch { return fin(400, { erreur: 'Le corps n’est pas du JSON valide.' }, qui) }
      if (!c.client || !c.vin || !Number.isInteger(c.bouteilles) || c.bouteilles <= 0) return fin(400, { erreur: 'Il faut client, vin et bouteilles (un nombre entier positif).', exemple: { client: 'Café de la Gare, Lutry', vin: 'Chasselas Epesses 2025', bouteilles: 12 } }, qui)
      const n = { numero: Math.max(...commandes.map((x) => x.numero)) + 1, client: String(c.client).slice(0, 80), vin: String(c.vin).slice(0, 80), bouteilles: c.bouteilles, statut: 'à livrer' }
      commandes.push(n)
      commandes = commandes.slice(-30)
      if (qui === 'clé écriture') cocher(2, 'ecrit')
      return fin(201, { cree: n }, qui)
    }
    if (req.method === 'DELETE' && url.pathname !== '/commandes') {
      if (!droits.includes('supprimer')) return fin(403, { erreur: 'Supprimer une commande : réservé au rôle admin.' }, qui)
      return fin(200, { supprime: url.pathname.split('/').pop() }, qui)
    }
    return fin(405, { erreur: 'Verbe non permis ici : GET pour lire, POST pour créer.' }, qui)
  }

  // ---------- Atelier 3 · se connecter, recevoir un jeton ----------
  if (url.pathname === '/connexion' && req.method === 'POST') {
    let c = {}
    try { c = JSON.parse(await lireCorps(req) || '{}') } catch { return fin(400, { erreur: 'Le corps n’est pas du JSON valide.' }, 'anonyme') }
    if (c.identifiant !== SECRETS.connexion.identifiant || c.mot_de_passe !== SECRETS.connexion.mot_de_passe) return fin(401, { erreur: 'Identifiant ou mot de passe faux.' }, c.identifiant || 'anonyme')
    const exp = Math.floor(Date.now() / 1000) + DUREE_JETON
    return fin(200, { jeton: signerJwt({ qui: 'lea', role: 'lecture', exp }), valable_secondes: DUREE_JETON, conseil: 'Mettez-le dans l’en-tête Authorization: Bearer <jeton>' }, 'lea (mot de passe, une fois)')
  }

  // ---------- Atelier 4 · la limite d'appels ----------
  if (url.pathname === '/meteo' && req.method === 'GET') {
    if (!bearer || !(egal(bearer, SECRETS.cleLecture) || egal(bearer, SECRETS.cleEcriture))) return fin(401, { erreur: 'Il faut une clé (atelier 2).' }, 'anonyme')
    const t = Date.now()
    fenetre = fenetre.filter((x) => x > t - 10_000)
    if (fenetre.length >= 5) {
      const attente = Math.ceil((fenetre[0] + 10_000 - t) / 1000)
      dernierBlocage = fenetre[0] + 10_000
      cocher(4, 'bloque')
      return fin(429, { erreur: `Trop de demandes : 5 appels par 10 secondes. Réessayez dans ${attente} s.` }, masquer(bearer), { 'Retry-After': String(attente) })
    }
    fenetre.push(t)
    if (dernierBlocage && t >= dernierBlocage) cocher(4, 'patient')
    const ciel = ['soleil', 'nuageux', 'averses', 'bise'][Math.floor(t / 60000) % 4]
    return fin(200, { lieu: 'Lavaux', ciel, temperature: 4 + (Math.floor(t / 60000) % 6), appels_restants: 5 - fenetre.length }, masquer(bearer))
  }

  // ---------- Atelier 5 · le webhook signé ----------
  if (url.pathname === '/webhook/livraison' && req.method === 'POST') {
    const corps = await lireCorps(req)
    const sig = String(req.headers['x-signature'] || '')
    const m = /^t=(\d{1,12}),v1=([0-9a-f]{64})$/i.exec(sig.trim())
    let refus = null
    if (!sig) refus = 'Aucune signature : n’importe qui peut appeler cette adresse.'
    else if (!m) refus = 'Signature illisible. Forme attendue : t=<secondes>,v1=<64 caractères hexadécimaux>'
    else {
      const attendu = crypto.createHmac('sha256', SECRETS.webhook).update(`${m[1]}.${corps}`).digest('hex')
      if (!egal(attendu, m[2].toLowerCase())) refus = 'Signature fausse : le message a changé, ou le secret n’est pas le bon.'
      else if (Math.abs(Date.now() / 1000 - Number(m[1])) > 300) refus = 'Message trop vieux (plus de 5 minutes) : refusé.'
    }
    if (refus) { cocher(5, 'refuse'); return fin(401, { recu: false, erreur: refus }, 'transporteur ?') }
    cocher(5, 'accepte')
    return fin(200, { recu: true, message: 'Signature valide : livraison enregistrée.', contenu: corps.slice(0, 300) }, 'transporteur (signé)')
  }

  // ---------- Atelier 6 · OAuth : échanger le code contre un jeton ----------
  if (url.pathname === '/oauth/jeton' && req.method === 'POST') {
    let c = {}
    try { c = JSON.parse(await lireCorps(req) || '{}') } catch { return fin(400, { erreur: 'Le corps n’est pas du JSON valide.' }, 'app-etiquettes') }
    const code = codesOAuth.get(String(c.code || ''))
    if (!code) return fin(400, { erreur: 'Code inconnu ou déjà utilisé. Un code ne sert qu’une fois.' }, 'app-etiquettes')
    codesOAuth.delete(String(c.code))
    if (Date.now() > code.exp) return fin(400, { erreur: 'Code expiré (2 minutes). Redemandez une autorisation.' }, 'app-etiquettes')
    const jeton = 'oat_' + crypto.randomBytes(12).toString('hex')
    jetonsOAuth.set(jeton, { portee: code.portee, revoque: false })
    return fin(200, { jeton, portee: code.portee, conseil: 'Mettez-le dans l’en-tête Authorization: Bearer <jeton>' }, 'app-etiquettes')
  }
  if (url.pathname === '/oauth/revoquer' && req.method === 'POST') {
    let n = 0
    for (const j of jetonsOAuth.values()) if (!j.revoque) { j.revoque = true; n++ }
    return fin(200, { revoques: n, message: 'Vous avez retiré l’accès de l’application aux données de la cave.' }, 'Léa (réglages du compte)')
  }

  // ---------- Atelier 1 · réponse à valider dans la page ----------
  if (url.pathname === '/reponse' && req.method === 'POST') {
    let c = {}
    try { c = JSON.parse(await lireCorps(req) || '{}') } catch {}
    if (c.atelier === 1 && c.valeur === SECRETS.basic.mot_de_passe) { cocher(1, 'trouve'); return envoyer(res, 200, { juste: true }) }
    return envoyer(res, 200, { juste: false })
  }
  return null
}

// --- La page de consentement OAuth (dans le navigateur) -----------------------------
function pageConsentement(url, res) {
  const portee = url.searchParams.get('portee') === 'ecriture' ? 'ecriture' : 'lecture'
  if (url.searchParams.get('accepte') === '1') {
    const code = crypto.randomBytes(6).toString('hex')
    codesOAuth.set(code, { portee, exp: Date.now() + 120_000 })
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
    return res.end(`<!doctype html><meta charset="utf-8"><title>Autorisé</title><body style="font-family:Arial;background:#FBF6F1;padding:40px;max-width:640px;margin:auto">
<h1 style="font-weight:400">C’est fait.</h1><p>Vous retournez dans l’application « Étiquettes express », avec ce code à usage unique (valable 2 minutes) :</p>
<p style="font:700 28px monospace;background:#111B3D;color:#fff;padding:16px 22px;border-radius:10px">${code}</p>
<p>L’application l’échange contre un jeton : <code>POST /oauth/jeton</code> avec le corps <code>{"code": "${code}"}</code>.</p>
<p style="color:#6B6560">Remarquez : l’application n’a jamais vu le mot de passe de Léa.</p></body>`)
  }
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
  res.end(`<!doctype html><meta charset="utf-8"><title>Cave du Lavaux · autoriser une application</title><body style="font-family:Arial;background:#FBF6F1;padding:40px;max-width:640px;margin:auto">
<p style="color:#E31D52;font-weight:700">CAVE DU LAVAUX · CONNECTÉE : LÉA</p>
<h1 style="font-weight:400">L’application « Étiquettes express » demande l’accès à votre compte</h1>
<div style="background:#fff;border:2px solid #E6DCD3;border-radius:12px;padding:20px 26px">
<p><b>Elle pourra :</b></p><p>✓ ${portee === 'lecture' ? 'lire vos commandes' : 'lire et créer des commandes'}</p>
<p><b>Elle ne pourra pas :</b></p><p>✗ voir votre mot de passe${portee === 'lecture' ? '<br>✗ créer ou modifier une commande' : ''}<br>✗ supprimer quoi que ce soit</p></div>
<p style="margin-top:24px"><a href="?portee=${portee}&accepte=1" style="background:#E31D52;color:#fff;padding:12px 26px;border-radius:30px;text-decoration:none;font-weight:700">Accepter</a>
&nbsp; <a href="/" style="color:#6B6560">Refuser</a></p></body>`)
}

// --- Le serveur ------------------------------------------------------------------------
const PAGE = path.join(ICI, 'coffre.html')
http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://x')
      if (req.method === 'GET' && url.pathname === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
        return res.end(readFileSync(PAGE))
      }
      if (req.method === 'GET' && url.pathname === '/etat') return envoyer(res, 200, { fait, journal, etapes: ETAPES })
      if (req.method === 'POST' && url.pathname === '/recommencer') { reinitialiser(); return envoyer(res, 200, { ok: true }) }
      if (req.method === 'GET' && url.pathname === '/oauth/autoriser') return pageConsentement(url, res)
      const r = await api(req, res)
      if (r === null) { noter(req, 404, '?'); envoyer(res, 404, { erreur: 'Rien à cette adresse.' }) }
    } catch (e) {
      envoyer(res, 500, { erreur: 'Le coffre a eu un problème : ' + e.message })
    }
  })
  .listen(PORT, HOTE, () => {
    console.log(`\n  Le coffre de la Cave du Lavaux est ouvert : http://localhost:${PORT}`)
    if (process.env.CODESPACES) console.log('  Dans un Codespace : onglet PORTS, ligne 3001, icône du globe.')
    console.log('  Arrêter : Ctrl + C\n')
  })
