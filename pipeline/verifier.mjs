// ---------------------------------------------------------------------------
// Le vérificateur : il lit votre base (base.sqlite) et vos coûts (couts.jsonl),
// et compare avec les bonnes réponses, écrites à l'avance par la comptable.
// Les bonnes réponses sont hachées (attendu.json) : on peut vérifier, pas les lire.
//
// Lancer : npm run verifier
// ---------------------------------------------------------------------------

import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { ICI, listerDocuments } from './outils.mjs'
import { MODELES, MODELE_DECISION, TAUX_USD_CHF } from '../ateliers/config.js'

const H = (...p) => createHash('sha256').update(['bfia-pipeline', ...p.map(String)].join('|')).digest('hex').slice(0, 24)
const normTxt = (s) => String(s ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '')
const ATT = JSON.parse(readFileSync(path.join(ICI, 'attendu.json'), 'utf8'))
const BASE = path.join(ICI, 'base.sqlite')
const rouge = (t) => `\x1b[31m${t}\x1b[0m`, vert = (t) => `\x1b[32m${t}\x1b[0m`, gris = (t) => `\x1b[90m${t}\x1b[0m`, gras = (t) => `\x1b[1m${t}\x1b[0m`

if (!existsSync(BASE)) {
  console.log('\n  Pas encore de base : lancez d’abord votre pipeline (npm run pipeline).\n')
  process.exit(0)
}
const db = new DatabaseSync(BASE, { readOnly: true })
const lignes = (t) => { try { return db.prepare(`SELECT * FROM ${t}`).all() } catch { return [] } }
const factures = lignes('factures')
const aVerifier = lignes('a_verifier')
const id = (doc) => String(doc || '').replace(/\.(txt|pdf)$/i, '')

// Les valeurs, mises en forme comme la comptable les a écrites
function date(v) {
  const s = String(v ?? '').trim()
  let m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(s)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return s
}
const NORMES = {
  numero: (v) => normTxt(v),
  date, echeance: date,
  montant_ttc: (v) => (v === null || v === undefined || v === '' ? '' : Number(String(v).replace(/[’' ]/g, '').replace(',', '.')).toFixed(2)),
  devise: (v) => String(v ?? '').trim().toUpperCase().replace('€', 'EUR').replace('FR.', 'CHF'),
  iban: (v) => String(v ?? '').replace(/\s/g, '').toUpperCase(),
}
function fournisseurJuste(doc, attendu, valeur) {
  const mots = String(valeur ?? '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().split(/[^a-z0-9]+/)
  return mots.some((m) => m.length >= 4 && H(doc, 'fournisseur', m) === attendu)
}

const presents = new Set(listerDocuments().map(id))
const docs = Object.keys(ATT).filter((d) => presents.has(d)).sort()
const sorteDe = (d) => ['facture', 'verifier', 'pas', 'doublon'].find((k) => H(d, 'type', k) === ATT[d].t)

let triJuste = 0, champsJustes = 0, champsTotal = 0, humainEnTrop = 0
const remarques = []
const parDocF = new Map(), parDocV = new Map()
for (const f of factures) parDocF.set(id(f.document), [...(parDocF.get(id(f.document)) || []), f])
for (const v of aVerifier) parDocV.set(id(v.document), [...(parDocV.get(id(v.document)) || []), v])

for (const d of docs) {
  const s = sorteDe(d), F = parDocF.get(d) || [], V = parDocV.get(d) || []
  if (s === 'facture') {
    if (F.length === 0) remarques.push([d, V.length ? `laissé à un humain (${V[0].raison}), alors que c’est une facture à payer, en règle.` : 'absent : c’est pourtant une facture à payer.'])
    else {
      if (F.length === 1) triJuste++
      if (F.length > 1) remarques.push([d, `enregistré ${F.length} fois dans factures. Le pipeline a-t-il tourné deux fois ?`])
      const f = F[0], faux = []
      for (const [champ, h] of Object.entries(ATT[d].c)) {
        champsTotal++
        const ok = champ === 'fournisseur' ? fournisseurJuste(d, h, f.fournisseur) : H(d, champ, NORMES[champ](f[champ])) === h
        if (ok) champsJustes++
        else faux.push(champ)
      }
      if (faux.length) remarques.push([d, `${faux.length} champ(s) faux : ${faux.join(', ')}.`])
    }
  } else if (s === 'verifier') {
    if (F.length) remarques.push([d, 'est dans factures. Il fallait le laisser à un humain : relisez les règles.'])
    else if (!V.length) remarques.push([d, 'absent. Il fallait le mettre dans a_verifier.'])
    else {
      triJuste++
      if (!V.some((v) => H(d, 'raison', normTxt(v.raison)) === ATT[d].r)) remarques.push([d, 'bien dans a_verifier, mais pas pour la bonne raison.'])
    }
  } else if (s === 'doublon') {
    if (F.length) remarques.push([d, 'est dans factures : cette facture y était déjà. Elle serait payée deux fois.'])
    else triJuste++
  } else {
    if (F.length) remarques.push([d, 'est dans factures, mais ce n’est pas une facture à payer.'])
    else {
      triJuste++
      if (V.length) humainEnTrop++
    }
  }
}

// Les coûts
let cout = 0, appels = 0, erreurs = 0
if (existsSync(path.join(ICI, 'couts.jsonl'))) {
  for (const l of readFileSync(path.join(ICI, 'couts.jsonl'), 'utf8').split('\n').filter(Boolean)) {
    const c = JSON.parse(l)
    appels++
    if (c.statut >= 400) erreurs++
    const p = c.chemin === '/v1/decisions' ? MODELE_DECISION.prix : MODELES.find((m) => m.id === c.modele)?.prix
    if (p) cout += ((c.entree - c.cache) * p.entree + c.cache * (p.entree_cache ?? p.entree) + c.sortie * (p.sortie ?? 0)) / 1e6
  }
}

// Le bilan
const n = docs.length
const ptsTri = Math.round((triJuste / n) * 50)
const ptsChamps = champsTotal ? Math.round((champsJustes / champsTotal) * 30) : 0
const ptsBudget = appels === 0 ? 0 : cout <= 0.05 ? 10 : cout <= 0.1 ? 5 : 0
const ptsHumain = Math.max(0, 10 - humainEnTrop * 2)
const total = ptsTri + ptsChamps + ptsBudget + ptsHumain

console.log('\n' + gras('  Le bilan de la comptable · Menuiserie Rochat SA'))
console.log(gris(`  ${n} documents dans la boîte${docs.some((d) => ATT[d].lot === 2) ? ', arrivage compris' : ''}\n`))
console.log(`  Bien triés                 ${String(triJuste).padStart(3)} / ${n}           ${ptsTri} / 50`)
console.log(`  Champs justes              ${String(champsJustes).padStart(3)} / ${champsTotal}           ${ptsChamps} / 30`)
console.log(`  Coût de la boîte       ${(cout).toFixed(4).padStart(7)} $ (${(cout * TAUX_USD_CHF).toFixed(3)} CHF)   ${ptsBudget} / 10   ${gris(`${appels} appels${erreurs ? `, dont ${erreurs} en erreur` : ''} · budget : 0.05 $`)}`)
console.log(`  Travail humain en trop     ${String(humainEnTrop).padStart(3)}               ${ptsHumain} / 10   ${gris('(documents envoyés à un humain pour rien)')}`)
console.log(gras(`\n  Note : ${total} / 100\n`))
if (remarques.length) {
  console.log('  Ce que la comptable a remarqué :')
  for (const [d, t] of remarques) console.log(`   ${rouge('•')} ${d}  ${t}`)
  console.log('')
} else console.log(vert('  Rien à redire. La comptable vous offre un café.\n'))
