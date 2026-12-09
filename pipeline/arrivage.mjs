// L'arrivage : le client vous envoie un nouveau lot de documents.
// Lancer : npm run arrivage   (quand l'enseignant le dit)
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import path from 'node:path'
import { ICI } from './outils.mjs'

const paquet = JSON.parse(readFileSync(path.join(ICI, 'arrivage.json'), 'utf8'))
let n = 0
for (const [nom, donnees] of Object.entries(paquet)) {
  const p = path.join(ICI, 'documents', nom)
  if (existsSync(p)) continue
  writeFileSync(p, gunzipSync(Buffer.from(donnees, 'base64')))
  n++
}
console.log(n ? `\n  ${n} nouveaux documents dans la boîte. Relancez votre pipeline, sans le réécrire : npm run pipeline\n` : '\n  L’arrivage est déjà là.\n')
