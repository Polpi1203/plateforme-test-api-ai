// Un petit éditeur de JSON : numéros de ligne, tabulation, vérification en direct
// et un message en français quand le JSON ne se lit pas.

import { h } from '../js/ui.js'

export function editeur({ valeur = '', lignes = 18, surChangement = () => {}, lectureSeule = false } = {}) {
  const numeros = h('div', { class: 'ed-numeros', 'aria-hidden': 'true' })
  const zone = h('textarea', { class: 'ed-zone', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'off', rows: lignes })
  if (lectureSeule) zone.readOnly = true
  zone.value = valeur
  const etat = h('div', { class: 'ed-etat' })
  const element = h('div', { class: 'editeur' + (lectureSeule ? ' lecture' : '') }, h('div', { class: 'ed-corps' }, numeros, zone), etat)

  let ligneErreur = null
  function dessinerNumeros() {
    const n = zone.value.split('\n').length
    numeros.replaceChildren(...Array.from({ length: n }, (_, i) => h('span', { class: i + 1 === ligneErreur ? 'err' : '' }, String(i + 1))))
    numeros.scrollTop = zone.scrollTop
  }
  function verifier() {
    const a = analyser(zone.value)
    ligneErreur = a.ok ? null : a.ligne
    etat.className = 'ed-etat ' + (a.ok ? 'ok' : 'ko')
    etat.textContent = a.ok ? 'JSON valide' : `Ligne ${a.ligne} : ${a.message}`
    dessinerNumeros()
    return a
  }

  zone.addEventListener('input', () => {
    verifier()
    surChangement(zone.value)
  })
  zone.addEventListener('scroll', () => (numeros.scrollTop = zone.scrollTop))
  zone.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !lectureSeule) {
      e.preventDefault()
      const { selectionStart: d, selectionEnd: f } = zone
      zone.setRangeText('  ', d, f, 'end')
      zone.dispatchEvent(new Event('input'))
    }
  })
  verifier()

  return {
    element,
    zone,
    lire: () => zone.value,
    ecrire(texte) {
      zone.value = texte
      verifier()
      surChangement(texte)
    },
    analyser: verifier,
    formater() {
      const a = analyser(zone.value)
      if (a.ok) this.ecrire(JSON.stringify(a.valeur, null, 2))
      return a
    },
    allerLigne(n) {
      const debut = zone.value.split('\n').slice(0, n - 1).join('\n').length + (n > 1 ? 1 : 0)
      const fin = debut + (zone.value.split('\n')[n - 1] ?? '').length
      zone.focus()
      zone.setSelectionRange(debut, fin)
      const hauteurLigne = parseFloat(getComputedStyle(zone).lineHeight) || 20
      zone.scrollTop = Math.max(0, (n - 4) * hauteurLigne)
    },
  }
}

// Lit le JSON ; en cas d'erreur, trouve la ligne et traduit le message.
export function analyser(texte) {
  try {
    return { ok: true, valeur: JSON.parse(texte) }
  } catch (e) {
    const brut = String(e.message)
    let ligne = Number(brut.match(/line (\d+)/)?.[1])
    const pos = Number(brut.match(/position (\d+)/)?.[1])
    if (!ligne && !Number.isNaN(pos)) ligne = texte.slice(0, pos).split('\n').length
    if (!ligne) ligne = texte.split('\n').length
    return { ok: false, ligne, message: traduire(brut, texte), brut }
  }
}

function traduire(msg, texte) {
  if (/[“”«»]/.test(texte)) return 'des guillemets « » ou “ ” : en JSON, seulement des guillemets droits "'
  if (/Unexpected end of JSON input/i.test(msg)) return 'le JSON s’arrête trop tôt : il manque une accolade } ou un crochet ] à la fin'
  if (/double-quoted property name|property name or '}'/i.test(msg)) return 'un nom de champ doit être entre guillemets droits ", ou il y a une virgule en trop juste avant'
  if (/after property value/i.test(msg)) return 'il manque une virgule entre deux champs, ou une accolade }'
  if (/after array element/i.test(msg)) return 'il manque une virgule entre deux éléments de la liste, ou un crochet ]'
  if (/Unterminated string/i.test(msg)) return 'un texte n’est pas fermé : il manque un guillemet "'
  if (/control character/i.test(msg)) return 'un retour à la ligne à l’intérieur d’un texte : écrivez \\n à la place'
  if (/non-whitespace character after JSON/i.test(msg)) return 'il reste quelque chose après la dernière accolade }'
  if (/Unexpected token/i.test(msg)) return 'un caractère inattendu à cet endroit'
  return msg
}
