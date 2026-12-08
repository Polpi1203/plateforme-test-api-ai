// Petites aides pour fabriquer l'interface, sans bibliothèque.

// h('div', { class: 'carte', onclick: fn }, 'texte', autreElement…)
export function h(tag, attrs = {}, ...enfants) {
  const el = document.createElement(tag)
  for (const [cle, val] of Object.entries(attrs || {})) {
    if (val === undefined || val === null || val === false) continue
    if (cle.startsWith('on') && typeof val === 'function') el.addEventListener(cle.slice(2), val)
    else if (cle === 'class') el.className = val
    else if (cle === 'html') el.innerHTML = val
    else if (cle === 'style' && typeof val === 'object') Object.assign(el.style, val)
    else if (val === true) el.setAttribute(cle, '')
    else el.setAttribute(cle, val)
  }
  ajouter(el, enfants)
  return el
}
function ajouter(el, enfants) {
  for (const e of enfants.flat(Infinity)) {
    if (e === undefined || e === null || e === false) continue
    el.append(e instanceof Node ? e : document.createTextNode(String(e)))
  }
}
export function vider(el, ...enfants) {
  el.replaceChildren()
  ajouter(el, enfants)
  return el
}

// Nombres à la suisse : 1'234.56
export const nombre = (n, dec = 0) =>
  n === undefined || n === null || Number.isNaN(n)
    ? '–'
    : Number(n).toLocaleString('fr-CH', { minimumFractionDigits: dec, maximumFractionDigits: dec })

export function dollars(usd) {
  if (usd === undefined || usd === null) return '–'
  if (usd === 0) return '0 $'
  if (usd < 0.01) return `${nombre(usd * 100, 3)} ct $`
  return `${nombre(usd, usd < 1 ? 4 : 2)} $`
}
export const secondes = (ms) => (ms === undefined ? '–' : ms < 1000 ? `${ms} ms` : `${nombre(ms / 1000, 1)} s`)

// Mémoire du navigateur (missions cochées, clé, réglages)
export const memoire = {
  lire: (cle, defaut) => {
    try {
      const v = localStorage.getItem('labo:' + cle)
      return v === null ? defaut : JSON.parse(v)
    } catch {
      return defaut
    }
  },
  ecrire: (cle, val) => localStorage.setItem('labo:' + cle, JSON.stringify(val)),
}

// JSON en couleur, avec les très longs textes (PDF encodés, vecteurs) coupés pour rester lisibles.
export function jsonEnCouleur(objet) {
  const texte = JSON.stringify(objet, remplacerLongs, 2) ?? 'null'
  const echappe = texte.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  return echappe.replace(
    /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
    (m) => {
      if (m.includes('⟨coupé')) return `<span class="coupe">${m}</span>`
      if (/^"/.test(m)) return /:$/.test(m) ? `<span class="k">${m}</span>` : `<span class="s">${m}</span>`
      if (/true|false|null/.test(m)) return `<span class="b">${m}</span>`
      return `<span class="n">${m}</span>`
    },
  )
}
function remplacerLongs(cle, val) {
  if (typeof val === 'string' && val.length > 600 && /^data:|^[A-Za-z0-9+/=]{600,}/.test(val.slice(0, 700))) {
    return `${val.slice(0, 60)}… ⟨coupé pour l’affichage : ${nombre(val.length)} caractères au total⟩`
  }
  if (Array.isArray(val) && val.length > 24 && val.every((x) => typeof x === 'number')) {
    return [...val.slice(0, 6), `⟨coupé pour l’affichage : ${nombre(val.length)} nombres au total⟩`]
  }
  return val
}

// Le bloc « guide » en tête de chaque atelier : ce qu'on va voir, les missions, le fichier à ouvrir.
export function guide({ id, voir, missions, fichier, retenir }) {
  const faites = new Set(memoire.lire(`missions:${id}`, []))
  const liste = h('ol', { class: 'missions' })
  missions.forEach((m, i) => {
    const li = h(
      'li',
      {
        class: faites.has(i) ? 'fait' : '',
        onclick: () => {
          faites.has(i) ? faites.delete(i) : faites.add(i)
          memoire.ecrire(`missions:${id}`, [...faites])
          li.classList.toggle('fait')
        },
      },
      h('span', { class: 'case' }, '✓'),
      h('span', { class: 'texte' }, h('span', { class: 'num' }, String(i + 1).padStart(2, '0')), ' ', ...(Array.isArray(m) ? m : [m])),
    )
    liste.append(li)
  })
  return h(
    'div',
    { class: 'guide' },
    h(
      'div',
      { class: 'carte' },
      h('h3', {}, 'Ce que vous allez voir'),
      h('p', {}, voir),
      retenir && h('h3', { style: { marginTop: '16px' } }, 'À retenir'),
      retenir && h('ul', { class: 'a-retenir' }, retenir.map((r) => h('li', {}, r))),
      fichier &&
        h(
          'p',
          { class: 'discret', style: { marginTop: '14px' } },
          'Pour aller plus loin, ouvrez dans l’éditeur : ',
          h('span', { class: 'fichier' }, fichier),
        ),
    ),
    h('div', { class: 'carte' }, h('h3', {}, 'Vos missions'), liste),
  )
}

export function enTete(surtitre, titre, chapeau) {
  return h('header', {}, h('p', { class: 'surtitre' }, surtitre), h('h1', { style: { marginTop: '6px' } }, titre), chapeau && h('p', { class: 'chapeau' }, chapeau))
}

export function erreurApi(resultat) {
  const msg = resultat?.reponse?.error?.message || resultat?.reponse?.erreur || resultat?.erreur || 'Erreur inconnue'
  const code = resultat?.statut
  const aide = {
    401: 'La clé est absente ou fausse. Cliquez sur « Clé API » en haut à droite.',
    403: 'La clé n’a pas accès à ce modèle ou à cette fonction.',
    404: 'Adresse ou modèle introuvable : le nom du modèle est peut-être mal écrit.',
    429: 'Trop d’appels ou plus de crédit sur la clé. Attendez un peu, ou prévenez l’enseignant.',
    400: 'La requête est mal formée : lisez le message, il dit quel champ pose problème.',
  }[code]
  return h('div', { class: 'erreur' }, h('b', {}, `Erreur ${code ?? ''} · `), msg, aide && h('div', { class: 'petit', style: { marginTop: '4px' } }, aide))
}
