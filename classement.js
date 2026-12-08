// ---------------------------------------------------------------------------
// Le tableau des scores de la classe (pour l'enseignant).
//
//   npm run classement
//
// Dans un Codespace : onglet PORTS, port 4000, clic droit → Port Visibility → Public.
// Copiez l'adresse, donnez-la à la classe (ils la collent sur la carte du jeu),
// et ouvrez-la vous-même pour projeter le tableau.
//
// Les scores restent dans classement.json (ignoré par Git).
// Pour repartir de zéro : npm run classement -- --zero
// ---------------------------------------------------------------------------

import http from 'node:http'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ICI = path.dirname(fileURLToPath(import.meta.url))
const FICHIER = path.join(ICI, 'classement.json')
const PORT = Number(process.env.PORT_CLASSEMENT || 4000)

const scores = new Map()
if (existsSync(FICHIER) && !process.argv.includes('--zero')) {
  for (const s of JSON.parse(readFileSync(FICHIER, 'utf8'))) scores.set(s.pseudo, s)
}
const sauver = () => writeFileSync(FICHIER, JSON.stringify([...scores.values()], null, 2))

const trier = () =>
  [...scores.values()].sort((a, b) => b.etoiles - a.etoiles || b.reussis - a.reussis || a.temps_ms - b.temps_ms)

http
  .createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    if (req.method === 'OPTIONS') return res.end()
    if (req.method === 'GET' && req.url === '/scores') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      return res.end(JSON.stringify(trier()))
    }
    if (req.method === 'POST' && req.url === '/score') {
      let brut = ''
      for await (const m of req) {
        brut += m
        if (brut.length > 4000) return res.writeHead(413).end()
      }
      try {
        const s = JSON.parse(brut)
        const pseudo = String(s.pseudo || '').trim().slice(0, 24)
        if (!pseudo) throw new Error('pseudo')
        const propre = {
          pseudo,
          etoiles: Math.max(0, Math.min(33, Math.round(Number(s.etoiles) || 0))),
          reussis: Math.max(0, Math.min(11, Math.round(Number(s.reussis) || 0))),
          temps_ms: Math.max(0, Number(s.temps_ms) || 0),
          dernier: String(s.dernier || '').slice(0, 60),
          maj: Date.now(),
        }
        scores.set(pseudo, propre)
        sauver()
        console.log(`  ${pseudo} : ${propre.etoiles} ★, ${propre.reussis} panne(s)`)
        res.writeHead(200, { 'Content-Type': 'application/json' })
        return res.end(JSON.stringify({ ok: true, rang: trier().findIndex((x) => x.pseudo === pseudo) + 1 }))
      } catch {
        res.writeHead(400, { 'Content-Type': 'application/json' })
        return res.end(JSON.stringify({ ok: false }))
      }
    }
    if (req.method === 'GET' && (req.url === '/' || req.url.startsWith('/?'))) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      return res.end(PAGE)
    }
    res.writeHead(404).end()
  })
  .listen(PORT, process.env.CODESPACES ? '0.0.0.0' : '127.0.0.1', () => {
    const adresse = process.env.CODESPACE_NAME
      ? `https://${process.env.CODESPACE_NAME}-${PORT}.${process.env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN}`
      : `http://localhost:${PORT}`
    console.log('\n  Le classement tourne.')
    console.log(`  Adresse à donner à la classe (et à projeter) : ${adresse}`)
    if (process.env.CODESPACES) console.log('  N’oubliez pas : onglet PORTS → port 4000 → clic droit → Port Visibility → Public.')
    console.log('')
  })

const PAGE = `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Classement · Garage des Alpes</title>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;700;800&family=IBM+Plex+Mono:wght@600&display=swap" rel="stylesheet">
<style>
  body { margin: 0; background: #0a0a0a; color: #fff7ed; font: 18px/1.4 Archivo, system-ui, sans-serif; }
  main { max-width: 1100px; margin: 0 auto; padding: 40px 28px; }
  p.sur { color: #e51f48; font: 700 14px 'IBM Plex Mono', monospace; letter-spacing: .16em; text-transform: uppercase; margin: 0; }
  h1 { font-size: 3.2rem; margin: 6px 0 26px; }
  table { width: 100%; border-collapse: separate; border-spacing: 0 8px; }
  td { background: #1c1a18; padding: 14px 18px; font-size: 1.35rem; }
  td:first-child { border-radius: 12px 0 0 12px; width: 70px; text-align: center; font: 700 1.5rem 'IBM Plex Mono', monospace; color: #b8afa5; }
  td:last-child { border-radius: 0 12px 12px 0; text-align: right; color: #b8afa5; font-size: 1rem; }
  tr.r1 td { background: #3a2c00; } tr.r1 td:first-child { color: #f5b301; }
  tr.r2 td:first-child { color: #d8d8d8; } tr.r3 td:first-child { color: #d08a4a; }
  .et { color: #f5b301; font: 700 1.5rem 'IBM Plex Mono', monospace; white-space: nowrap; }
  .nom { font-weight: 800; }
  .neuf td { animation: flash 1.2s; }
  @keyframes flash { from { background: #e51f48; } }
  .vide { color: #b8afa5; font-size: 1.2rem; }
</style></head>
<body><main><p class="sur">Le Garage des Alpes a acheté une IA</p><h1>Le classement</h1><table><tbody id="t"></tbody></table><p class="vide" id="v">Personne pour l’instant. Les étoiles arrivent dès la première panne réparée.</p></main>
<script>
const avant = new Map()
const chrono = (ms) => { const s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0') }
async function maj() {
  try {
    const liste = await (await fetch('scores')).json()
    document.getElementById('v').style.display = liste.length ? 'none' : ''
    const t = document.getElementById('t')
    t.replaceChildren(...liste.map((s, i) => {
      const tr = document.createElement('tr')
      tr.className = 'r' + (i + 1) + (avant.get(s.pseudo) !== s.etoiles ? ' neuf' : '')
      const cellules = [String(i + 1), null, '★ ' + s.etoiles, s.reussis + ' / 11 pannes', (s.dernier ? s.dernier + ' · ' : '') + chrono(s.temps_ms)]
      cellules.forEach((c, j) => {
        const td = document.createElement('td')
        if (j === 1) { td.className = 'nom'; td.textContent = s.pseudo } else td.textContent = c
        if (j === 2) td.className = 'et'
        tr.append(td)
      })
      return tr
    }))
    liste.forEach((s) => avant.set(s.pseudo, s.etoiles))
  } catch {}
}
maj(); setInterval(maj, 3000)
</script></body></html>`
