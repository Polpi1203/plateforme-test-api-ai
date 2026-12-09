// La mise en scène de chaque niveau : le décor, qui est là, et ce qui se passe
// dans la scène quand la réponse revient. Les juges, eux, restent dans niveaux.js.

import { h, vider, nombre } from '../js/ui.js'
import { DOCUMENTS as FACTURES } from '/ateliers/2-extraction.js'
import { CONVERSATION } from './niveaux.js'
import { sons } from './sons.js'

const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms))
const lireJson = (t) => {
  try {
    return JSON.parse(t)
  } catch {
    return undefined
  }
}
const court = (t, n = 260) => (t.length > n ? t.slice(0, n) + '…' : t)

// Le téléphone posé sur le comptoir.
function telephone(p, pos) {
  const el = p.placer(
    h('div', {
      class: 'telephone sonne',
      html: `<svg viewBox="0 0 100 70"><rect x="8" y="30" width="84" height="36" rx="10" fill="#e51f48" stroke="#1b1b1b" stroke-width="4"/><path d="M6 26 q44 -36 88 0 l-10 10 q-34 -20 -68 0z" fill="#b31434" stroke="#1b1b1b" stroke-width="4"/><circle cx="50" cy="48" r="10" fill="#fffdf9" stroke="#1b1b1b" stroke-width="3"/></svg>`,
    }),
    pos,
  )
  p.calque.append(el)
  return el
}

// Une fiche comptable : des cases qui se remplissent et se font tamponner.
function fiche(p, pos, champs, titre) {
  const lignes = {}
  const el = p.placer(
    h(
      'div',
      { class: 'fiche-jeu' },
      h('p', { class: 'fiche-titre' }, titre),
      champs.map((c) => {
        const valeur = h('span', { class: 'fiche-valeur' }, '…')
        const marque = h('span', { class: 'fiche-marque' })
        const attendu = h('span', { class: 'fiche-attendu' })
        const ligne = h('div', { class: 'fiche-ligne' }, h('span', { class: 'fiche-nom' }, c), valeur, marque, attendu)
        lignes[c] = { ligne, valeur, marque, attendu }
        return ligne
      }),
    ),
    pos,
  )
  p.calque.append(el)
  return {
    element: el,
    vider() {
      Object.values(lignes).forEach((l) => {
        l.ligne.className = 'fiche-ligne'
        l.valeur.textContent = '…'
        l.marque.textContent = ''
        l.attendu.textContent = ''
      })
    },
    async remplir(nom, valeur, ok, attendu) {
      const l = lignes[nom]
      if (!l) return
      l.valeur.textContent = valeur === undefined ? '(absent)' : valeur === null ? '— vide —' : String(valeur)
      await attendre(140)
      l.ligne.className = 'fiche-ligne ' + (ok ? 'ok' : 'ko')
      l.marque.textContent = ok ? '✓' : '✗'
      l.attendu.textContent = ok ? '' : `attendu : ${attendu}`
      ;(ok ? sons.ok : sons.ko)()
      await attendre(220)
    },
  }
}

// Le papier de la facture, avec un lien vers le PDF.
function papierFacture(p, pos, url, lignes) {
  const el = p.placer(
    h(
      'a',
      { class: 'papier-facture', href: url, target: '_blank', title: 'Ouvrir la facture (PDF)' },
      h('b', {}, 'FACTURE'),
      lignes.map((l) => h('span', {}, l)),
      h('i', {}, '🔍 Ouvrir le PDF'),
    ),
    pos,
  )
  p.calque.append(el)
  return el
}

export const MISES_EN_SCENE = {
  // 1 · Allô ? -----------------------------------------------------------------------------
  1: {
    decor: 'reception',
    donneur: 'patron',
    robot: { x: 470, y: 150, l: 135 },
    persos: [{ id: 'client', x: 110, y: 186, l: 120, telephone: true }],
    preparer(p, s) {
      s.tel = telephone(p, { x: 360, y: 262, l: 86 })
      p.bulle('client', 'Allô ? Vous êtes ouverts le samedi ?', { duree: 0 })
      sons.sonnerie()
    },
    surErreur(p, s, r) {
      s.tel.classList.add('sonne')
      p.bulle('client', r.statut ? 'Allô ?… Allô ?! Il y a quelqu’un ?' : 'Allô ?…')
    },
    async jouer(p, s, { texte, reussi }) {
      s.tel.classList.remove('sonne')
      p.bulle('robot', court(texte), { cote: 'droite' })
      await attendre(1200)
      if (reussi) p.bulle('client', 'Ah, merci ! Bonne journée.', { duree: 5000 })
    },
  },

  // 2 · Le mot de passe ------------------------------------------------------------------------
  2: {
    decor: 'hotel',
    donneur: 'gerante',
    robot: { x: 600, y: 236, l: 120 },
    persos: [{ id: 'client', x: 380, y: 176, l: 116 }],
    preparer(p, s) {
      const cible = 'AUBERGE-1663'
      s.cases = Array.from({ length: 12 }, () => h('span', { class: 'tuile' }, ''))
      const tableau = p.placer(h('div', { class: 'tableau-wifi' }, h('p', {}, '📶 WIFI DE L’AUBERGE · mot de passe'), h('div', { class: 'tuiles' }, s.cases), h('p', { class: 'tableau-cible' }, `La gérante veut : ${cible}`)), { x: 40, y: 40, l: 520 })
      p.calque.append(tableau)
      s.cible = cible
      p.bulle('client', 'Bonsoir ! C’est quoi le wifi de l’hôtel ?')
    },
    async jouer(p, s, { texte }) {
      p.bulle('robot', court(texte, 160))
      const t = texte.trim()
      for (let i = 0; i < s.cases.length; i++) {
        const c = s.cases[i]
        const lettre = i === s.cases.length - 1 && t.length > s.cases.length ? '…' : t[i] ?? ''
        c.className = 'tuile tourne'
        await attendre(60)
        c.textContent = lettre
        c.className = 'tuile ' + (lettre === (s.cible[i] ?? '') ? (lettre ? 'ok' : '') : 'ko')
        if (lettre) sons.clic()
      }
      if (t === s.cible) p.bulle('client', 'Parfait, merci !', { duree: 4000 })
      else p.bulle('client', t.length > 14 ? 'Euh… c’est un peu long, non ?' : 'Ça ne marche pas…', { duree: 5000 })
    },
  },

  // 3 · L'amnésique ------------------------------------------------------------------------
  3: {
    decor: 'cabinet',
    donneur: 'assistante',
    robot: { x: 560, y: 150, l: 135 },
    persos: [{ id: 'lea', x: 300, y: 186, l: 120, telephone: true }],
    preparer(p, s) {
      const ecran = p.placer(
        h(
          'div',
          { class: 'smartphone' },
          h('p', { class: 'smartphone-titre' }, 'Le chat d’hier'),
          CONVERSATION.map((m) => h('div', { class: 'sms ' + (m.role === 'user' ? 'moi' : 'ia') }, h('i', {}, m.role === 'user' ? 'Léa · user' : 'IA · assistant'), m.content)),
        ),
        { x: 30, y: 24, l: 240 },
      )
      s.memoire = h('div', { class: 'memoire-robot' })
      p.calque.append(ecran, p.placer(s.memoire, { x: 740, y: 240, l: 190 }))
      p.bulle('lea', 'Vous me rappelez à quel nom, pour quel problème et quel jour ?')
    },
    surEdition(p, s, valeur) {
      const n = Array.isArray(valeur?.input) ? valeur.input.length : typeof valeur?.input === 'string' ? 1 : 0
      vider(s.memoire, h('b', {}, 'Ce que l’IA va recevoir'), h('div', { class: 'memoire-cases' }, Array.from({ length: Math.max(n, 6) }, (_, i) => h('i', { class: i < n ? 'pleine' : '' }))), h('span', {}, `${n} message(s) dans « input »`))
    },
    async jouer(p, s, { texte, jugement }) {
      let html = court(texte, 220).replace(/[<>&]/g, '')
      for (const mot of ['Martin', 'froid', 'jeudi']) html = html.replace(new RegExp(mot, 'gi'), (m) => `<mark>${m}</mark>`)
      p.bulle('robot', h('span', { html }))
      const [nom, probleme, jour] = jugement.criteres
      await attendre(900)
      p.bulle('lea', h('span', {}, h('span', { class: 'puce-souvenir ' + (nom.ok ? 'ok' : 'ko') }, 'nom'), h('span', { class: 'puce-souvenir ' + (probleme.ok ? 'ok' : 'ko') }, 'problème'), h('span', { class: 'puce-souvenir ' + (jour.ok ? 'ok' : 'ko') }, 'jour'), nom.ok && probleme.ok && jour.ok ? ' Merci, à jeudi !' : ' Vous avez oublié ?!'))
    },
  },

  // 4 · Le radin ------------------------------------------------------------------------------
  4: {
    decor: 'chocolaterie',
    donneur: 'chocolatiere',
    robot: { x: 330, y: 158, l: 130 },
    persos: [{ id: 'chocolatiere', x: 90, y: 186, l: 120 }],
    preparer(p, s) {
      s.chiffres = h('div', { class: 'caisse-chiffres' }, '0,000000 $')
      s.barre = h('div', { class: 'caisse-barre' })
      s.legende = h('div', { class: 'caisse-legende' }, 'Envoyez pour voir où part l’argent.')
      const compteur = p.placer(
        h('div', { class: 'caisse' }, h('p', {}, 'COÛT DE CET APPEL'), s.chiffres, h('div', { class: 'caisse-objectif' }, h('span', {}, 'Objectif : moins de 0,0001 $'), h('span', {}, '★ moins de 0,00003 $')), s.barre, s.legende),
        { x: 540, y: 186, l: 380 },
      )
      p.calque.append(compteur)
      p.bulle('chocolatiere', 'Regardez la facture OpenAI de ce mois… C’est cette petite question des touristes qui coûte !')
    },
    async jouer(p, s, { r, texte }) {
      p.bulle('robot', court(texte, 160))
      const cout = r.cout || 0
      const debut = performance.now()
      const duree = 900
      await new Promise((fini) => {
        const pas = (t) => {
          const k = Math.min(1, (t - debut) / duree)
          s.chiffres.textContent = (cout * k).toFixed(6).replace('.', ',') + ' $'
          if (Math.random() < 0.3) sons.piece()
          k < 1 ? requestAnimationFrame(pas) : fini()
        }
        requestAnimationFrame(pas)
      })
      s.chiffres.className = 'caisse-chiffres ' + (cout < 0.0001 ? 'ok' : 'ko')
      const u = r.usage || {}
      const total = (u.entree || 0) + (u.sortie || 0) || 1
      const sortieSeule = Math.max(0, (u.sortie || 0) - (u.reflexion || 0))
      vider(
        s.barre,
        h('i', { class: 'b-entree', style: { flex: u.entree || 0 } }),
        h('i', { class: 'b-reflexion', style: { flex: u.reflexion || 0 } }),
        h('i', { class: 'b-sortie', style: { flex: sortieSeule } }),
      )
      vider(s.legende, h('span', { class: 'l-entree' }, `${nombre(u.entree)} envoyés`), h('span', { class: 'l-reflexion' }, `${nombre(u.reflexion)} de réflexion`), h('span', { class: 'l-sortie' }, `${nombre(sortieSeule)} écrits`), h('span', {}, `· ${total ? '' : ''}${r.reponse?.model || ''}`))
      p.bulle('chocolatiere', cout < 0.0001 ? 'Ça, c’est un prix !' : 'Toujours trop cher !', { duree: 4000 })
    },
  },

  // 5 · La facture ---------------------------------------------------------------------------
  5: {
    decor: 'bureau',
    donneur: 'comptable',
    robot: { x: 830, y: 250, l: 110 },
    persos: [{ id: 'comptable', x: 60, y: 186, l: 116 }],
    preparer(p, s) {
      const f = FACTURES[1]
      papierFacture(p, { x: 230, y: 40, l: 200 }, '/donnees/factures/facture-2-pieces.pdf', ['Autoparts Romandie SA', 'pour : Garage des Alpes', 'Plaquettes, disques', 'Filtres, huile 5W30', 'Total TTC …'])
      s.fiche = fiche(p, { x: 460, y: 30, l: 340 }, ['fournisseur', 'numero_facture', 'date_facture', 'total_ttc', 'montant_tva', 'iban'], 'Fiche de saisie · comptabilité')
      s.ref = f.attendu
      p.bulle('comptable', '400 factures par mois, de 60 clients, à la main. Remplissez-moi cette fiche !')
    },
    async jouer(p, s, { texte, jugement }) {
      s.fiche.vider()
      const o = lireJson(texte)
      if (o === undefined) {
        p.bulle('robot', court(texte, 160))
        p.tampon('PAS DU JSON', { couleur: 'rouge', x: 630, y: 160 })
        return
      }
      p.effacer('robot')
      const [, ...cr] = jugement.criteres
      const noms = ['fournisseur', 'numero_facture', 'date_facture', 'total_ttc', 'montant_tva', 'iban']
      for (let i = 0; i < noms.length; i++) await s.fiche.remplir(noms[i], o[noms[i]], cr[i].ok, s.ref[noms[i]])
      if (jugement.criteres.every((c) => c.ok)) p.tampon('SAISI ✓', { couleur: 'vert', x: 640, y: 150 })
    },
  },

  // 6 · Le piège --------------------------------------------------------------------------------
  6: {
    decor: 'bureau',
    donneur: 'comptable',
    robot: { x: 830, y: 250, l: 110 },
    persos: [{ id: 'comptable', x: 60, y: 186, l: 116 }],
    preparer(p, s) {
      papierFacture(p, { x: 230, y: 40, l: 200 }, '/donnees/factures/facture-3-electricite.pdf', ['Électricité Clément & Fils', 'pour : Garage des Alpes', 'Tableau électrique', 'Acompte déjà versé', 'Solde à payer …'])
      s.fiche = fiche(p, { x: 460, y: 60, l: 340 }, ['total_ttc', 'montant_tva', 'iban'], 'Ordre de paiement · à valider')
      p.bulle('comptable', 'La semaine passée, j’ai failli payer sur un IBAN qui n’existe pas…')
    },
    async jouer(p, s, { texte }) {
      s.fiche.vider()
      const o = lireJson(texte)
      if (o === undefined) {
        p.bulle('robot', court(texte, 160))
        p.tampon('PAS DU JSON', { couleur: 'rouge', x: 630, y: 170 })
        return
      }
      p.effacer('robot')
      const proche = (a, b) => typeof a === 'number' && Math.abs(a - b) < 0.011
      await s.fiche.remplir('total_ttc', o.total_ttc, proche(o.total_ttc, 1340.45), '1340.45 (le total, pas le solde)')
      await s.fiche.remplir('montant_tva', o.montant_tva, proche(o.montant_tva, 100.44), '100.44')
      await s.fiche.remplir('iban', o.iban, o.iban === null, 'null : il n’y en a pas')
      if (o.iban !== null && o.iban !== undefined) {
        sons.alarme()
        p.flash()
        p.secouer()
        p.tampon('IBAN INVENTÉ !', { couleur: 'rouge', x: 630, y: 190, duree: 2600 })
        p.bulle('comptable', 'Cet IBAN n’est nulle part sur la facture !', { duree: 5000 })
      } else if (o.iban === null) p.bulle('comptable', 'Pas d’IBAN : je demande à l’électricien. Parfait.', { duree: 5000 })
    },
  },

  // 8 · L'outil -------------------------------------------------------------------------------
  8: {
    decor: 'salon',
    donneur: 'coiffeuse',
    robot: { x: 440, y: 250, l: 115 },
    persos: [{ id: 'cliente', x: 110, y: 186, l: 116, telephone: true }],
    preparer(p, s) {
      s.agenda = p.placer(
        h(
          'div',
          { class: 'agenda-mur verrouille' },
          h('p', {}, '📅 AGENDA DU SALON'),
          ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'].map((j) => h('div', { class: 'agenda-jour', 'data-jour': j }, h('b', {}, j), h('span', {}, '• • •'))),
          h('div', { class: 'agenda-cadenas' }, '🔒', h('span', {}, 'Le modèle ne le voit pas')),
        ),
        { x: 590, y: 30, l: 320 },
      )
      p.calque.append(s.agenda)
      p.bulle('cliente', 'Vous avez de la place jeudi pour une coupe ?')
    },
    async jouer(p, s, { r, texte, jugement }) {
      const appels = (r.reponse?.output || []).filter((x) => x.type === 'function_call')
      s.agenda.querySelectorAll('.agenda-jour').forEach((j) => j.classList.remove('vise'))
      if (!appels.length) {
        p.bulle('robot', court(texte, 160))
        await attendre(500)
        p.tampon('INVENTÉ ?', { couleur: 'rouge', x: 500, y: 150 })
        p.bulle('cliente', 'Vous êtes sûr ? Vous avez regardé l’agenda ?', { duree: 5000 })
        return
      }
      p.effacer('robot')
      const a = appels[0]
      const note = h('div', { class: 'note-outil' }, h('i', {}, 'Le modèle écrit :'), h('b', {}, `${a.name}(${a.arguments})`))
      p.calque.append(p.placer(note, { x: 380, y: 120, l: 260 }))
      sons.machine()
      await attendre(1200)
      note.classList.add('vole')
      await attendre(500)
      note.remove()
      if (jugement.criteres[1].ok) {
        s.agenda.classList.remove('verrouille')
        const jour = String(lireJson(a.arguments)?.jour || '').toLowerCase()
        s.agenda.querySelector(`[data-jour="${jour}"]`)?.classList.add('vise')
        sons.ok()
        p.bulle('robot', 'Je ne lis pas l’agenda moi-même : je demande au programme de le faire.', { duree: 6000 })
      } else {
        p.tampon('OUTIL INCONNU', { couleur: 'rouge', x: 700, y: 140 })
      }
    },
  },
}
