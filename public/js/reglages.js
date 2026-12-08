// Le choix du modèle et de l'effort de réflexion, réutilisé dans plusieurs ateliers.
import { h, memoire } from './ui.js'
import { MODELES, MODELE_PAR_DEFAUT, EFFORTS, EFFORT_PAR_DEFAUT } from '/ateliers/config.js'

export function choixModele(atelier, surChangement = () => {}) {
  const etat = {
    modele: memoire.lire(`modele:${atelier}`, MODELE_PAR_DEFAUT),
    effort: memoire.lire(`effort:${atelier}`, EFFORT_PAR_DEFAUT),
  }
  if (!MODELES.some((m) => m.id === etat.modele)) etat.modele = MODELE_PAR_DEFAUT

  const selModele = h('select', {
    onchange: () => {
      etat.modele = selModele.value
      memoire.ecrire(`modele:${atelier}`, etat.modele)
      majEfforts()
      surChangement(etat)
    },
  })
  for (const m of MODELES) selModele.append(h('option', { value: m.id, selected: m.id === etat.modele }, `${m.nom}  ·  ${m.prix.entree} $ / ${m.prix.sortie} $ par million`))
  const resume = h('p', { class: 'discret petit' })
  const selEffort = h('select', {
    onchange: () => {
      etat.effort = selEffort.value
      memoire.ecrire(`effort:${atelier}`, etat.effort)
      surChangement(etat)
    },
  })
  function majEfforts() {
    const m = MODELES.find((x) => x.id === etat.modele)
    resume.textContent = m.resume
    selEffort.replaceChildren()
    if (!m.efforts.includes(etat.effort)) etat.effort = m.efforts.includes(EFFORT_PAR_DEFAUT) ? EFFORT_PAR_DEFAUT : m.efforts[0]
    for (const e of m.efforts) selEffort.append(h('option', { value: e, selected: e === etat.effort }, EFFORTS[e] ?? e))
  }
  majEfforts()

  etat.element = h(
    'div',
    { class: 'colonne', style: { gap: '6px' } },
    h(
      'div',
      { class: 'grille2' },
      h('label', { class: 'champ' }, 'Modèle', selModele),
      h('label', { class: 'champ' }, 'Effort de réflexion', selEffort),
    ),
    resume,
  )
  // Ce qu'il faut ajouter au corps de la requête.
  etat.corps = () => ({ model: etat.modele, reasoning: { effort: etat.effort } })
  return etat
}
