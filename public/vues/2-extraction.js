import { h, vider, guide, enTete, erreurApi, nombre, dollars, secondes, memoire, jsonEnCouleur } from '../js/ui.js'
import { appel, texteDe, fichierEnDataUrl } from '../js/api.js'
import { panneauJournal } from '../js/journal.js'
import { choixModele } from '../js/reglages.js'
import { DOCUMENTS, CHAMPS_DEPART, CONSIGNE } from '/ateliers/2-extraction.js'

const ID = 'atelier-2'
const TYPES = { texte: 'texte', nombre: 'nombre', date: 'date', ouinon: 'oui / non' }

export function rendre(racine) {
  const reglages = choixModele(ID)
  let champs = memoire.lire('champs:2', CHAMPS_DEPART)
  let doc = DOCUMENTS[0] // { fichier, nom, attendu } ou { blob, nom } pour un fichier à vous

  // --- Le document --------------------------------------------------------------
  const apercu = h('div')
  const choixDocs = h('div', { class: 'pastilles' })
  const fichierPerso = h('input', {
    type: 'file',
    accept: 'application/pdf,image/png,image/jpeg',
    class: 'cache',
    onchange: () => {
      const f = fichierPerso.files[0]
      if (f) choisir({ blob: f, nom: f.name, type: f.type })
    },
  })
  function dessinerChoix() {
    vider(
      choixDocs,
      DOCUMENTS.map((d) => h('button', { class: 'pastille' + (doc === d ? ' actif' : ''), onclick: () => choisir(d) }, d.nom)),
      h('button', { class: 'pastille' + (doc.blob ? ' actif' : ''), onclick: () => fichierPerso.click() }, doc.blob ? `Votre fichier : ${doc.nom}` : '+ Votre fichier (PDF ou image)'),
      fichierPerso,
    )
  }
  function choisir(d) {
    doc = d
    dessinerChoix()
    const url = d.blob ? URL.createObjectURL(d.blob) : '/' + d.fichier
    const estImage = d.blob ? d.type.startsWith('image/') : /\.(png|jpe?g)$/i.test(d.fichier)
    vider(
      apercu,
      d.note && h('p', { class: 'discret petit', style: { marginBottom: '6px' } }, d.note),
      estImage
        ? h('img', { src: url, style: { width: '100%', border: '1px solid var(--trait)', borderRadius: '8px' } })
        : h('iframe', { src: url + '#toolbar=0&view=FitH', style: { width: '100%', height: '460px', border: '1px solid var(--trait)', borderRadius: '8px', background: '#fff' } }),
    )
    vider(resultats)
  }

  // --- Les champs à extraire --------------------------------------------------------
  const tableChamps = h('div')
  function dessinerChamps() {
    memoire.ecrire('champs:2', champs)
    vider(
      tableChamps,
      h(
        'table',
        { class: 'tab' },
        h('thead', {}, h('tr', {}, h('th', {}, 'Nom du champ'), h('th', {}, 'Type'), h('th', {}, 'Consigne pour ce champ'), h('th', {}))),
        h(
          'tbody',
          {},
          champs.map((c, i) =>
            h(
              'tr',
              {},
              h('td', { style: { width: '24%' } }, h('input', { type: 'text', value: c.nom, class: 'mono', oninput: (e) => (c.nom = e.target.value), onchange: dessinerChamps })),
              h('td', { style: { width: '16%' } }, selectType(c)),
              h('td', {}, h('input', { type: 'text', value: c.description, oninput: (e) => (c.description = e.target.value), onchange: dessinerChamps })),
              h('td', { style: { width: '36px' } }, h('button', { class: 'btn clair petit', title: 'Retirer', onclick: () => { champs.splice(i, 1); dessinerChamps() } }, '×')),
            ),
          ),
        ),
      ),
      h(
        'div',
        { class: 'ligne', style: { marginTop: '10px' } },
        h('button', { class: 'btn clair petit', onclick: () => { champs.push({ nom: 'nouveau_champ', type: 'texte', description: '' }); dessinerChamps() } }, '+ Ajouter un champ'),
        h('button', { class: 'btn clair petit', onclick: () => { champs = structuredClone(CHAMPS_DEPART); dessinerChamps() } }, 'Revenir aux champs de départ'),
      ),
    )
  }
  function selectType(c) {
    const s = h('select', { onchange: () => { c.type = s.value; dessinerChamps() } })
    for (const [v, l] of Object.entries(TYPES)) s.append(h('option', { value: v, selected: c.type === v }, l))
    return s
  }

  // --- Le format imposé : la liste des champs traduite en « schéma JSON » ---------------
  function schema() {
    const proprietes = {}
    for (const c of champs) {
      const nom = nettoyer(c.nom)
      if (!nom) continue
      const type = { texte: 'string', nombre: 'number', date: 'string', ouinon: 'boolean' }[c.type] || 'string'
      proprietes[nom] = { type: [type, 'null'], description: (c.description || '') + (c.type === 'date' ? ' (format AAAA-MM-JJ)' : '') }
    }
    return { type: 'object', properties: proprietes, required: Object.keys(proprietes), additionalProperties: false }
  }
  const formatImpose = h('input', { type: 'checkbox', checked: true })

  async function corpsRequete() {
    const dataUrl = await fichierEnDataUrl(doc.blob ?? doc.fichier)
    const estImage = dataUrl.startsWith('data:image/')
    const piece = estImage
      ? { type: 'input_image', image_url: dataUrl }
      : { type: 'input_file', filename: doc.blob ? doc.nom : doc.fichier.split('/').pop(), file_data: dataUrl }
    const demande = formatImpose.checked
      ? 'Remplis les champs à partir de ce document.'
      : 'Extrais de ce document les informations suivantes : ' + champs.map((c) => `${c.nom} (${c.description})`).join(' ; ') + '.'
    const corps = {
      ...reglages.corps(),
      input: [
        { role: 'system', content: CONSIGNE },
        { role: 'user', content: [piece, { type: 'input_text', text: demande }] },
      ],
    }
    if (formatImpose.checked) corps.text = { format: { type: 'json_schema', name: 'facture', strict: true, schema: schema() } }
    return corps
  }

  // --- Lancer -------------------------------------------------------------------------------
  const resultats = h('div', { class: 'colonne' })
  const boutons = h('div', { class: 'ligne' })
  const b1 = h('button', { class: 'btn rouge', onclick: () => lancer(1) }, 'Extraire')
  const b5 = h('button', { class: 'btn', onclick: () => lancer(5) }, 'Extraire 5 fois (stabilité)')
  boutons.append(b1, b5, h('span', { class: 'espace' }), h('label', { class: 'interrupteur' }, formatImpose, 'Format imposé (JSON)'))

  async function lancer(n) {
    b1.disabled = b5.disabled = true
    vider(resultats, h('p', { class: 'discret' }, h('span', { class: 'chargement' }), n > 1 ? ` ${n} extractions en parallèle…` : ' Le modèle lit le document…'))
    try {
      const corps = await corpsRequete()
      const essais = await Promise.all(Array.from({ length: n }, (_, i) => appel(ID, '/v1/responses', corps, { etiquette: `${doc.nom}${n > 1 ? ` · essai ${i + 1}/${n}` : ''}` })))
      const rate = essais.find((r) => !r.ok)
      if (rate) return vider(resultats, erreurApi(rate))
      if (!formatImpose.checked) return vider(resultats, texteLibre(essais))
      vider(resultats, tableau(essais))
    } catch (e) {
      vider(resultats, h('div', { class: 'erreur' }, String(e.message || e)))
    } finally {
      b1.disabled = b5.disabled = false
    }
  }

  function texteLibre(essais) {
    return h(
      'div',
      { class: 'carte colonne' },
      h('h3', {}, 'Sans format imposé : du texte libre'),
      essais.map((r, i) => h('div', { class: 'boite', style: { whiteSpace: 'pre-wrap' } }, essais.length > 1 && h('p', { class: 'surtitre' }, `Essai ${i + 1}`), texteDe(r.reponse))),
      h('p', { class: 'info' }, 'Lisible pour un humain, mais un programme ne peut pas ranger ça proprement dans une compta : où est le total ? sous quel nom ? Réactivez le format imposé.'),
    )
  }

  function tableau(essais) {
    const valeurs = essais.map((r) => {
      try {
        return JSON.parse(texteDe(r.reponse))
      } catch {
        return {}
      }
    })
    const attendu = doc.attendu
    const noms = Object.keys(schema().properties)
    let justes = 0
    let compares = 0
    let stables = 0
    const lignes = noms.map((nom) => {
      const vals = valeurs.map((v) => v[nom])
      const stable = vals.every((v) => egal(v, vals[0]))
      if (stable) stables++
      const cAttendu = attendu && nom in attendu
      const juste = cAttendu ? egal(vals[0], attendu[nom]) : null
      if (cAttendu) {
        compares++
        if (juste) justes++
      }
      return h(
        'tr',
        {},
        h('td', { class: 'mono' }, nom),
        vals.map((v) => h('td', { class: 'mono ' + (cAttendu ? (egal(v, attendu[nom]) ? 'cellule-ok' : 'cellule-faux') : !stable ? 'cellule-diff' : '') }, montrer(v))),
        attendu && h('td', { class: 'mono discret' }, cAttendu ? montrer(attendu[nom]) : '–'),
        essais.length > 1 && h('td', {}, stable ? h('span', { class: 'etiquette vert' }, 'stable') : h('span', { class: 'etiquette orange' }, 'varie')),
      )
    })
    const cout = essais.reduce((s, r) => s + r.cout, 0) / essais.length
    const duree = essais.reduce((s, r) => s + r.duree_ms, 0) / essais.length
    return h(
      'div',
      { class: 'carte colonne' },
      h('h3', {}, essais.length > 1 ? `Le même document, ${essais.length} fois` : 'Les champs extraits'),
      h(
        'div',
        { class: 'scroll-x' },
        h(
          'table',
          { class: 'tab' },
          h('thead', {}, h('tr', {}, h('th', {}, 'Champ'), essais.map((_, i) => h('th', {}, essais.length > 1 ? `Essai ${i + 1}` : 'Valeur lue par l’IA')), attendu && h('th', {}, 'Bonne réponse'), essais.length > 1 && h('th', {}, 'Stabilité'))),
          h('tbody', {}, lignes),
        ),
      ),
      h(
        'div',
        { class: 'grille3' },
        attendu
          ? boite('Justesse (1er essai)', `${justes} / ${compares} champs justes`, 'Comparé au jeu de référence : les bonnes réponses écrites avant, par un humain.')
          : boite('Justesse', 'Pas de bonne réponse connue', 'Pour un document à vous, c’est à vous de vérifier.'),
        essais.length > 1 ? boite('Stabilité', `${stables} / ${noms.length} champs identiques à chaque essai`, 'Le même document, plusieurs fois : la même réponse ?') : boite('Stabilité', 'Lancez « 5 fois »', 'Un seul essai ne dit rien de la stabilité.'),
        boite('Prix et temps, par document', `${dollars(cout)} · ${secondes(Math.round(duree))}`, `Pour 1 000 factures par mois : environ ${dollars(cout * 1000)}.`),
      ),
      h('details', {}, h('summary', { class: 'petit', style: { cursor: 'pointer' } }, 'Voir le format imposé envoyé au modèle (le schéma JSON)'), h('pre', { class: 'json', style: { marginTop: '8px' }, html: jsonEnCouleur(schema()) })),
    )
  }

  racine.append(
    h(
      'div',
      { class: 'page deux' },
      h(
        'div',
        { class: 'colonne' },
        enTete('Atelier 2', 'L’extraction d’un document', 'Une facture arrive en PDF. Le programme veut des champs bien rangés pour la comptabilité.'),
        guide({
          id: ID,
          voir: 'On envoie le PDF et la liste des champs. Avec le format imposé, le modèle ne peut répondre que par un objet JSON qui suit cette liste. Puis on vérifie : est-ce juste (par rapport aux bonnes réponses) et est-ce stable (le même document plusieurs fois) ?',
          missions: [
            'Extrayez la facture 1. Tous les champs sont-ils justes ?',
            'Désactivez « Format imposé » et relancez : que recevrait le programme ?',
            'Facture 2 : le total, la TVA (deux taux et un rabais) sont-ils justes ?',
            'Facture 3 : regardez le total et l’IBAN. L’IA a-t-elle inventé ou mis null ?',
            'Lancez « 5 fois » sur la facture 3. Quels champs varient ?',
            'Ajoutez un champ (ex. numero_tva du fournisseur, ou date_echeance) et relancez.',
            'Comparez Luna et Terra sur la facture 3 : justesse, prix, temps. Lequel choisiriez-vous pour 1 000 factures par mois ?',
          ],
          retenir: [
            'Le format imposé donne des données rangées, que le programme peut contrôler.',
            'Deux tests avant de faire confiance : justesse sur un jeu de référence, stabilité sur des essais répétés.',
            'La consigne de chaque champ compte : « montant total » ou « solde à payer » ne disent pas la même chose.',
          ],
          fichier: 'ateliers/2-extraction.js',
        }),
        h('div', { class: 'carte colonne' }, h('h3', {}, '1 · Le document'), choixDocs, apercu),
        h('div', { class: 'carte colonne' }, h('h3', {}, '2 · Les champs à extraire'), tableChamps),
        h('div', { class: 'carte colonne' }, h('h3', {}, '3 · Lancer'), reglages.element, boutons),
        resultats,
      ),
      panneauJournal(ID),
    ),
  )
  dessinerChoix()
  choisir(doc)
  dessinerChamps()
}

const nettoyer = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9_]/g, '_').replace(/^_+|_+$/g, '').slice(0, 60)
const montrer = (v) => (v === undefined ? '(absent)' : v === null ? 'null' : typeof v === 'number' ? nombre(v, 2) : String(v))
function egal(a, b) {
  if (a === undefined) a = null
  if (b === undefined) b = null
  if (a === null || b === null) return a === b
  if (typeof a === 'number' || typeof b === 'number') return Math.abs(Number(a) - Number(b)) < 0.011
  const n = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '')
  return n(a) === n(b)
}
const boite = (titre, valeur, note) => h('div', { class: 'boite' }, h('p', { class: 'discret petit' }, titre), h('p', { style: { fontWeight: 700 } }, valeur), h('p', { class: 'discret petit' }, note))
