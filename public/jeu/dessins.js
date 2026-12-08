// Les dessins du jeu : le robot du garage, les personnages et les décors.
// Tout est en SVG, dans un repère de 960 × 540 pour les décors.

const TRAIT = '#1b1b1b'

// --- AlpIA 3000, l'IA que le patron a achetée -------------------------------------------------
export const ROBOT = `
<svg viewBox="0 0 160 210" class="robot-svg" aria-hidden="true">
  <ellipse cx="80" cy="203" rx="44" ry="6" fill="rgba(0,0,0,.2)"/>
  <g class="robot-fumee">
    <circle cx="70" cy="18" r="9" fill="#8a8580"/><circle cx="84" cy="8" r="7" fill="#a29c96"/><circle cx="96" cy="16" r="6" fill="#bcb6b0"/>
  </g>
  <g class="robot-corps">
    <line x1="80" y1="32" x2="80" y2="12" stroke="${TRAIT}" stroke-width="4"/>
    <circle class="robot-lampe" cx="80" cy="10" r="7" fill="#e51f48" stroke="${TRAIT}" stroke-width="3"/>
    <rect x="20" y="56" width="14" height="26" rx="5" fill="#e51f48" stroke="${TRAIT}" stroke-width="3"/>
    <rect x="126" y="56" width="14" height="26" rx="5" fill="#e51f48" stroke="${TRAIT}" stroke-width="3"/>
    <rect x="30" y="30" width="100" height="78" rx="18" fill="#efe8dc" stroke="${TRAIT}" stroke-width="4"/>
    <rect class="robot-ecran" x="42" y="42" width="76" height="54" rx="9" fill="#10243a" stroke="${TRAIT}" stroke-width="3"/>
    <g class="robot-visage">
      <rect class="robot-oeil" x="58" y="56" width="11" height="17" rx="5.5" fill="#5ee0ff"/>
      <rect class="robot-oeil" x="91" y="56" width="11" height="17" rx="5.5" fill="#5ee0ff"/>
      <path class="robot-bouche" d="M66 82 Q80 90 94 82" stroke="#5ee0ff" stroke-width="4" fill="none" stroke-linecap="round"/>
    </g>
    <g class="robot-pense"><circle cx="64" cy="70" r="4" fill="#5ee0ff"/><circle cx="80" cy="70" r="4" fill="#5ee0ff"/><circle cx="96" cy="70" r="4" fill="#5ee0ff"/></g>
    <text class="robot-texte" x="80" y="78" text-anchor="middle"></text>
    <rect x="70" y="106" width="20" height="10" fill="#b8b0a4" stroke="${TRAIT}" stroke-width="3"/>
    <g class="robot-bras-g"><rect x="18" y="122" width="18" height="44" rx="9" fill="#efe8dc" stroke="${TRAIT}" stroke-width="3"/></g>
    <g class="robot-bras-d"><rect x="124" y="122" width="18" height="44" rx="9" fill="#efe8dc" stroke="${TRAIT}" stroke-width="3"/></g>
    <rect x="36" y="114" width="88" height="66" rx="16" fill="#e51f48" stroke="${TRAIT}" stroke-width="4"/>
    <rect x="50" y="126" width="60" height="22" rx="6" fill="#b31434"/>
    <text x="80" y="141" text-anchor="middle" class="robot-logo">AlpIA 3000</text>
    <circle class="robot-voyant v1" cx="62" cy="162" r="5" fill="#f5b301" stroke="${TRAIT}" stroke-width="2"/>
    <circle class="robot-voyant v2" cx="80" cy="162" r="5" fill="#5ee0ff" stroke="${TRAIT}" stroke-width="2"/>
    <circle class="robot-voyant v3" cx="98" cy="162" r="5" fill="#7bd88f" stroke="${TRAIT}" stroke-width="2"/>
    <rect x="46" y="180" width="68" height="18" rx="9" fill="#2b2b2b" stroke="${TRAIT}" stroke-width="3"/>
    <circle cx="60" cy="189" r="4" fill="#777"/><circle cx="80" cy="189" r="4" fill="#777"/><circle cx="100" cy="189" r="4" fill="#777"/>
  </g>
  <g class="robot-etincelles" fill="#f5b301" stroke="${TRAIT}" stroke-width="1.5">
    <path d="M18 30 l6 6 l-2 -9 l8 3 l-6 -7 l9 -1 l-9 -3z"/>
    <path d="M140 40 l5 7 l0 -9 l8 5 l-4 -8 l9 1 l-8 -5z"/>
    <path d="M126 10 l4 6 l1 -8 l6 4 l-3 -7 l7 0 l-7 -4z"/>
  </g>
</svg>`

// --- Les personnages ------------------------------------------------------------------------
const PERSOS = {
  patron: { peau: '#f0c29e', cheveux: '#9a9a9a', coiffure: 'court', haut: '#2f3e57', bas: '#23262e', moustache: true, cravate: '#e51f48', nom: 'M. Favre, garagiste' },
  gerante: { peau: '#f2c9a4', cheveux: '#2b1d14', coiffure: 'chignon', haut: '#7a1f2b', bas: '#2a2a3a', nom: 'Mme Jaquier, gérante de l’auberge' },
  assistante: { peau: '#e8b48e', cheveux: '#1b1b1b', coiffure: 'long', haut: '#f4f7f8', bas: '#6aa9c9', nom: 'Sarah, assistante dentaire' },
  lea: { peau: '#f2c9a4', cheveux: '#6b3e26', coiffure: 'chignon', haut: '#2f8f5b', bas: '#3a3a52', nom: 'Léa Martin, patiente' },
  chocolatiere: { peau: '#f4d0b0', cheveux: '#8a4b2a', coiffure: 'chignon', haut: '#f4f1ea', bas: '#5a3a28', tablier: '#5a3a28', nom: 'Mathilde Bonnet, chocolatière' },
  comptable: { peau: '#f4d0b0', cheveux: '#c4512b', coiffure: 'long', haut: '#7a4bb5', bas: '#2a2a3a', lunettes: true, nom: 'Mme Sudan, fiduciaire' },
  vigneron: { peau: '#d9a27a', cheveux: '#5a5a5a', coiffure: 'court', haut: '#4f6d3a', bas: '#3a3226', tablier: '#7a1f3d', moustache: true, nom: 'Jean-Daniel, vigneron' },
  coiffeuse: { peau: '#c98d64', cheveux: '#e51f48', coiffure: 'long', haut: '#1b1b1b', bas: '#3a3a52', nom: 'Caroline, coiffeuse' },
  regisseuse: { peau: '#f2c9a4', cheveux: '#e2c07a', coiffure: 'chignon', haut: '#1f5fa8', bas: '#23262e', lunettes: true, nom: 'Mme Pittet, Régie du Léman' },
  directeur: { peau: '#e8b48e', cheveux: '#3a2a1e', coiffure: 'court', haut: '#1f7a4d', bas: '#23262e', nom: 'M. Duval, directeur' },
  client: { peau: '#c98d64', cheveux: '#222', coiffure: 'court', haut: '#f5b301', bas: '#2d3b55', nom: 'Un client' },
  cliente: { peau: '#e8b48e', cheveux: '#e2c07a', coiffure: 'long', haut: '#1f5fa8', bas: '#2a2a3a', nom: 'Une cliente' },
}
export const nomPerso = (id) => PERSOS[id]?.nom ?? ''

export function perso(id, { telephone = false } = {}) {
  const p = PERSOS[id] || PERSOS.client
  const cheveux = {
    court: `<path d="M38 40 Q60 12 82 40 L82 34 Q60 6 38 34Z" fill="${p.cheveux}" stroke="${TRAIT}" stroke-width="3"/>`,
    chignon: `<circle cx="60" cy="16" r="10" fill="${p.cheveux}" stroke="${TRAIT}" stroke-width="3"/><path d="M36 44 Q60 8 84 44 Q72 26 60 26 Q48 26 36 44Z" fill="${p.cheveux}" stroke="${TRAIT}" stroke-width="3"/>`,
    long: `<path d="M34 76 Q28 22 60 18 Q92 22 86 76 L78 76 Q80 40 60 34 Q40 40 42 76Z" fill="${p.cheveux}" stroke="${TRAIT}" stroke-width="3"/>`,
  }[p.coiffure]
  return `
<svg viewBox="0 0 120 210" class="perso-svg" aria-hidden="true">
  <ellipse cx="60" cy="204" rx="34" ry="5" fill="rgba(0,0,0,.2)"/>
  <g class="perso-corps">
    <rect x="40" y="140" width="16" height="58" rx="6" fill="${p.bas}" stroke="${TRAIT}" stroke-width="3"/>
    <rect x="64" y="140" width="16" height="58" rx="6" fill="${p.bas}" stroke="${TRAIT}" stroke-width="3"/>
    <rect x="34" y="194" width="24" height="10" rx="5" fill="${TRAIT}"/><rect x="62" y="194" width="24" height="10" rx="5" fill="${TRAIT}"/>
    <rect x="30" y="80" width="60" height="70" rx="18" fill="${p.haut}" stroke="${TRAIT}" stroke-width="3"/>
    ${p.tablier ? `<path d="M38 96 h44 v52 q-22 8 -44 0z" fill="${p.tablier}" stroke="${TRAIT}" stroke-width="2.5"/>` : ''}
    ${p.cravate ? `<path d="M56 84 L64 84 L66 120 L60 128 L54 120Z" fill="${p.cravate}" stroke="${TRAIT}" stroke-width="2"/>` : ''}
    <rect x="16" y="86" width="16" height="50" rx="8" fill="${p.haut}" stroke="${TRAIT}" stroke-width="3"/>
    <circle cx="24" cy="138" r="7" fill="${p.peau}" stroke="${TRAIT}" stroke-width="2.5"/>
    ${
      telephone
        ? `<g class="perso-bras-tel"><rect x="88" y="62" width="16" height="44" rx="8" fill="${p.haut}" stroke="${TRAIT}" stroke-width="3" transform="rotate(-150 96 86)"/><rect x="74" y="36" width="12" height="22" rx="3" fill="${TRAIT}"/><circle cx="84" cy="56" r="7" fill="${p.peau}" stroke="${TRAIT}" stroke-width="2.5"/></g>`
        : `<rect x="88" y="86" width="16" height="50" rx="8" fill="${p.haut}" stroke="${TRAIT}" stroke-width="3"/><circle cx="96" cy="138" r="7" fill="${p.peau}" stroke="${TRAIT}" stroke-width="2.5"/>`
    }
    <g class="perso-tete">
      <rect x="52" y="66" width="16" height="16" fill="${p.peau}" stroke="${TRAIT}" stroke-width="3"/>
      <circle cx="60" cy="46" r="26" fill="${p.peau}" stroke="${TRAIT}" stroke-width="3"/>
      ${cheveux}
      <ellipse class="perso-oeil" cx="50" cy="48" rx="3" ry="4" fill="${TRAIT}"/><ellipse class="perso-oeil" cx="70" cy="48" rx="3" ry="4" fill="${TRAIT}"/>
      ${p.lunettes ? `<circle cx="50" cy="48" r="8" fill="none" stroke="${TRAIT}" stroke-width="2.5"/><circle cx="70" cy="48" r="8" fill="none" stroke="${TRAIT}" stroke-width="2.5"/><line x1="58" y1="48" x2="62" y2="48" stroke="${TRAIT}" stroke-width="2.5"/>` : ''}
      ${p.moustache ? `<path d="M48 58 Q60 52 72 58 Q66 62 60 59 Q54 62 48 58Z" fill="#6f6f6f" stroke="${TRAIT}" stroke-width="2"/>` : ''}
      <path class="perso-bouche" d="M52 62 Q60 68 68 62" stroke="${TRAIT}" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>
  </g>
</svg>`
}

// --- Les décors ------------------------------------------------------------------------------
const fenetre = (x, y, l, ht) => `
  <g>
    <rect x="${x}" y="${y}" width="${l}" height="${ht}" rx="6" fill="#bfe3f5" stroke="${TRAIT}" stroke-width="5"/>
    <polygon points="${x + 4},${y + ht - 4} ${x + l * 0.28},${y + ht * 0.38} ${x + l * 0.5},${y + ht - 4}" fill="#7d93a8"/>
    <polygon points="${x + l * 0.3},${y + ht - 4} ${x + l * 0.62},${y + ht * 0.22} ${x + l - 4},${y + ht - 4}" fill="#6a8199"/>
    <polygon points="${x + l * 0.62},${y + ht * 0.22} ${x + l * 0.55},${y + ht * 0.36} ${x + l * 0.6},${y + ht * 0.33} ${x + l * 0.66},${y + ht * 0.38} ${x + l * 0.7},${y + ht * 0.33}" fill="#fff"/>
    <polygon points="${x + l * 0.28},${y + ht * 0.38} ${x + l * 0.23},${y + ht * 0.5} ${x + l * 0.3},${y + ht * 0.47} ${x + l * 0.34},${y + ht * 0.5}" fill="#fff"/>
    <rect x="${x + 4}" y="${y + ht * 0.82}" width="${l - 8}" height="${ht * 0.18 - 4}" fill="#6fae5c"/>
    <line x1="${x + l / 2}" y1="${y}" x2="${x + l / 2}" y2="${y + ht}" stroke="${TRAIT}" stroke-width="4"/>
    <line x1="${x}" y1="${y + ht * 0.45}" x2="${x + l}" y2="${y + ht * 0.45}" stroke="${TRAIT}" stroke-width="4"/>
  </g>`
const plante = (x, y) => `
  <g><path d="M${x} ${y} q-24 -40 -6 -70 q4 30 6 40 q2 -40 22 -60 q-4 40 -10 60 q14 -20 30 -22 q-16 20 -22 52z" fill="#3f9a5a" stroke="${TRAIT}" stroke-width="3"/>
  <path d="M${x - 22} ${y} h44 l-6 40 h-32z" fill="#c4512b" stroke="${TRAIT}" stroke-width="3"/></g>`
const horloge = (x, y) => `
  <g><circle cx="${x}" cy="${y}" r="26" fill="#fffdf9" stroke="${TRAIT}" stroke-width="4"/><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 16}" stroke="${TRAIT}" stroke-width="3"/><line x1="${x}" y1="${y}" x2="${x + 11}" y2="${y + 4}" stroke="${TRAIT}" stroke-width="3"/></g>`
const panneau = (x, y, texte, l = 180) => `
  <g><rect x="${x}" y="${y}" width="${l}" height="40" rx="6" fill="#0a0a0a" stroke="${TRAIT}" stroke-width="3"/><text x="${x + l / 2}" y="${y + 27}" text-anchor="middle" class="decor-panneau" style="font-size:${Math.min(22, (l - 24) / (texte.length * 0.78))}px">${texte}</text></g>`
const comptoir = (x, y, l) => `
  <g><rect x="${x}" y="${y}" width="${l}" height="150" fill="#b5763d" stroke="${TRAIT}" stroke-width="4"/>
  <rect x="${x - 12}" y="${y - 16}" width="${l + 24}" height="20" rx="4" fill="#d6964f" stroke="${TRAIT}" stroke-width="4"/>
  <rect x="${x + 20}" y="${y + 24}" width="${l - 40}" height="90" rx="6" fill="none" stroke="#8d5a2b" stroke-width="4"/></g>`
const bureau = (x, y, l) => `
  <g><rect x="${x - 10}" y="${y}" width="${l + 20}" height="18" rx="4" fill="#8d6a4a" stroke="${TRAIT}" stroke-width="4"/>
  <rect x="${x}" y="${y + 18}" width="14" height="120" fill="#6f5238" stroke="${TRAIT}" stroke-width="3"/>
  <rect x="${x + l - 14}" y="${y + 18}" width="14" height="120" fill="#6f5238" stroke="${TRAIT}" stroke-width="3"/>
  <rect x="${x + l - 140}" y="${y + 18}" width="126" height="80" fill="#7c5c40" stroke="${TRAIT}" stroke-width="3"/></g>`
const etagere = (x, y, l, couleurs) => {
  let s = `<rect x="${x}" y="${y}" width="${l}" height="12" fill="#8d6a4a" stroke="${TRAIT}" stroke-width="3"/>`
  let cx = x + 8
  couleurs.forEach((c, i) => {
    const ht = 52 + ((i * 7) % 14)
    s += `<rect x="${cx}" y="${y - ht}" width="22" height="${ht}" rx="2" fill="${c}" stroke="${TRAIT}" stroke-width="2.5"/><rect x="${cx + 5}" y="${y - ht + 12}" width="12" height="6" fill="#fff" opacity=".7"/>`
    cx += 26
  })
  return s
}
const chaise = (x, y) => `
  <g><rect x="${x}" y="${y}" width="60" height="70" rx="10" fill="#1f5fa8" stroke="${TRAIT}" stroke-width="3"/>
  <rect x="${x - 4}" y="${y + 60}" width="68" height="16" rx="6" fill="#2b72c2" stroke="${TRAIT}" stroke-width="3"/>
  <rect x="${x + 4}" y="${y + 76}" width="8" height="40" fill="${TRAIT}"/><rect x="${x + 48}" y="${y + 76}" width="8" height="40" fill="${TRAIT}"/></g>`
const voiture = (x, y) => `
  <g><path d="M${x} ${y + 60} q0 -26 30 -30 l40 -34 h100 l46 34 q40 4 44 30 v20 h-260z" fill="#e51f48" stroke="${TRAIT}" stroke-width="4"/>
  <path d="M${x + 80} ${y + 2} h86 l34 26 h-150z" fill="#bfe3f5" stroke="${TRAIT}" stroke-width="3"/>
  <circle cx="${x + 62}" cy="${y + 82}" r="22" fill="#2b2b2b" stroke="${TRAIT}" stroke-width="4"/><circle cx="${x + 62}" cy="${y + 82}" r="8" fill="#aaa"/>
  <circle cx="${x + 208}" cy="${y + 82}" r="22" fill="#2b2b2b" stroke="${TRAIT}" stroke-width="4"/><circle cx="${x + 208}" cy="${y + 82}" r="8" fill="#aaa"/></g>`
const outils = (x, y) => `
  <g><rect x="${x}" y="${y}" width="200" height="120" rx="6" fill="#9aa3ad" stroke="${TRAIT}" stroke-width="4"/>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${x + 16 + i * 26}" y="${y + 16}" width="8" height="${50 + (i % 3) * 14}" rx="3" fill="${['#e51f48', '#1b1b1b', '#f5b301', '#1f5fa8'][i % 4]}"/>`).join('')}</g>`

const tonneau = (x, y) => `
  <g><ellipse cx="${x}" cy="${y}" rx="52" ry="40" fill="#8d5a2b" stroke="${TRAIT}" stroke-width="4"/>
  <ellipse cx="${x}" cy="${y}" rx="34" ry="26" fill="#a86d36" stroke="${TRAIT}" stroke-width="3"/>
  <line x1="${x - 52}" y1="${y}" x2="${x + 52}" y2="${y}" stroke="${TRAIT}" stroke-width="3"/><circle cx="${x}" cy="${y}" r="5" fill="${TRAIT}"/></g>`
const casier = (x, y) => {
  let s = `<rect x="${x}" y="${y}" width="220" height="150" fill="#6f5238" stroke="${TRAIT}" stroke-width="4"/>`
  for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) s += `<circle cx="${x + 20 + c * 36}" cy="${y + 22 + r * 36}" r="11" fill="${(r + c) % 3 ? '#2f4a2a' : '#7a1f3d'}" stroke="${TRAIT}" stroke-width="2"/>`
  return s
}
const porteCles = (x, y) => {
  let s = `<rect x="${x}" y="${y}" width="200" height="120" rx="6" fill="#8d6a4a" stroke="${TRAIT}" stroke-width="4"/>`
  for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) s += `<circle cx="${x + 24 + c * 38}" cy="${y + 26 + r * 52}" r="4" fill="#f5b301"/><path d="M${x + 24 + c * 38} ${y + 30 + r * 52} v18 h6" stroke="#f5b301" stroke-width="4" fill="none"/>`
  return s
}
const miroir = (x, y) => `
  <g><rect x="${x}" y="${y}" width="150" height="190" rx="75" fill="#d7ecf5" stroke="${TRAIT}" stroke-width="5"/>
  <path d="M${x + 30} ${y + 60} q20 -30 50 -36" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/>
  ${[0, 1, 2, 3, 4].map((i) => `<circle cx="${x + 15 + i * 30}" cy="${y - 10}" r="6" fill="#fff4a8" stroke="${TRAIT}" stroke-width="2"/>`).join('')}</g>`
const fauteuil = (x, y) => `
  <g><rect x="${x}" y="${y}" width="90" height="70" rx="14" fill="#1b1b1b"/><rect x="${x + 8}" y="${y + 60}" width="74" height="22" rx="8" fill="#2b2b2b" stroke="${TRAIT}" stroke-width="3"/>
  <rect x="${x + 38}" y="${y + 82}" width="14" height="40" fill="#9aa3ad"/><ellipse cx="${x + 45}" cy="${y + 126}" rx="40" ry="8" fill="#9aa3ad"/></g>`
const affiche = (x, y, couleur) => `
  <g><rect x="${x}" y="${y}" width="110" height="140" fill="#fffdf9" stroke="${TRAIT}" stroke-width="4"/>
  <rect x="${x + 10}" y="${y + 10}" width="90" height="70" fill="${couleur}"/>
  <path d="M${x + 30} ${y + 70} v-25 l25 -20 l25 20 v25z" fill="#fffdf9" stroke="${TRAIT}" stroke-width="3"/>
  <rect x="${x + 14}" y="${y + 92}" width="80" height="8" fill="#d6ccbf"/><rect x="${x + 14}" y="${y + 108}" width="56" height="8" fill="#d6ccbf"/></g>`
const velo = (x, y) => `
  <g fill="none" stroke="${TRAIT}" stroke-width="5"><circle cx="${x}" cy="${y}" r="32"/><circle cx="${x + 100}" cy="${y}" r="32"/>
  <path d="M${x} ${y} l35 -50 h45 l20 50 M${x + 35} ${y - 50} l18 50 l27 -50" stroke="#1f7a4d"/><path d="M${x + 25} ${y - 60} h20 M${x + 80} ${y - 50} l-4 -16 h14" /></g>`
const carton = (x, y, l = 90, ht = 70) => `
  <g><rect x="${x}" y="${y}" width="${l}" height="${ht}" fill="#c9a06a" stroke="${TRAIT}" stroke-width="3"/><rect x="${x + l / 2 - 8}" y="${y}" width="16" height="${ht}" fill="#e4c48f"/></g>`
const dent = (x, y) => `
  <g><rect x="${x}" y="${y}" width="140" height="160" rx="10" fill="#fffdf9" stroke="${TRAIT}" stroke-width="4"/>
  <path d="M${x + 40} ${y + 40} q30 -18 60 0 q10 30 -4 60 q-6 26 -14 20 q-6 -20 -12 -20 q-6 0 -12 20 q-8 6 -14 -20 q-14 -30 -4 -60z" fill="#fff" stroke="${TRAIT}" stroke-width="3"/>
  <text x="${x + 70}" y="${y + 148}" text-anchor="middle" class="decor-cadre petit">Brossez 2× par jour</text></g>`
const vitrine = (x, y, l) => `
  <g><rect x="${x}" y="${y}" width="${l}" height="140" fill="#6f4a2e" stroke="${TRAIT}" stroke-width="4"/>
  <rect x="${x + 10}" y="${y - 70}" width="${l - 20}" height="70" fill="#d7ecf5" opacity=".8" stroke="${TRAIT}" stroke-width="3"/>
  ${Array.from({ length: Math.floor((l - 40) / 34) }, (_, i) => `<rect x="${x + 22 + i * 34}" y="${y - 30}" width="24" height="18" rx="4" fill="${['#5a3a28', '#8a4b2a', '#e51f48', '#f5b301'][i % 4]}" stroke="${TRAIT}" stroke-width="2"/>`).join('')}</g>`

const MUR = { reception: '#f3e6d3', hotel: '#f6e7d0', cabinet: '#e6f3f4', chocolaterie: '#f3e2d3', bureau: '#f0eadf', cave: '#e2d3bd', salon: '#fbe3ea', regie: '#e8eef3', boutique: '#e3f3ea' }

export function decor(lieu) {
  const mur = MUR[lieu] || MUR.reception
  const sol = lieu === 'cave' ? '#8f7a62' : '#c9a77c'
  let s = `<svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" class="decor-svg" aria-hidden="true">
  <rect width="960" height="540" fill="${mur}"/>
  <rect y="330" width="960" height="50" fill="rgba(0,0,0,.05)"/>
  <rect y="380" width="960" height="160" fill="${sol}"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<line x1="${i * 130}" y1="380" x2="${i * 130 - 60}" y2="540" stroke="rgba(0,0,0,.12)" stroke-width="3"/>`).join('')}
  <line x1="0" y1="380" x2="960" y2="380" stroke="${TRAIT}" stroke-width="4"/>`
  // Le coin en haut à droite reste libre : c'est là que se trouve OpenAI.
  switch (lieu) {
    case 'reception':
      s += fenetre(50, 60, 220, 170) + horloge(620, 90) + panneau(310, 40, 'GARAGE DES ALPES', 240) + comptoir(310, 340, 420) + plante(840, 380)
      break
    case 'hotel':
      s += fenetre(600, 120, 200, 150) + porteCles(320, 220) + chaise(60, 300) + chaise(140, 300) + comptoir(560, 350, 340) + plante(880, 380)
      break
    case 'cabinet':
      s += fenetre(40, 60, 190, 150) + panneau(480, 40, 'CABINET DENTAIRE', 260) + dent(780, 150) + comptoir(480, 340, 300) + plante(260, 380)
      break
    case 'chocolaterie':
      s += fenetre(40, 50, 180, 150) + panneau(260, 40, 'CHOCOLATERIE BONNET', 300) + etagere(600, 170, 300, ['#5a3a28', '#8a4b2a', '#e51f48', '#5a3a28', '#f5b301', '#8a4b2a', '#5a3a28', '#e51f48', '#8a4b2a', '#5a3a28', '#f5b301']) + vitrine(250, 340, 420)
      break
    case 'bureau':
      s += fenetre(40, 50, 200, 160) + etagere(680, 190, 220, ['#1f5fa8', '#f5b301', '#e51f48', '#1f7a4d', '#7a4bb5', '#c4512b', '#1b1b1b', '#1f5fa8']) + bureau(240, 340, 560) + horloge(620, 70)
      break
    case 'cave':
      s += casier(330, 140) + panneau(310, 40, 'DOMAINE DES TROIS LACS', 300) + tonneau(160, 300) + tonneau(160, 220) + tonneau(800, 300) + tonneau(800, 220)
      break
    case 'salon':
      s += miroir(560, 110) + miroir(760, 130) + fauteuil(590, 330) + fauteuil(790, 340) + panneau(80, 40, 'SALON CAROLINE', 240) + plante(60, 380)
      break
    case 'regie':
      s += panneau(60, 40, 'RÉGIE DU LÉMAN', 240) + affiche(60, 110, '#1f5fa8') + affiche(190, 110, '#f5b301') + affiche(320, 110, '#1f7a4d') + bureau(300, 350, 420) + plante(900, 380)
      break
    case 'boutique':
      s += velo(80, 330) + velo(240, 330) + carton(600, 310) + carton(700, 310) + carton(650, 240) + bureau(560, 380, 340)
      break
  }
  return s + '</svg>'
}
