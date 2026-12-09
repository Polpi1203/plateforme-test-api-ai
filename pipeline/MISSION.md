# L’exercice final · La boîte de la comptable

**Menuiserie Rochat SA**, à Bulle, 12 personnes. Tout ce qui concerne l’argent arrive dans une seule boîte : factures, offres, rappels, bulletins de livraison, publicités, lettres… La comptable trie tout à la main, chaque semaine.

Elle veut un programme qui fait le tri pour elle, et qui **range les factures à payer dans une base de données**, prêtes pour le paiement. Le reste ne l’intéresse pas, sauf ce qu’elle doit regarder elle-même.

Vous avez : 30 documents (`pipeline/documents/`), la liste des fournisseurs connus (`pipeline/fournisseurs.json`), une clé API, et des outils prêts (`pipeline/outils.mjs`). Le programme à compléter est `pipeline/pipeline.mjs`.

**Le chemin d’un document :**

```
document ──► 1. DÉCIDER (API de décision) : est-ce une facture à payer ?
                 │ non ──► on ne garde rien
                 │ pas sûr ──► a_verifier (un humain tranche)
                 ▼ oui
             2. EXTRAIRE (API responses, format imposé) : les champs de la facture
                 ▼
             3. CONTRÔLER (vos règles, dans le programme, sans IA)
                 ▼
             4. ENREGISTRER : table factures, ou table a_verifier
```

## Les règles de la comptable

1. **Une facture à payer** va dans la table `factures`, avec tous ses champs : fournisseur, numéro, date, échéance, montant TTC, devise, IBAN. Les dates au format `AAAA-MM-JJ`. Si la facture dit « à 30 jours », l’échéance, c’est la date de la facture plus 30 jours.
2. **Ce qui n’est pas une facture à payer** n’est pas enregistré : offre, devis, bulletin de livraison, publicité, courrier… Lisez bien : certains documents ressemblent beaucoup à une facture.
3. **Un rappel** n’est pas une nouvelle facture : il va dans `a_verifier`, raison `rappel`. La comptable vérifie si la facture a été payée.
4. **Un fournisseur inconnu** (absent de `fournisseurs.json`) : `a_verifier`, raison `nouveau fournisseur`.
5. **Un IBAN différent** de celui de `fournisseurs.json` : `a_verifier`, raison `iban`. Jamais dans `factures` : c’est l’arnaque la plus courante dans les PME.
6. **Une facture déjà enregistrée** (même fournisseur, même numéro) ne doit pas l’être une deuxième fois. Sinon, elle est payée deux fois.
7. **Quand votre programme n’est pas sûr**, il ne devine pas : `a_verifier`, raison `incertain`. Le seuil de confiance, c’est vous qui le choisissez.
8. **Le budget** : toute la boîte doit coûter moins de 5 centimes de dollar.
9. **Le programme doit pouvoir tourner à nouveau** sans rien enregistrer deux fois. Un nouveau lot de documents arrivera pendant l’exercice : votre programme doit le traiter **sans que vous le réécriviez**.

## Ce qui vous attend

- Certains documents sont des PDF. L’API de décision ne lit que du texte.
- Un des PDF est un scan : il n’y a pas de texte dedans, seulement une image.
- Tous les documents ne sont pas en français.
- Le vérificateur (`npm run verifier`) vous donne une note sur 100 et dit ce que la comptable a remarqué, document par document. Il ne donne pas les réponses.

## Les commandes

| Commande | Ce qu’elle fait |
|---|---|
| `npm run pipeline` | Lance votre programme |
| `npm run verifier` | La note et les remarques de la comptable |
| `npm run pipeline:vider` | Vide la base et les coûts, pour repartir de zéro |
| `npm run arrivage` | Le nouveau lot (quand l’enseignant le dit) |

## Avec Claude, ChatGPT ou Copilot

C’est permis, comme au travail. Donnez-leur ce fichier, `outils.mjs` et `pipeline.mjs`. Mais **c’est vous qui décidez** : quelles questions poser à l’API de décision, quel seuil, quelles règles contrôlées par le programme et pas par l’IA. Une IA qui « fait tout » en une fois passe rarement le vérificateur du premier coup. Lisez les remarques, et corrigez.

> Tout est inventé : la menuiserie, les fournisseurs, les montants et les IBAN. N’envoyez jamais de vrais documents de votre entreprise avec la clé de la classe.
