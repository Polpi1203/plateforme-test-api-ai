// Le plateau d'un niveau : la scène dessinée (décor, robot, personnages, bulles),
// l'enveloppe qui part chez OpenAI et revient tamponnée, les voyants des objectifs,
// la console où l'on écrit la requête, et l'en-tête de jeu (étoiles, chrono, son).

import { h, vider, nombre, dollars, secondes, jsonEnCouleur } from '../js/ui.js'
import { texteDe } from '../js/api.js'
import { ROBOT, perso, decor, nomPerso } from './dessins.js'
import { sons, actif as sonActif, basculer as basculerSon } from './sons.js'
import * as M from './moteur.js'

const L = 960
const H = 540
const pc = (v, total) => `${(v / total) * 100}%`
const NUAGE = { x: 800, y: 16, l: 140 }

export function placer(el, { x, y, l, ht }) {
  el.style.left = pc(x, L)
  el.style.top = pc(y, H)
  if (l !== undefined) el.style.width = pc(l, L)
  if (ht !== undefined) el.style.height = pc(ht, H)
  return el
}

export function creerPlateau({ niveau, mise, numero, total }) {
  const id = niveau.id
  const nettoyages = []
  const attendre = (ms) => new Promise((ok) => setTimeout(ok, ms))

  // --- La scène -----------------------------------------------------------------------------
  const scene = h('div', { class: 'scene' })
  const calque = h('div', { class: 'scene-calque' })
  const couche = h('div', { class: 'scene-bulles' })
  scene.innerHTML = decor(mise.decor)

  // Le câble entre le robot et OpenAI.
  const rb = mise.robot || { x: 420, y: 170, l: 130 }
  const depart = { x: rb.x + rb.l / 2, y: rb.y + rb.l * 0.3 }
  const arrivee = { x: NUAGE.x + 10, y: NUAGE.y + 40 }
  const cable = h('div', {
    class: 'scene-cable',
    html: `<svg viewBox="0 0 ${L} ${H}" preserveAspectRatio="none"><path d="M${depart.x} ${depart.y} C ${depart.x + 80} ${depart.y - 140}, ${arrivee.x - 160} ${arrivee.y + 40}, ${arrivee.x} ${arrivee.y}" /></svg>`,
  })
  const nuage = placer(
    h('div', { class: 'nuage-api', title: 'Les serveurs d’OpenAI, à des milliers de kilomètres' }, h('div', { class: 'nuage-serveur' }, h('i'), h('i'), h('i')), h('b', {}, 'OpenAI'), h('span', {}, 'api.openai.com')),
    NUAGE,
  )

  // Le robot.
  const robotEl = placer(h('div', { class: 'robot r-casse', html: ROBOT }), rb)
  const robotTexte = robotEl.querySelector('.robot-texte')
  const robot = {
    element: robotEl,
    etat(nom, ecran = '') {
      robotEl.classList.remove('r-repos', 'r-casse', 'r-pense', 'r-parle', 'r-erreur', 'r-content')
      robotEl.classList.add('r-' + nom)
      robotTexte.textContent = ecran
      robotEl.classList.toggle('avec-texte', Boolean(ecran))
    },
    centre: () => ({ x: rb.x + rb.l / 2, y: rb.y }),
  }

  // Les personnages.
  const persos = {}
  for (const p of mise.persos || []) {
    const el = placer(h('div', { class: 'perso' + (p.miroir ? ' miroir' : ''), html: perso(p.id, { telephone: p.telephone }) }), p)
    persos[p.cle || p.id] = { element: el, ...p, centre: () => ({ x: p.x + p.l / 2, y: p.y }) }
  }

  scene.append(cable, nuage, ...Object.values(persos).map((p) => p.element), robotEl, calque, couche)

  // --- Les bulles de dialogue ---------------------------------------------------------------------
  const bulles = {}
  function bulle(qui, contenu, { x, y, cote, duree = 0, classe = '', nom } = {}) {
    const ancre = qui === 'robot' ? robot.centre() : persos[qui]?.centre() || { x: 480, y: 200 }
    const px = x ?? ancre.x
    const py = y ?? ancre.y + 6
    cote ??= px > 560 ? 'gauche' : 'droite'
    bulles[qui]?.remove()
    const b = h(
      'div',
      { class: `bulle-jeu ${cote} ${classe} ${qui === 'robot' ? 'du-robot' : ''}` },
      nom !== false && h('span', { class: 'bulle-nom' }, nom || (qui === 'robot' ? 'AlpIA 3000' : nomPerso(persos[qui]?.id || qui))),
      typeof contenu === 'string' ? h('span', {}, contenu) : contenu,
    )
    b.style.bottom = pc(H - py, H)
    if (cote === 'droite') b.style.left = pc(px - 30, L)
    else b.style.right = pc(L - px - 30, L)
    couche.append(b)
    bulles[qui] = b
    if (duree) setTimeout(() => bulles[qui] === b && effacer(qui), duree)
    return b
  }
  function effacer(qui) {
    if (!qui) return Object.keys(bulles).forEach(effacer)
    const b = bulles[qui]
    if (!b) return
    b.classList.add('sort')
    setTimeout(() => b.remove(), 250)
    delete bulles[qui]
  }

  // --- Effets -------------------------------------------------------------------------------------
  function secouer(fort = false) {
    scene.classList.remove('secousse', 'secousse-forte')
    void scene.offsetWidth
    scene.classList.add(fort ? 'secousse-forte' : 'secousse')
  }
  function flash(couleur = 'rgba(229,31,72,.35)') {
    const f = h('div', { class: 'scene-flash', style: { background: couleur } })
    scene.append(f)
    setTimeout(() => f.remove(), 700)
  }
  function tampon(texte, { couleur = 'vert', x = 480, y = 260, duree = 1600 } = {}) {
    const t = placer(h('div', { class: `tampon-jeu ${couleur}` }, texte), { x, y })
    calque.append(t)
    sons.tampon()
    setTimeout(() => t.classList.add('sort'), duree)
    setTimeout(() => t.remove(), duree + 400)
    return t
  }
  function relatif(px) {
    const r = scene.getBoundingClientRect()
    return { x: (px.x / L) * r.width, y: (px.y / H) * r.height }
  }

  // --- L'enveloppe : la requête part chez OpenAI et revient avec un code -----------------------------
  async function envoyer(fonction, { chemin = niveau.chemin, methode = 'POST', silencieux = false } = {}) {
    const env = h('div', { class: 'enveloppe' }, h('span', { class: 'env-verbe' }, methode), h('span', { class: 'env-adresse' }, chemin), h('span', { class: 'env-timbre', title: 'La clé' }, '🔑'))
    calque.append(env)
    const a = relatif(depart)
    const b = relatif({ x: NUAGE.x + NUAGE.l / 2, y: NUAGE.y + 40 })
    robot.etat('pense')
    if (!silencieux) sons.envoi()
    const aller = env.animate(
      [
        { transform: `translate(${a.x}px, ${a.y}px) translate(-50%, -50%) scale(.5) rotate(-8deg)`, opacity: 0 },
        { transform: `translate(${(a.x + b.x) / 2}px, ${Math.min(a.y, b.y) - 70}px) translate(-50%, -50%) scale(1) rotate(6deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${b.x}px, ${b.y}px) translate(-50%, -50%) scale(.35) rotate(0deg)`, opacity: 0.2 },
      ],
      { duration: 750, easing: 'ease-in-out', fill: 'forwards' },
    )
    nuage.classList.add('travaille')
    cable.classList.add('actif')
    const [r] = await Promise.all([fonction(), aller.finished])
    nuage.classList.remove('travaille')
    cable.classList.remove('actif')
    const ok = r.ok
    vider(env, h('span', { class: 'env-code ' + (ok ? 'ok' : 'ko') }, String(r.statut || 'ERR')))
    env.classList.add('retour')
    if (!silencieux) sons.retour()
    await env.animate(
      [
        { transform: `translate(${b.x}px, ${b.y}px) translate(-50%, -50%) scale(.35)`, opacity: 0.2 },
        { transform: `translate(${(a.x + b.x) / 2}px, ${Math.min(a.y, b.y) - 50}px) translate(-50%, -50%) scale(1.1) rotate(-5deg)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${a.x}px, ${a.y - 40}px) translate(-50%, -50%) scale(1.25)`, opacity: 1 },
      ],
      { duration: 650, easing: 'ease-in-out', fill: 'forwards' },
    ).finished
    if (!silencieux) sons.tampon()
    env.classList.add('pose')
    setTimeout(() => env.classList.add('sort'), 900)
    setTimeout(() => env.remove(), 1300)
    if (!ok) {
      robot.etat('erreur', String(r.statut || 'ERR'))
      secouer()
      sons.erreur()
    } else robot.etat('parle')
    return r
  }

  // --- Les voyants des objectifs ---------------------------------------------------------------------
  const zoneObjectifs = h('div', { class: 'voyants' })
  let derniers = niveau.objectifs.map((t) => ({ texte: t }))
  let attente = true
  let serieActuelle = 0
  function objectifs(criteres, { enAttente = false } = {}) {
    derniers = criteres
    attente = enAttente
    dessinerObjectifs()
  }
  function serie(n) {
    serieActuelle = n
    dessinerObjectifs()
  }
  function dessinerObjectifs() {
    const f = M.fiche(id)
    vider(
      zoneObjectifs,
      h('span', { class: 'voyants-titre' }, 'Pour réparer'),
      derniers.map((c) => h('span', { class: 'voyant ' + (attente ? 'attente' : c.ok ? 'ok' : 'ko') }, h('i'), c.texte)),
      h('span', { class: 'voyant bonus' + (f.bonus ? ' ok' : '') }, h('b', {}, '★'), ' Bonus : ', niveau.bonus),
      niveau.serie && h('span', { class: 'serie-lampes', title: 'Série en cours' }, Array.from({ length: niveau.serie }, (_, i) => h('i', { class: i < serieActuelle ? 'on' : '' })), ` série ${serieActuelle}/${niveau.serie}`),
    )
  }

  // --- L'en-tête de jeu ------------------------------------------------------------------------------
  const zoneEtoiles = h('div', { class: 'hud-etoiles' })
  const zoneChrono = h('div', { class: 'hud-chrono' })
  function etoiles() {
    const f = M.fiche(id)
    const slots = [
      ['Réparé', f.reussi, false],
      [`Bonus : ${niveau.bonus}`, f.bonus && f.reussi, false],
      ['Sans aide (ni indice, ni Marcel, ni ChatGPT)', f.reussi && !f.aide, f.aide],
    ]
    vider(zoneEtoiles, slots.map(([t, allume, perdu]) => h('span', { class: 'hud-etoile' + (allume ? ' allume' : '') + (perdu ? ' perdu' : ''), title: t + (perdu ? ' : perdue' : '') }, '★')))
    dessinerObjectifs()
  }
  function chrono() {
    const f = M.fiche(id)
    zoneChrono.textContent = '⏱ ' + M.chrono(M.duree(f)) + (f.reussi ? ' · ' + M.code(niveau) : '')
  }
  const minuterie = setInterval(chrono, 1000)
  nettoyages.push(() => clearInterval(minuterie))
  const boutonSon = h('button', { class: 'hud-bouton', title: 'Le son', onclick: () => (boutonSon.textContent = basculerSon() ? '🔊' : '🔇') }, sonActif() ? '🔊' : '🔇')
  const boutonTicket = h('button', { class: 'hud-bouton texte', onclick: () => briefing() }, '📋 Le ticket')
  const hud = h(
    'header',
    { class: 'hud' },
    h('a', { class: 'hud-bouton texte', href: '#/' }, '← Carte'),
    h('div', { class: 'hud-titre' }, h('span', { class: 'hud-sur' }, niveau.boss ? 'Le boss' : `Panne ${numero} / ${total} · ${niveau.lieu}`), h('b', {}, niveau.titre)),
    boutonTicket,
    h('span', { class: 'espace' }),
    zoneEtoiles,
    zoneChrono,
    boutonSon,
  )

  // --- La console --------------------------------------------------------------------------------
  const corpsRequete = h('div', { class: 'console-corps' })
  const corpsReponse = h('div', { class: 'console-corps' }, h('p', { class: 'console-vide' }, 'Rien n’est encore revenu d’OpenAI.'))
  const ongletRequete = h('button', { class: 'console-onglet actif', onclick: () => montrer('requete') }, mise.ongletRequete || 'La requête')
  const ongletReponse = h('button', { class: 'console-onglet', onclick: () => montrer('reponse') }, 'La réponse')
  function montrer(nom) {
    ongletRequete.classList.toggle('actif', nom === 'requete')
    ongletReponse.classList.toggle('actif', nom === 'reponse')
    corpsRequete.hidden = nom !== 'requete'
    corpsReponse.hidden = nom !== 'reponse'
    if (nom === 'reponse') ongletReponse.classList.remove('nouveau')
  }
  montrer('requete')
  const consoleEl = h('section', { class: 'console' }, h('div', { class: 'console-onglets' }, ongletRequete, ongletReponse), corpsRequete, corpsReponse)

  function afficherReponse(r, corps, chemin = niveau.chemin) {
    const texte = r.ok ? texteDe(r.reponse) : ''
    const appels = (r.reponse?.output || []).filter((x) => x.type === 'function_call')
    const u = r.usage || {}
    vider(
      corpsReponse,
      h('div', { class: 'console-ligne' }, h('span', { class: `code-http c${String(r.statut)[0]}` }, r.statut || 'échec'), h('span', { class: 'console-gris' }, `${secondes(r.duree_ms)} · ${dollars(r.cout || 0)}`)),
      !r.ok && h('div', { class: 'console-erreur' }, r.reponse?.error?.message || r.reponse?.erreur || 'Erreur'),
      r.ok && texte && h('div', { class: 'console-texte' }, texte),
      r.ok && appels.map((a) => h('div', { class: 'console-appel' }, h('span', { class: 'console-gris' }, 'Le modèle demande un outil :'), h('b', {}, `${a.name}(${a.arguments})`), h('span', { class: 'console-gris' }, `call_id : ${a.call_id}`))),
      r.ok && h('div', { class: 'console-chiffres' }, chiffre('envoyés', nombre(u.entree) + ' jetons'), chiffre('écrits', nombre(u.sortie) + ' jetons' + (u.reflexion ? ` (dont ${nombre(u.reflexion)} de réflexion)` : '')), chiffre('coût', dollars(r.cout))),
      h('details', {}, h('summary', {}, 'La requête envoyée'), h('pre', { class: 'json', html: `<span class="b">POST</span> https://api.openai.com${chemin}\n\n` + jsonEnCouleur(corps) })),
      h('details', { open: !r.ok }, h('summary', {}, 'La réponse complète (JSON)'), h('pre', { class: 'json', html: jsonEnCouleur(r.reponse) })),
    )
    if (corpsReponse.hidden) ongletReponse.classList.add('nouveau')
  }

  // --- Le ticket, raconté par un personnage -----------------------------------------------------------
  const voileBriefing = h('div', { class: 'briefing' })
  scene.append(voileBriefing)
  function briefing() {
    return new Promise((fini) => {
      const qui = mise.donneur || 'patron'
      const texte = h('p', { class: 'briefing-texte' })
      const fermer = () => {
        clearInterval(machine)
        voileBriefing.classList.remove('ouvert')
        texte.textContent = niveau.ticket
        fini()
      }
      vider(
        voileBriefing,
        h('div', { class: 'briefing-perso', html: perso(qui) }),
        h(
          'div',
          { class: 'briefing-bulle' },
          h('span', { class: 'bulle-nom' }, nomPerso(qui)),
          texte,
          h('div', { class: 'briefing-objectifs' }, h('span', { class: 'voyants-titre' }, 'Pour réparer'), niveau.objectifs.map((o) => h('span', { class: 'voyant attente' }, h('i'), o))),
          h('button', { class: 'btn rouge gros', onclick: (e) => { e.stopPropagation(); sons.clic(); fermer() } }, niveau.boss ? 'Au travail ▶' : 'C’est parti ▶'),
        ),
      )
      voileBriefing.classList.add('ouvert')
      let i = 0
      const machine = setInterval(() => {
        i += 2
        texte.textContent = niveau.ticket.slice(0, i)
        if (i >= niveau.ticket.length) clearInterval(machine)
      }, 18)
      voileBriefing.onclick = () => {
        if (i < niveau.ticket.length) {
          i = niveau.ticket.length
          texte.textContent = niveau.ticket
        }
      }
    })
  }

  // --- Mise en page ---------------------------------------------------------------------------------
  const cadre = h('div', { class: 'scene-cadre' }, scene, zoneObjectifs)
  const element = h('div', { class: 'ecran-jeu' }, hud, h('div', { class: 'plateau' }, cadre, consoleEl))
  etoiles()
  chrono()

  return {
    element, scene, calque, robot, persos, nuage, consoleEl, corpsRequete, corpsReponse,
    bulle, effacer, secouer, flash, tampon, envoyer, objectifs, serie, etoiles, chrono, montrer, afficherReponse, briefing, attendre, placer, nettoyages,
  }
}

const chiffre = (titre, valeur) => h('span', { class: 'console-chiffre' }, h('i', {}, titre), h('b', {}, valeur))
